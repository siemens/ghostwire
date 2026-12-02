import type { Page } from '@playwright/test'

import { gotoAndDiscover, ixModal, main } from '../fixtures'
import { discovery, expect, test } from './discovery'

const nifInfoModal = (page: Page) => ixModal(page, 'Network Interface Information')

// Opens the information modal of the first network interface shown, or of the
// first network interface with the specified name.
const openNifInfoModal = async (page: Page, nifname?: string) => {
    const nifs = nifname ? main(page).locator('.nifandrels', { hasText: nifname }) : main(page)
    await nifs.getByRole('button', { name: 'network interface information' }).first().click()
    const modal = nifInfoModal(page)
    await expect(modal.getByRole('dialog')).toBeVisible()
    await expect(modal).toContainText('interface name')
    return modal
}

test.describe('network interface information', () => {

    for (const path of ['/n', '/n/mock_foo_1']) {
        test(`opens from the details view ${path}`, async ({ page }) => {
            await gotoAndDiscover(page, path)
            const modal = await openNifInfoModal(page)
            await expect(modal).toContainText('type/kind')
            const close = modal.getByRole('button', { name: 'Close', exact: true })
            await expect(close).toBeFocused()
            await close.click()
            await expect(modal.getByRole('dialog')).toBeHidden()
        })
    }

    test('copies the information to the clipboard', async ({ page }) => {
        await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
        await gotoAndDiscover(page, '/n')
        const modal = await openNifInfoModal(page)
        await modal.getByRole('button', { name: 'Copy' }).click()
        await expect(modal.getByRole('button', { name: 'Copied' })).toBeVisible()
        const text = await page.evaluate(() => navigator.clipboard.readText())
        const name = text.match(/^interface name: (.+)$/m)?.[1]
        expect(name).toBeTruthy()
        await expect(modal).toContainText(name!)
        expect(text).toMatch(/^type\/kind: .+$/m)
        // addresses come last, in the order MAC, IPv4, IPv6.
        expect(text).toMatch(/^driver: [^]*^MAC address: .+\n(IPv4 address: .+\/\d+\n)+(IPv6 address: .+\/\d+\n)+$/m)
    })

    // Ghostwire sets the aliases of the network interfaces of Docker networks
    // to the network names, labelling them with the network names; however,
    // the mocked discovery lacks these labels.
    const aliased = 'br-0cc0f64cb048'
    const alias = 'ghost-in-da-box'

    test('shows aliases', async ({ page }) => {
        await gotoAndDiscover(page, '/n')
        const modal = await openNifInfoModal(page, aliased)
        await expect(modal).toContainText(`alias${alias}`)
    })

    test.describe('with network name labels', () => {

        const labeled = structuredClone(discovery)
        for (const netns of labeled['network-namespaces']) {
            for (const nif of netns['network-interfaces']) {
                if (nif.alias) {
                    nif.labels = { ...nif.labels, 'gostwire/network/name': nif.alias }
                }
            }
        }

        test.use({ discoveryData: labeled })

        test('hides aliases synthesized from network names', async ({ page }) => {
            await gotoAndDiscover(page, '/n')
            const modal = await openNifInfoModal(page, aliased)
            await expect(modal).toContainText(aliased)
            await expect(modal).not.toContainText('alias')
        })

    })

})
