import type { Page } from '@playwright/test'

import { gotoAndDiscover, ixModal, main } from '../fixtures'
import { expect, test } from './discovery'

const nifInfoModal = (page: Page) => ixModal(page, 'Network Interface Information')

// Opens the information modal of the first network interface shown.
const openNifInfoModal = async (page: Page) => {
    await main(page).getByRole('button', { name: 'network interface information' }).first().click()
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
    })

})
