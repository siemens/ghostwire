import type { Locator, Page } from '@playwright/test'

import {
    aboutOverlay, containeeFilter, discover, gotoAndDiscover, main, menuItem, menuToggle, navigator,
    navigatorSection, settingsOverlay,
} from '../fixtures'
import {
    discovery, expect, hiddenNetnsIds, netnsCard, netnsIdOf, shownNetnsIds, test,
} from './discovery'

/**
 * Returns a point in the viewport where the mouse pointer hovers the specified
 * ghost wire, at least the specified length along the wire.
 */
const wirePoint = (ghostwire: Locator, from = 0) => ghostwire.evaluate((path: SVGPathElement, from: number) => {
    const ctm = path.getScreenCTM()!
    for (let at = from; at <= path.getTotalLength(); at += 4) {
        const { x, y } = path.getPointAtLength(at)
        const point = { x: x * ctm.a + y * ctm.c + ctm.e, y: x * ctm.b + y * ctm.d + ctm.f, at }
        if (document.elementFromPoint(point.x, point.y) === path) {
            return point
        }
    }
    throw new Error('no point to hover the wire')
}, from)

/** Returns the texts of the cells in the body rows of the specified table(s). */
const tableRows = async (table: Locator) =>
    Promise.all((await table.locator('tbody tr').all()).map(row => row.locator('td').allTextContents()))

/**
 * Returns a selector for the icon with the specified name, which is the path of
 * the icon component module relative to the icons directory, such as
 * "groups/AppProject".
 */
const icon = (name: string) => `svg[data-icon="${name}"]`

/**
 * Returns a copy of the specified discovery data without the Industrial Edge
 * runtime, by renaming its "edge-iot-core" container, so that it isn't a
 * discovery of an Industrial Edge device anymore.
 */
const withoutIERuntime = (data: typeof discovery) => {
    const discoveryData = structuredClone(data)
    discoveryData['network-namespaces']
        .flatMap((netns: { containers: { name: string }[] }) => netns.containers)
        .find((cntr: { name: string }) => cntr.name === 'edge-iot-core').name = 'iot-core'
    return discoveryData
}

/** Locates the header of the last column of the specified port table. */
const userColumnHeader = (table: Locator) => table.getByRole('columnheader').last()

