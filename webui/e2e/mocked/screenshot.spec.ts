import type { Locator, Page } from '@playwright/test'

import { gotoAndDiscover, ixModal } from '../fixtures'
import { expect, test } from './discovery'

const screenshotModal = (page: Page) => ixModal(page, 'Download PNG screenshot')

const openScreenshotModal = async (page: Page) => {
    await page.getByRole('banner').getByRole('button', { name: 'download PNG screenshot' }).click()
    const modal = screenshotModal(page)
    await expect(modal.getByRole('dialog')).toBeVisible()
    return modal
}

test.describe('screenshot', () => {

    test('downloads a PNG screenshot with the selected density', async ({ page }) => {
        await gotoAndDiscover(page, '/w')
        const modal = await openScreenshotModal(page)
        await expect(modal).toContainText('Download PNG screenshot')
        const download = modal.getByRole('button', { name: 'Download' })
        await expect(download).toBeFocused()

        await modal.locator('ix-select').click()
        await page.getByRole('option', { name: 'double density' }).click()
        const downloaded = page.waitForEvent('download')
        await download.click()
        expect((await downloaded).suggestedFilename()).toMatch(/^ghostwire-\d{8}-\d{6}\.png$/)
        await expect(modal.getByRole('dialog')).toBeHidden()

        await openScreenshotModal(page)
        await expect(modal.locator('ix-select')).toHaveJSProperty('value', '2')
    })

    const closers: [string, (modal: Locator) => Promise<void>][] = [
        ['cancel button', (modal) => modal.getByRole('button', { name: 'Cancel' }).click()],
        ['close button', (modal) => modal.getByRole('button', { name: 'Close modal' }).click()],
        ['Escape key', (modal) => modal.page().keyboard.press('Escape')],
    ]

    for (const [how, close] of closers) {
        test(`closes without downloading using the ${how}`, async ({ page }) => {
            let downloads = 0
            page.on('download', () => downloads++)
            await gotoAndDiscover(page, '/w')
            const modal = await openScreenshotModal(page)
            await close(modal)
            await expect(modal.getByRole('dialog')).toBeHidden()
            expect(downloads).toBe(0)
        })
    }

})
