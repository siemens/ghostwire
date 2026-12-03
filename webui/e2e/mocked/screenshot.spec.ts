import { readFileSync } from 'node:fs'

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

    test('captures the styled wires across the full width of the wiring view', async ({ page }) => {
        await gotoAndDiscover(page, '/w')
        // the wiring view captures the parent of the breadboard, which renders
        // its wires as SVG next to the network namespace cards.
        const measure = () => page.evaluate(() => {
            const wire = document.querySelector<SVGPathElement>('path.wire.veth')!
            const shot = wire.closest('svg')!.parentElement!.parentElement!
            // a point on the straight segment starting at the network interface.
            const at = wire.getPointAtLength(12).matrixTransform(wire.getScreenCTM()!)
            const rect = shot.getBoundingClientRect()
            return {
                clientWidth: shot.clientWidth,
                width: shot.scrollWidth,
                height: shot.scrollHeight,
                x: Math.round(at.x - rect.left),
                y: Math.round(at.y - rect.top),
                stroke: getComputedStyle(wire).stroke,
            }
        })
        // the breadboard lays out its wires again after the cards have settled.
        let settled: Awaited<ReturnType<typeof measure>> | undefined
        await expect.poll(async () => {
            const previous = settled
            settled = await measure()
            return JSON.stringify(settled) === JSON.stringify(previous)
        }, { intervals: [500] }).toBe(true)
        const expected = settled!
        expect(expected.width, 'wires overflowing the view').toBeGreaterThan(expected.clientWidth)

        const modal = await openScreenshotModal(page)
        await modal.locator('ix-select').click()
        await page.getByRole('option', { name: 'single density' }).click()
        const downloaded = page.waitForEvent('download')
        await modal.getByRole('button', { name: 'Download' }).click()
        const png = readFileSync(await (await downloaded).path())
        expect({ width: png.readUInt32BE(16), height: png.readUInt32BE(20) })
            .toEqual({ width: expected.width, height: expected.height })

        const pixel = await page.evaluate(async ({ url, x, y }) => {
            const image = new Image()
            image.src = url
            await image.decode()
            const ctx = new OffscreenCanvas(1, 1).getContext('2d')!
            ctx.drawImage(image, -x, -y)
            const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
            return `rgb(${r}, ${g}, ${b})`
        }, { url: `data:image/png;base64,${png.toString('base64')}`, x: expected.x, y: expected.y })
        expect(pixel).toBe(expected.stroke)
    })

    test('spins while capturing, discarding the capture when closed', async ({ page }) => {
        let downloads = 0
        page.on('download', () => downloads++)
        await gotoAndDiscover(page, '/w')
        // keeps the capture going by holding back the fonts it embeds.
        let release = () => { }
        const held = new Promise<void>(resolve => { release = resolve })
        await page.route('**/*.woff2', async route => {
            await held
            await route.fallback()
        })

        const modal = await openScreenshotModal(page)
        const download = modal.getByRole('button', { name: 'Download' })
        await download.click()
        await expect(download.locator('ix-spinner')).toBeVisible()
        await expect(download).toBeDisabled()
        await expect(modal.locator('ix-select')).toHaveJSProperty('disabled', true)
        await modal.getByRole('button', { name: 'Cancel' }).click()
        await expect(modal.getByRole('dialog')).toBeHidden()
        release()

        // the discarded capture finishes before this capture, which only
        // starts now.
        await openScreenshotModal(page)
        await expect(modal.locator('ix-select')).toHaveJSProperty('disabled', false)
        const downloaded = page.waitForEvent('download')
        await download.click()
        await downloaded
        await expect(page.getByText('successfully captured image')).toHaveCount(1)
        expect(downloads).toBe(1)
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