test.describe('views', () => {

    test('redirect the root to the wiring view', async ({ page }) => {
        await page.goto('/')
        await expect(page).toHaveURL(/\/w$/)
    })

    test.describe('wiring', () => {

        test('shows all but the "lo"-only process network namespaces', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            for (const id of shownNetnsIds) {
                await expect(netnsCard(page, id)).toBeVisible()
            }
            for (const id of hiddenNetnsIds) {
                await expect(netnsCard(page, id)).toHaveCount(0)
            }
            const total = shownNetnsIds.length + hiddenNetnsIds.length
            await expect(page.getByRole('img', {
                name: `${shownNetnsIds.length} of ${total} network namespaces shown`,
            })).toBeVisible()
        })

        test('navigates to related network interfaces', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            const badge = netnsCard(page, netnsIdOf('mock_bar_1')).getByRole('button', { name: /eth0/ })
            const peer = page.locator(`[id$="nif-${netnsIdOf('init (1)')}-veth331ca5e"]`)
            await expect(badge).toHaveAttribute('aria-expanded', 'false')
            await badge.click()
            await expect(badge).toHaveAttribute('aria-expanded', 'true')
            await page.getByRole('menuitem', { name: /mock_othernetwork/ }).click()
            await expect(badge).toHaveAttribute('aria-expanded', 'false')
            await expect(peer).toBeInViewport()
        })

        test('keeps bridge port spacing and card size with the related interfaces dropdown', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            const card = netnsCard(page, netnsIdOf('init (1)'))
            const port = card.getByRole('button', { name: /veth331ca5e/ })
            const [a, b] = [(await port.boundingBox())!, (await card.getByRole('button', { name: /vetha2c8d7c/ }).boundingBox())!]
            const [upper, lower] = a.y < b.y ? [a, b] : [b, a]
            expect(lower.y - (upper.y + upper.height)).toBeGreaterThan(0)

            const height = (await card.boundingBox())!.height
            await port.click()
            await expect(page.getByRole('menuitem', { name: /mock_bar_1/ })).toBeVisible()
            expect((await card.boundingBox())!.height).toBe(height)
        })

        test('zooms into the network namespace of a containee', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            await main(page).getByRole('button').filter({ hasText: 'mock_bar_1' }).click()
            await expect(page).toHaveURL(/\/w\/mock_bar_1$/)
            await expect(netnsCard(page, netnsIdOf('mock_bar_1'))).toBeAttached()
            await expect(netnsCard(page, netnsIdOf('mock_foo_1'))).toHaveCount(0)
            await main(page).getByRole('link', { name: 'back to overall view' }).click()
            await expect(page).toHaveURL(/\/w$/)
        })

        test('highlights the wire of a hovered network interface', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            const wire = page.locator('path.wire[class*="veth331ca5e"]')
            const drawnLast = () => wire.evaluate(el => el.parentElement!.lastElementChild === el)
            await expect(wire).not.toHaveClass(/\bhot\b/)
            expect(await drawnLast()).toBe(false)

            await page.locator(`[id$="nif-${netnsIdOf('init (1)')}-veth331ca5e"]`).hover()
            await expect(wire).toHaveClass(/\bhot\b/)
            // hot wires get drawn on top of all other wires.
            await expect.poll(drawnLast).toBe(true)

            await page.getByRole('banner').hover()
            await expect(wire).not.toHaveClass(/\bhot\b/)
            await expect.poll(drawnLast).toBe(false)
        })

        test('describes a hovered wire in a tooltip at the mouse pointer', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            const tooltip = page.getByRole('tooltip').filter({ hasText: '⟷' })
            const tip = tooltip.locator('dialog')
            // expects the tooltip next to the specified point, usually above it,
            // unless there isn't enough room.
            const expectTooltipAt = async ({ x, y }: { x: number, y: number }) => {
                await expect(tip).toBeVisible()
                await expect.poll(async () => {
                    const box = (await tip.boundingBox())!
                    const gap = Math.max(
                        box.x - x, x - (box.x + box.width),
                        box.y - y, y - (box.y + box.height))
                    return gap > 0 && gap < 20
                }).toBe(true)
            }

            const veth = await wirePoint(page.locator('path.ghostwire[class*="veth331ca5e"]'))
            await page.mouse.move(veth.x, veth.y)
            await expect(tooltip).toHaveText(
                'virtual peer-to-peer Ethernet: veth331ca5e in the initial network namespace ⟷ eth0 in mock_bar_1')
            await expectTooltipAt(veth)

            // follows the mouse pointer along the wire.
            const along = await wirePoint(page.locator('path.ghostwire[class*="veth331ca5e"]'), veth.at + 40)
            await page.mouse.move(along.x, along.y)
            await expectTooltipAt(along)

            // moves directly onto another wire.
            const other = await wirePoint(page.locator('path.ghostwire[class*="vetha2c8d7c"]'))
            await page.mouse.move(other.x, other.y)
            await expect(tooltip).toHaveText(
                'virtual peer-to-peer Ethernet: vetha2c8d7c in the initial network namespace ⟷ eth1 in mock_foo_1')
            await expectTooltipAt(other)

            await page.getByRole('banner').hover()
            await expect(tip).toBeHidden()
        })

        test('describes the other end of a veth in the tooltip of its network interface', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            const tooltip = page.getByRole('tooltip').filter({ hasText: 'peer-to-peer Ethernet network interface' })

            await page.locator(`[id$="nif-${netnsIdOf('init (1)')}-veth331ca5e"]`).hover()
            await expect(tooltip).toContainText('⟷ eth0 in mock_bar_1 of compose project mock')

            await page.locator(`[id$="nif-${netnsIdOf('mock_bar_1')}-eth0"]`).hover()
            // the peer information follows the IP addresses.
            await expect(tooltip).toHaveText(new RegExp(
                '\\d⟷ veth331ca5e on bridge br-0e0c550e79bb \\(~mock_othernetwork\\) in the initial network namespace$'))
        })

        test('re-lays out the wires when resizing', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            const nifs = [
                page.locator(`[id$="nif-${netnsIdOf('init (1)')}-veth331ca5e"]`),
                page.locator(`[id$="nif-${netnsIdOf('mock_bar_1')}-eth0"]`),
            ]
            const wire = page.locator('path.wire[class*="veth331ca5e"]')
            const centers = async () => Promise.all(nifs.map(async nif => {
                const box = (await nif.boundingBox())!
                return Math.round(box.y + box.height / 2)
            }))
            // the vertical offsets of the wire ends from the centers of the
            // network interfaces it connects.
            const offsets = async () => {
                const [ends, box] = [await centers(), (await wire.boundingBox())!]
                return [box.y - Math.min(...ends), box.y + box.height - Math.max(...ends)].map(Math.round)
            }
            await expect.poll(async () => (await offsets()).every(offset => Math.abs(offset) < 20)).toBe(true)
            const wired = await offsets()
            const before = await centers()

            // reflows the network namespaces while staying at the large iX
            // breakpoint, which would otherwise re-render the wires anyway.
            await page.setViewportSize({ width: 1920, height: 720 })
            await expect.poll(centers).not.toEqual(before)
            await expect.poll(offsets).toEqual(wired)
        })

        test.describe('with a dummy network interface', () => {

            const discoveryData = structuredClone(discovery)
            const netns = discoveryData['network-namespaces']
                .find((netns: { netnsid: number }) => netns.netnsid === netnsIdOf('mock_bar_1'))
            const lo = netns['network-interfaces'].find((nif: { name: string }) => nif.name === 'lo')
            netns['network-interfaces'].push({
                ...structuredClone(lo),
                id: 'nif-dummy0', index: 99, name: 'dummy0', kind: 'dummy', loopback: false,
                addresses: { ipv4: [], ipv6: [], mac: '02:00:00:00:00:01' },
            })
            test.use({ discoveryData })

            test('highlights the wire of a hovered dummy network interface and vice versa', async ({ page }) => {
                await gotoAndDiscover(page, '/w')
                const badge = page.locator(`[id$="nif-${netnsIdOf('mock_bar_1')}-dummy0"]`)
                const wire = page.locator('path.wire[class*="dummy0"]')
                await expect(wire).toBeAttached()

                await badge.hover()
                await expect(wire).toHaveClass(/\bhot\b/)
                await page.getByRole('banner').hover()
                await expect(wire).not.toHaveClass(/\bhot\b/)

                const point = await wirePoint(page.locator('path.ghostwire[class*="dummy0"]'))
                await page.mouse.move(point.x, point.y)
                await expect(badge).toHaveClass(/\bhot\b/)
            })

        })

        test.describe('with a proxy-redirect network', () => {

            const discoveryData = structuredClone(discovery)
            discoveryData['network-namespaces']
                .flatMap((netns: { 'network-interfaces': unknown[] }) => netns['network-interfaces'])
                .find((nif: { labels?: Record<string, string> }) =>
                    nif.labels?.['gostwire/network/name'] === 'mock_othernetwork')
                .labels['gostwire/network/name'] = 'proxy-redirect'
            test.use({ discoveryData })

            test('lets the wires and network interfaces of the network glow', async ({ page }) => {
                await gotoAndDiscover(page, '/w')
                const wire = (nif: string) => page.locator(`path.wire[class*="${nif}"]`)
                await expect(page.locator('path.wire.glow')).toHaveCount(2)
                await expect(wire('veth331ca5e')).toHaveClass(/\bglow\b/)
                await expect(wire('vetha2c8d7c')).toHaveClass(/\bglow\b/)
                await expect(wire('veth911ea5d')).not.toHaveClass(/\bglow\b/)

                const glowingBadge = (containee: string, nif: string) =>
                    page.locator(`[id$="nif-${netnsIdOf(containee)}-${nif}"] > .glow`)
                for (const [containee, nif] of [
                    ['init (1)', 'br-0e0c550e79bb'], ['init (1)', 'veth331ca5e'],
                    ['mock_bar_1', 'eth0'], ['mock_foo_1', 'eth1'],
                ]) {
                    await expect(glowingBadge(containee, nif)).toHaveCount(1)
                }
                await expect(glowingBadge('init (1)', 'br-da7d52599c0d')).toHaveCount(0)
                await expect(glowingBadge('mock_foo_1', 'eth0')).toHaveCount(0)

                const point = await wirePoint(page.locator('path.ghostwire[class*="veth331ca5e"]'))
                await page.mouse.move(point.x, point.y)
                await expect(page.getByRole('tooltip').filter({ hasText: '⟷' })).toHaveText(
                    'virtual peer-to-peer Ethernet of the proxy-redirect network: '
                    + 'veth331ca5e in the initial network namespace ⟷ eth0 in mock_bar_1')
            })

        })

    })

    test.describe('details', () => {

        test('shows all but the "lo"-only process network namespaces', async ({ page }) => {
            await gotoAndDiscover(page, '/n')
            for (const id of shownNetnsIds) {
                await expect(netnsCard(page, id)).toBeAttached()
            }
            for (const id of hiddenNetnsIds) {
                await expect(netnsCard(page, id)).toHaveCount(0)
            }
        })

        test('maximizes and minimizes a single network namespace', async ({ page }) => {
            const id = netnsIdOf('mock_bar_1')
            await gotoAndDiscover(page, '/n')
            await netnsCard(page, id)
                .getByRole('link', { name: 'show only this network namespace' }).click()
            await expect(page).toHaveURL(new RegExp(`/n/${id}$`))
            await expect(netnsCard(page, id)).toBeAttached()
            await expect(netnsCard(page, netnsIdOf('mock_foo_1'))).toHaveCount(0)
            await main(page).getByRole('link', { name: 'back to overall view' }).click()
            await expect(page).toHaveURL(/\/n$/)
        })

        test('collapses and expands card sections', async ({ page }) => {
            await gotoAndDiscover(page, '/n')
            const card = netnsCard(page, netnsIdOf('init (1)'))
            const toggle = card.getByRole('button', { name: 'containees', exact: true })
            const caps = card.getByText('bounding caps')
            await expect(toggle).toHaveAttribute('aria-expanded', 'true')
            await expect(caps).toBeVisible()
            await toggle.click()
            await expect(toggle).toHaveAttribute('aria-expanded', 'false')
            await expect(caps).toBeHidden()
            await toggle.click()
            await expect(toggle).toHaveAttribute('aria-expanded', 'true')
            await expect(caps).toBeVisible()
        })

        test('deep-links to the network namespace of a containee name', async ({ page }) => {
            await gotoAndDiscover(page, '/n/mock_foo_1')
            await expect(netnsCard(page, netnsIdOf('mock_foo_1'))).toBeAttached()
        })

        test('suggests similar containees for an unknown name', async ({ page }) => {
            await gotoAndDiscover(page, '/n/mockbar')
            await expect(main(page)).toContainText('unknown network namespace identifier')
            await expect(main(page)).toContainText('Did you mean')
            await main(page).getByRole('button').filter({ hasText: 'mock_bar_1' }).click()
            await expect(page).toHaveURL(/\/n\/mock_bar_1$/)
            await expect(netnsCard(page, netnsIdOf('mock_bar_1'))).toBeAttached()
        })

        test('navigates to neighbor containers', async ({ page }) => {
            await gotoAndDiscover(page, '/n')
            const neighbor = netnsCard(page, netnsIdOf('mock_foo_1'))
            const neighborhood = page.locator(`[id$="netns-${netnsIdOf('mock_bar_1')}-neighborhood"]`)
            await neighborhood.scrollIntoViewIfNeeded()
            await expect(neighbor).not.toBeInViewport()
            await neighborhood.getByRole('button', { name: 'mock_foo_1' }).click()
            await expect(neighbor).toBeInViewport()
        })

        test('lists listening ports before connected ports', async ({ page }) => {
            await gotoAndDiscover(page, '/n')
            const ports = page.locator(`[id$="netns-${netnsIdOf('init (1)')}-ports"]`)
            // the remote ports of the transport ports with local port 5000.
            await expect.poll(async () => (await tableRows(ports))
                .filter(cells => cells[4] === ':5000')
                .map(cells => cells[7])).toEqual(['', ':53748'])
        })

        test.describe('with forwarded ports', () => {

            const hostNetnsId = netnsIdOf('init (1)')
            const server = discovery['network-namespaces']
                .flatMap((netns: { containers: object[] }) => netns.containers)
                .find((containee: { name: string }) => containee.name === 'ghostwire_ghostwire_1')
            const forwarding = (port: number, forwardPort: number, owners: object[]) => ({
                protocol: 'tcp', ip: '0.0.0.0', port, servicename: '',
                'forward-ip': '172.17.0.2', 'forward-port': forwardPort, 'forward-servicename': '',
                netnsid: hostNetnsId, owners,
            })
            const discoveryData = structuredClone(discovery)
            const hostNetns = discoveryData['network-namespaces'].find(
                (netns: { netnsid: number }) => netns.netnsid === hostNetnsId)
            hostNetns['forwarded-ports'].ipv4 = [
                forwarding(9000, 80, [{ pid: server.pid, cmdline: server.cmdline, 'container-idref': server.id }]),
                forwarding(8000, 443, []),
            ]
            test.use({ discoveryData })

            const forwardedPorts = (page: Page) => page.locator(`[id$="netns-${hostNetnsId}-fwports"]`)
            const transportPorts = (page: Page) => page.locator(`[id$="netns-${hostNetnsId}-ports"]`)

            test('orders forwarded ports by their original ports', async ({ page }) => {
                await gotoAndDiscover(page, '/n')
                await expect.poll(async () => (await tableRows(forwardedPorts(page))).map(cells => cells[2]))
                    .toEqual([':8000', ':9000'])
            })

            test('shows the projects of the processes serving forwarded ports', async ({ page }) => {
                await gotoAndDiscover(page, '/n')
                await expect(forwardedPorts(page).getByRole('row').filter({ hasText: ':9000' }).locator('td').last())
                    .toHaveText(/^ghostwire · ghostwire_ghostwire_1 · /)
            })

            test('labels the groups of port users as apps on Industrial Edge devices', async ({ page }) => {
                await gotoAndDiscover(page, `/n/${hostNetnsId}`)
                for (const table of [forwardedPorts(page), transportPorts(page)]) {
                    await expect(userColumnHeader(table)).toHaveText('App · Container · Process')
                }
            })

            test.describe('without an Industrial Edge runtime', () => {

                test.use({ discoveryData: withoutIERuntime(discoveryData) })

                test('labels the groups of port users as groups', async ({ page }) => {
                    await gotoAndDiscover(page, `/n/${hostNetnsId}`)
                    for (const table of [forwardedPorts(page), transportPorts(page)]) {
                        await expect(userColumnHeader(table)).toHaveText('Group · Container · Process')
                    }
                })

            })

        })

        test.describe('with VXLAN addresses', () => {

            const discoveryData = structuredClone(discovery)
            const vxlaner = discoveryData['network-namespaces']
                .find((netns: { netnsid: number }) => netns.netnsid === netnsIdOf('mock_vxlaner_1'))
            const vxlan = vxlaner['network-interfaces']
                .find((nif: { name: string }) => nif.name === 'vxtestlan').vxlan
            vxlan.remote = { remote_ipv6: '2001:db8::1' }
            vxlan.source = { source_ipv6: '2001:db8::2' }
            vxlan['source-portrange'] = { low: 32768, high: 61000 }
            test.use({ discoveryData })

            test('shows the remote and local addresses and ports', async ({ page }) => {
                await gotoAndDiscover(page, '/n')
                const details = netnsCard(page, netnsIdOf('mock_vxlaner_1'))
                await expect(details).toContainText('VXLAN remote: [2001:db8::1]:4789')
                await expect(details).toContainText('VXLAN local: 2001:db8::2')
                await expect(details).toContainText('VXLAN source ports: 32768–61000')

                // without remote and local addresses, and the default source ports.
                const unknown = netnsCard(page, netnsIdOf('init (1)'))
                await expect(unknown).toContainText('VXLAN ID: 12346')
                await expect(unknown).toContainText('VXLAN remote port: 4789')
                await expect(unknown).not.toContainText(/VXLAN (local|source ports):/)
            })

        })

    })

    test.describe('host ports', () => {

        test('lists open and forwarding host ports', async ({ page }) => {
            await gotoAndDiscover(page, '/lochla')
            await expect(main(page)).toContainText('Open & Forwarding Host Ports')
            await expect(main(page).getByRole('cell', { name: 'ssh', exact: true }).first()).toBeVisible()
            await expect(main(page).getByRole('cell', { name: 'ipp', exact: true }).first()).toBeVisible()
        })

        test('keeps the sort order when refreshing', async ({ page }) => {
            await gotoAndDiscover(page, '/lochla')
            const header = (name: string) => main(page).getByRole('columnheader', { name, exact: true }).first()
            const protoPorts = async () => (await tableRows(main(page))).map(cells => [cells[0], cells[2]])
            // descending ports, with ties in descending protocol order.
            for (const name of ['Proto', 'Proto', 'Port', 'Port']) {
                await header(name).getByRole('button').click()
            }
            const sorted = [
                ['TCP', ':5000'], ['UDP', ':631'], ['TCP', ':631'], ['UDP', ':68'],
                ['UDP', ':53'], ['TCP', ':53'], ['TCP', ':22'],
            ]
            await expect(header('Port')).toHaveAttribute('aria-sort', 'descending')
            await expect.poll(protoPorts).toEqual(sorted)

            await discover(page)
            await expect(page.getByRole('banner').getByRole('button', { name: 'refresh', exact: true }))
                .toBeEnabled()
            await expect(header('Port')).toHaveAttribute('aria-sort', 'descending')
            expect(await protoPorts()).toEqual(sorted)
        })

        test.describe('with a forwarded port without known users', () => {

            const discoveryData = structuredClone(discovery)
            const hostNetns = discoveryData['network-namespaces'].find(
                (netns: { netnsid: number }) => netns.netnsid === netnsIdOf('init (1)'))
            hostNetns['forwarded-ports'].ipv4 = [{
                protocol: 'tcp', ip: '0.0.0.0', port: 8080, servicename: 'http-alt',
                'forward-ip': '172.17.0.2', 'forward-port': 80, 'forward-servicename': 'http',
                netnsid: hostNetns.netnsid, owners: [],
            }]
            test.use({ discoveryData })

            test('sorts by users', async ({ page }) => {
                await gotoAndDiscover(page, '/lochla')
                const header = main(page).getByRole('columnheader', { name: 'App · Container · Process' })
                await header.getByRole('button').click()
                await expect(header).toHaveAttribute('aria-sort', 'ascending')
                await expect(main(page).locator('tbody tr').first()).toContainText('172.17.0.2')
            })

        })

        test.describe('without an Industrial Edge runtime', () => {

            test.use({ discoveryData: withoutIERuntime(discovery) })

            test('labels the groups of port users as groups', async ({ page }) => {
                await gotoAndDiscover(page, '/lochla')
                await expect(userColumnHeader(main(page))).toHaveText('Group · Container · Process')
            })

        })

    })

    test('shows app and discovery engine versions', async ({ page }) => {
        await gotoAndDiscover(page, '/about')
        await expect(aboutOverlay(page)).toContainText(/web app version:\s*\S+/)
        await expect(aboutOverlay(page)).toContainText(
            `discovery backend engine: ${discovery.metadata['creator-id']} ${discovery.metadata['creator-version']}`)
    })

    test('vertically centers the ghost while discovering', async ({ page }) => {
        // never answer, so that the discovery stays ongoing.
        await page.route(url => url.pathname === '/json', () => { })
        for (const path of ['/w', '/n', '/lochla', '/n/mock_bar_1']) {
            await test.step(path, async () => {
                await page.goto(path)
                await page.getByRole('banner').getByRole('button', { name: 'refresh', exact: true }).click()
                const ghost = (await main(page).locator('svg:has(path[fill="#0f6674"])').boundingBox())!
                const area = (await main(page).boundingBox())!
                expect(Math.abs((ghost.y + ghost.height / 2) - (area.y + area.height / 2)))
                    .toBeLessThan(ghost.height / 2)
            })
        }
    })

    test.describe('application menu', () => {

        test('links to all views', async ({ page }) => {
            const views: [string, RegExp][] = [
                ['Host Ports', /\/lochla$/],
                ['Details', /\/n$/],
                ['Help', /\/help\/gw$/],
                ['Wiring', /\/w$/],
            ]
            await page.goto('/about')
            for (const [label, url] of views) {
                await menuItem(page, label).click()
                await expect(page).toHaveURL(url)
                await expect(main(page)).not.toBeEmpty()
                await expect(aboutOverlay(page)).toBeHidden()
            }
        })

        test('binds the overlays to their routes, keeping the current view', async ({ page }) => {
            await gotoAndDiscover(page, '/n')
            await menuItem(page, 'Settings').click()
            await expect(page).toHaveURL(/\/settings$/)
            await expect(settingsOverlay(page)).toBeVisible()
            await expect(netnsCard(page, shownNetnsIds[0])).toBeAttached()

            await page.getByRole('button', { name: 'Close Settings' }).click()
            await expect(page).toHaveURL(/\/n$/)
            await expect(settingsOverlay(page)).toBeHidden()

            await page.goBack()
            await expect(page).toHaveURL(/\/settings$/)
            await expect(settingsOverlay(page)).toBeVisible()

            await menuItem(page, 'About').click()
            await expect(page).toHaveURL(/\/about$/)
            await expect(aboutOverlay(page)).toBeVisible()
            await expect(settingsOverlay(page)).toBeHidden()
        })

        test('binds the overlay tabs to their routes', async ({ page }) => {
            const tab = (name: string) => settingsOverlay(page).getByRole('tab', { name, exact: true })
            const selected = (name: string) =>
                settingsOverlay(page).getByRole('tab', { name, exact: true, selected: true })
            await gotoAndDiscover(page, '/n')
            await menuItem(page, 'Settings').click()
            await expect(selected('Network Layer')).toBeVisible()

            await tab('Data Link Layer').click()
            await expect(page).toHaveURL(/\/settings\/datalink$/)
            await expect(settingsOverlay(page)
                .getByRole('switch', { name: '"lo" network interfaces' })).toBeVisible()
            await tab('Containees').click()
            await expect(page).toHaveURL(/\/settings\/containees$/)

            await page.goBack()
            await expect(page).toHaveURL(/\/settings\/datalink$/)
            await expect(selected('Data Link Layer')).toBeVisible()
            await page.goBack()
            await expect(page).toHaveURL(/\/settings$/)
            await expect(selected('Network Layer')).toBeVisible()
            // going back must not have cut off the forward history.
            await page.goForward()
            await page.goForward()
            await expect(page).toHaveURL(/\/settings\/containees$/)
            await expect(selected('Containees')).toBeVisible()

            // reopens with the last shown tab.
            await page.getByRole('button', { name: 'Close Settings' }).click()
            await expect(page).toHaveURL(/\/n$/)
            await menuItem(page, 'Settings').click()
            await expect(page).toHaveURL(/\/settings\/containees$/)
            await expect(netnsCard(page, shownNetnsIds[0])).toBeAttached()
        })

        test('deep-links to overlay tabs, falling back to the first tab', async ({ page }) => {
            await page.goto('/settings/expansion')
            await expect(settingsOverlay(page)
                .getByRole('tab', { name: 'Detail Sections', selected: true })).toBeVisible()
            await expect(settingsOverlay(page).getByRole('combobox', { name: 'Routes' })).toBeVisible()

            await page.goto('/settings/nonsense')
            await expect(page).toHaveURL(/\/settings$/)
            await expect(settingsOverlay(page)
                .getByRole('tab', { name: 'Network Layer', selected: true })).toBeVisible()

            // without legal links, there is no legal information tab.
            await page.goto('/about/legal')
            await expect(page).toHaveURL(/\/about$/)
            await expect(aboutOverlay(page).getByRole('tab')).toHaveText(['About'])
        })

        test('remembers being expanded only on large screens', async ({ page }) => {
            // iX's large screen breakpoint is above 80em.
            const lg = { width: 1400, height: 800 }
            await page.setViewportSize(lg)
            await page.goto('/w')
            await menuToggle(page, 'Expand').click()
            await page.reload()
            await expect(menuToggle(page, 'Collapse')).toBeVisible()

            await page.setViewportSize({ width: 1000, height: 800 })
            await expect(menuToggle(page, 'Expand')).toBeVisible()
            await menuToggle(page, 'Expand').click()
            await menuToggle(page, 'Collapse').click()
            await page.setViewportSize(lg)
            await expect(menuToggle(page, 'Collapse')).toBeVisible()
        })

    })

    test.describe('containee navigator', () => {

        test('navigates to a containee in the wiring view', async ({ page }) => {
            const id = netnsIdOf('mock_bar_1')
            await gotoAndDiscover(page, '/w')
            await navigator(page).getByRole('link').filter({ hasText: 'mock_bar_1' }).click()
            await expect(page).toHaveURL(new RegExp(`/w#.*netns-${id}$`))
            await expect(netnsCard(page, id)).toBeInViewport()
        })

        test('scrolls to the top of the card of a containee', async ({ page }) => {
            const id = netnsIdOf('kindlymock-worker')
            for (const view of ['/w', '/n']) {
                await test.step(view, async () => {
                    await gotoAndDiscover(page, view)
                    await navigator(page).getByRole('link').filter({ hasText: 'kindlymock-worker' }).click()
                    // the distance of the card's top edge from the top of the
                    // view, once smooth scrolling has settled: the card must
                    // be fully visible, with some distance to the top.
                    const distance = async () =>
                        (await netnsCard(page, id).boundingBox())!.y - (await main(page).boundingBox())!.y
                    // Under load, rendering the navigation in a busy view
                    // and then smoothly scrolling can take longer than 5s.
                    await expect(async () => {
                        const before = await distance()
                        await page.waitForTimeout(100)
                        const settled = await distance()
                        expect(settled).toBe(before)
                        expect(settled).toBeGreaterThanOrEqual(4)
                        expect(settled).toBeLessThan(12)
                    }).toPass({ timeout: 10_000 })
                })
            }
        })

        test('filters containees', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            await containeeFilter(page).fill('nostalgic')
            await expect(main(page)).toContainText('filtering applied')
            await expect(netnsCard(page, netnsIdOf('nostalgic_shannon'))).toBeVisible()
            await expect(netnsCard(page, netnsIdOf('mock_bar_1'))).toHaveCount(0)
            await expect(navigator(page).getByRole('link')).toHaveText([/nostalgic_shannon/])

            await page.getByRole('button', { name: 'clear filter' }).click()
            await expect(containeeFilter(page)).toHaveValue('')
            await expect(main(page)).not.toContainText('filtering applied')
            await expect(netnsCard(page, netnsIdOf('mock_bar_1'))).toBeVisible()
        })

        test('filters by comma-separated substrings, but not regular expressions', async ({ page }) => {
            const links = navigator(page).getByRole('link')
            await gotoAndDiscover(page, '/w')
            await containeeFilter(page).fill('NOSTALGIC,mock_bar , ')
            await expect(links).toHaveText([/mock_bar_1/, /nostalgic_shannon/])
            await expect(netnsCard(page, netnsIdOf('nostalgic_shannon'))).toBeVisible()
            await expect(netnsCard(page, netnsIdOf('mock_bar_1'))).toBeVisible()
            await expect(netnsCard(page, netnsIdOf('mock_foo_1'))).toHaveCount(0)

            await page.getByRole('button', { name: 'regular expression' }).click()
            await expect(page.getByRole('button', { name: 'regular expression' })).toHaveAttribute('aria-pressed', 'true')
            await expect(links).toHaveCount(0)
            await containeeFilter(page).fill('nostalgic|mock_bar')
            await expect(links).toHaveText([/mock_bar_1/, /nostalgic_shannon/])

            // invalid regular expressions get indicated.
            await containeeFilter(page).fill('mock[')
            await expect(containeeFilter(page)).toHaveAttribute('aria-invalid', 'true')
            await expect(page.getByText('invalid regular expression').filter({ visible: true })).toBeVisible()
        })

        test('filters by composer project name', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            await containeeFilter(page).fill('mock')
            await expect(main(page)).toContainText('filtering applied')
            // "edge-iot-core" doesn't contain its composer project name
            // "mock", so its IP stack can only match via the project name.
            await expect(netnsCard(page, netnsIdOf('edge-iot-core'))).toBeVisible()
            await expect(netnsCard(page, netnsIdOf('nostalgic_shannon'))).toHaveCount(0)
        })

        test('shows only the matching members of a composer project', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            await containeeFilter(page).fill('edge-iot')
            await expect(netnsCard(page, netnsIdOf('edge-iot-core'))).toBeVisible()
            // ...other members of the same "mock" composer project must now be
            // filtered out.
            await expect(netnsCard(page, netnsIdOf('mock_bar_1'))).toHaveCount(0)
        })

        test('applies project-aware filtering also in the details view', async ({ page }) => {
            await gotoAndDiscover(page, '/n')
            await containeeFilter(page).fill('edge-iot')
            await expect(netnsCard(page, netnsIdOf('edge-iot-core'))).toBeAttached()
            await expect(netnsCard(page, netnsIdOf('mock_bar_1'))).toHaveCount(0)
            await containeeFilter(page).fill('mock')
            // mock_bar_1 only reappears after the changed filter has been
            // applied; edge-iot-core then proves project name matching.
            await expect(netnsCard(page, netnsIdOf('mock_bar_1'))).toBeAttached()
            await expect(netnsCard(page, netnsIdOf('edge-iot-core'))).toBeAttached()
        })

        test('marks the current containee in single views, without filtering', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            await containeeFilter(page).fill('mock')
            await expect(netnsCard(page, netnsIdOf('nostalgic_shannon'))).toHaveCount(0)
            await main(page).getByRole('button').filter({ hasText: 'mock_bar_1' }).click()
            await expect(page).toHaveURL(/\/w\/mock_bar_1$/)
            await expect(containeeFilter(page)).toHaveCount(0)
            await expect(navigator(page).getByRole('link').filter({ hasText: 'mock_bar_1' }))
                .toHaveAttribute('aria-current', 'page')
            await expect(navigator(page).getByRole('link').filter({ hasText: 'nostalgic_shannon' }))
                .toBeVisible()
        })

        test('focuses the filter via hotkey, and then the first containee', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            await page.getByRole('button', { name: 'Collapse pane' }).click()
            await expect(navigator(page)).toBeHidden()
            await page.keyboard.press('/')
            await expect(containeeFilter(page)).toBeFocused()
            await page.keyboard.type('nostalgic')
            await expect(navigator(page).getByRole('link')).toHaveCount(1)
            await page.keyboard.press('Enter')
            await expect(navigator(page).getByRole('link')).toBeFocused()
        })

        test('remembers being collapsed', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            await page.getByRole('button', { name: 'Collapse pane' }).click()
            await expect(navigator(page)).toBeHidden()
            await page.reload()
            await discover(page)
            await expect(netnsCard(page, shownNetnsIds[0])).toBeVisible()
            await expect(navigator(page)).toBeHidden()
        })

        test('sections containees by their kinds, with apps on Industrial Edge devices', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            await expect(navigator(page).getByRole('button')).toHaveText([
                /^Host\s*1$/,
                /^Apps\s*14$/,
                /^Kubernetes Pods\s*12$/,
                /^Standalone Containers\s*3$/,
            ])
            await expect(navigatorSection(page, 'Apps').locator(icon('groups/AppProject'))).toHaveCount(1)
            const projects = navigator(page).getByRole('list', { name: 'Apps' })
            await expect(projects.getByRole('list', { name: 'mock' }).getByRole('link')
                .filter({ hasText: 'mock_bar_1' })).toBeVisible()
        })

        test.describe('without an Industrial Edge runtime', () => {

            test.use({ discoveryData: withoutIERuntime(discovery) })

            test('names the projects section after compose projects and apps', async ({ page }) => {
                await gotoAndDiscover(page, '/w')
                await expect(navigator(page).getByRole('button')).toHaveText([
                    /^Host\s*1$/,
                    /^Compose Projects & Apps\s*14$/,
                    /^Kubernetes Pods\s*12$/,
                    /^Standalone Containers\s*3$/,
                ])
                const projects = navigatorSection(page, 'Compose Projects & Apps')
                await expect(projects.locator(icon('groups/ComposerProject'))).toHaveCount(1)
                await expect(projects.locator(icon('groups/AppProject'))).toHaveCount(0)
            })

        })

        test.describe('with devcontainers', () => {

            // a stand-alone devcontainer, as well as a codespace in the
            // "packetflix" compose project, together with the
            // ghostwire_ghostwire_1 container moved into this project as a
            // sidecar service.
            const devLabels: Record<string, Record<string, string>> = {
                'nostalgic_shannon': { 'lxkns.devcontainer.name': 'ghostwire' },
                'packetflix_packetflix_1': { 'lxkns.codespace.name': 'fluffy-giggle-4711' },
                'ghostwire_ghostwire_1': { 'com.docker.compose.project': 'packetflix' },
            }
            const discoveryData = structuredClone(discovery)
            discoveryData['network-namespaces']
                .flatMap((netns: { containers: unknown[] }) => netns.containers)
                .forEach((cntr: { name: string, labels: Record<string, string> }) => {
                    cntr.labels = { ...cntr.labels, ...devLabels[cntr.name] }
                })
            test.use({ discoveryData })

            const devcontainers = (page: Page) => navigator(page).getByRole('list', { name: 'Devcontainers' })

            test('sections devcontainers after standalone containers, with their sidecars nested', async ({ page }) => {
                await gotoAndDiscover(page, '/w')
                await expect(navigator(page).getByRole('button')).toHaveText([
                    /^Host\s*1$/,
                    /^Apps\s*12$/,
                    /^Kubernetes Pods\s*12$/,
                    /^Standalone Containers\s*2$/,
                    /^Devcontainers\s*3$/,
                ])
                await expect(devcontainers(page).getByRole('link')).toHaveText([
                    /«fluffy-giggle-4711» packetflix_packetflix_1/,
                    /^ghostwire_ghostwire_1$/,
                    /«ghostwire» nostalgic_shannon/,
                ])
                // the sidecar is nested below its devcontainer, without any
                // compose project header.
                await expect(devcontainers(page).getByRole('list', { name: 'packetflix' }).getByRole('link'))
                    .toHaveText([/ghostwire_ghostwire_1/])
                await expect(devcontainers(page).locator(icon('groups/ComposerProject'))).toHaveCount(0)
                await expect(devcontainers(page).locator(icon('containees/DevContainer'))).toHaveCount(2)

                await devcontainers(page).getByRole('link', { name: /fluffy-giggle-4711/ }).hover()
                await expect(page.getByRole('tooltip').filter({ hasText: 'fluffy-giggle-4711' }))
                    .toContainText('in compose project packetflix')

                await expect(netnsCard(page, netnsIdOf('nostalgic_shannon')))
                    .toContainText('«ghostwire» nostalgic_shannon')
            })

            test('filters by devcontainer name', async ({ page }) => {
                await gotoAndDiscover(page, '/w')
                await containeeFilter(page).fill('fluffy')
                await expect(navigator(page).getByRole('link')).toHaveText([/packetflix_packetflix_1/])
                await expect(netnsCard(page, netnsIdOf('packetflix_packetflix_1'))).toBeVisible()
            })

            test('groups sidecars by their compose project when their devcontainer is filtered out', async ({ page }) => {
                await gotoAndDiscover(page, '/w')
                await containeeFilter(page).fill('ghostwire_ghostwire')
                await expect(devcontainers(page).getByRole('list', { name: 'packetflix' }).getByRole('link'))
                    .toHaveText([/ghostwire_ghostwire_1/])
                await expect(devcontainers(page).locator(icon('groups/ComposerProject'))).toHaveCount(1)
            })

        })

        test('remembers collapsed sections, expanding them for filter matches', async ({ page }) => {
            const pods = navigatorSection(page, 'Kubernetes Pods')
            const coredns = navigator(page).getByRole('link').filter({ hasText: 'coredns' })
            await gotoAndDiscover(page, '/w')
            await pods.click()
            await expect(pods).toHaveAttribute('aria-expanded', 'false')
            await expect(coredns).toHaveCount(0)
            await page.reload()
            await discover(page)
            await expect(navigatorSection(page, 'Host')).toHaveAttribute('aria-expanded', 'true')
            await expect(pods).toHaveAttribute('aria-expanded', 'false')

            await containeeFilter(page).fill('coredns')
            await expect(pods).toHaveAttribute('aria-expanded', 'true')
            await expect(coredns).toHaveCount(2)
            // collapsing again sticks while still filtering.
            await pods.click()
            await expect(coredns).toHaveCount(0)
            await pods.click()
            await expect(coredns).toHaveCount(2)
            await containeeFilter(page).fill('')
            await expect(pods).toHaveAttribute('aria-expanded', 'true')
            await pods.click()
            await expect(pods).toHaveAttribute('aria-expanded', 'false')
        })

        test('expands the collapsed section of the current containee', async ({ page }) => {
            const projects = navigatorSection(page, 'Apps')
            await gotoAndDiscover(page, '/w')
            await projects.click()
            await expect(projects).toHaveAttribute('aria-expanded', 'false')
            await main(page).getByRole('button').filter({ hasText: 'mock_bar_1' }).click()
            await expect(page).toHaveURL(/\/w\/mock_bar_1$/)
            await expect(projects).toHaveAttribute('aria-expanded', 'true')
            await expect(navigator(page).getByRole('link').filter({ hasText: 'mock_bar_1' }))
                .toHaveAttribute('aria-current', 'page')
            await main(page).getByRole('link', { name: 'back to overall view' }).click()
            await expect(projects).toHaveAttribute('aria-expanded', 'false')
        })

    })

})
