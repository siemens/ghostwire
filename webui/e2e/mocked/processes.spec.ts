import type { Page } from '@playwright/test'

import { containeeFilter, gotoAndDiscover, navigator, navigatorSection } from '../fixtures'
import { discovery, expect, netnsCard, netnsIdOf, test } from './discovery'

type JsonNetns = {
    netnsid: number
    containers: { [key: string]: unknown }[]
}

const devcontainer = 'nostalgic_shannon'

// Stand-alone processes attached to the network namespace of a (dev)
// container, such as shells and VS Code server processes entered via "docker
// exec"; the names are "comm(PID)", as from the discovery service.
const processes: [string, number, string][] = [
    ['bash', 2735, '/bin/bash'],
    ['bash', 2203, '/bin/bash --init-file /vscode/shellIntegration-bash.sh'],
    ['bash', 2711, '-bash'],
    ['MainThread', 1449, '/vscode/vscode-server/bin/node /vscode/out/bootstrap-fork'],
    ['MainThread', 1395, '/vscode/vscode-server/bin/node /vscode/out/server-main.js'],
    ['node-MainThread', 1500, 'node /usr/local/bin/nodemon --watch .'],
    ['mdx-language-se', 1600, '/usr/local/bin/mdx-language-server --stdio'],
    ['nginx', 1700, 'nginx: master process nginx -g daemon off;'],
    ['nginx', 1701, 'nginx: worker process'],
    ['nginx', 1702, 'nginx: worker process'],
    ['sshd', 1800, 'sshd: /usr/sbin/sshd -D [listener] 0 of 10-100 startups'],
]

const withDevcontainerProcesses = () => {
    const data = structuredClone(discovery)
    const netnses = data['network-namespaces'] as JsonNetns[]
    const template = netnses.flatMap(netns => netns.containers).find(c => c.type === 'proc')!
    netnses.find(netns => netns.netnsid === netnsIdOf(devcontainer))!.containers.push(
        ...processes.map(([comm, pid, cmdline]) => ({
            ...template,
            id: `container-proc-${pid}`,
            name: `${comm}(${pid})`,
            pid,
            cmdline,
        })))
    return data
}

test.describe('stand-alone processes', () => {

    test.use({ discoveryData: withDevcontainerProcesses() })

    const badge = (page: Page, name: string) =>
        netnsCard(page, netnsIdOf(devcontainer)).getByRole('button', { name, exact: true })

    test('names and groups processes by their programs and command names', async ({ page }) => {
        await gotoAndDiscover(page, '/w')
        for (const name of [
            'bash ×3',
            'node: MainThread ×2',
            'node-MainThread(1500)',
            'mdx-language-server(1600)',
            'nginx: master process(1700)',
            'nginx: worker process ×2',
            'sshd(1800)',
        ]) {
            await expect(badge(page, name)).toBeVisible()
        }
        await expect(netnsCard(page, netnsIdOf(devcontainer)).getByRole('button', { name: /MainThread\(1395\)/ }))
            .toHaveCount(0)
    })

    test('lists the processes of a group in the tooltip', async ({ page }) => {
        await gotoAndDiscover(page, '/w')
        await badge(page, 'bash ×3').hover()
        const tooltip = page.getByRole('tooltip').filter({ hasText: '3 running stand-alone processes' })
        await expect(tooltip.getByRole('listitem')).toHaveText([
            '2203: /bin/bash --init-file /vscode/shellIntegration-bash.sh',
            '2711: -bash',
            '2735: /bin/bash',
        ])
    })

    test('navigates from a group to the details of its first process', async ({ page }) => {
        await gotoAndDiscover(page, '/w')
        await badge(page, 'node: MainThread ×2').click()
        await expect(page).toHaveURL(/\/w\/MainThread\(1395\)$/)
        await expect(navigator(page).getByRole('link', { name: 'node: MainThread ×2' }))
            .toHaveAttribute('aria-current', 'page')
        await expect(netnsCard(page, netnsIdOf(devcontainer))).toContainText('node: MainThread ×2')
    })

    test('shows grouped processes in the navigator', async ({ page }) => {
        await gotoAndDiscover(page, '/w')
        await expect(navigatorSection(page, 'Processes')).toHaveText(/^Processes\s*11$/)
        await expect(navigator(page).getByRole('list', { name: 'Processes' }).getByRole('link'))
            .toHaveText([
                'bash ×3',
                'mdx-language-server(1600)',
                'nginx: master process(1700)',
                'nginx: worker process ×2',
                'node-MainThread(1500)',
                'node: MainThread ×2',
                'sshd(1800)',
            ])
    })

    test('filters by program names', async ({ page }) => {
        await gotoAndDiscover(page, '/w')
        await containeeFilter(page).fill('language-server')
        await expect(navigator(page).getByRole('link', { name: 'mdx-language-server(1600)' }))
            .toBeVisible()
        await expect(netnsCard(page, netnsIdOf(devcontainer))).toBeVisible()
        await expect(netnsCard(page, netnsIdOf('mock_bar_1'))).toHaveCount(0)
    })

})
