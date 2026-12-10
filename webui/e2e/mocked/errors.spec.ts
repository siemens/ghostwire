import type { Page } from '@playwright/test'

import { expectChapterRendered, gotoAndDiscover, ixModal, main, menuItem, tocChapter } from '../fixtures'
import { discovery, expect, netnsCard, netnsIdOf, test } from './discovery'

// Production builds of React only report minified error messages.
const reactNotAChild = /Minified React error #31/

test.describe('error handling', () => {

    test.describe('crashing view', () => {

        test.use({
            discoveryData: {
                ...discovery,
                metadata: { ...discovery.metadata, hostname: { malformed: true } },
            },
            allowedConsoleErrors: [reactNotAChild],
        })

        test('keeps the app usable and recovers on navigation', async ({ page }) => {
            await gotoAndDiscover(page, '/n')
            await expect(main(page)).toContainText("This view couldn't be shown")
            await expect(page.getByRole('banner')).toBeVisible()

            await menuItem(page, 'Help').click()
            await expect(page).toHaveURL(/\/help\/gw$/)
            await expectChapterRendered(page)
            await expect(main(page)).not.toContainText("couldn't be shown")
        })

    })

    test.describe('crashing network namespace card', () => {

        const crashingNetnsId = netnsIdOf('mock_bar_1')

        const malformed = structuredClone(discovery)
        const crashingNetns = malformed['network-namespaces']
            .find((netns: { netnsid: number }) => netns.netnsid === crashingNetnsId)
        crashingNetns['transport-ports'].ipv4[0]['local-servicename'] = { malformed: true }

        test.use({
            discoveryData: malformed,
            allowedConsoleErrors: [reactNotAChild],
        })

        test('only replaces the crashing card', async ({ page }) => {
            await gotoAndDiscover(page, '/n')
            await expect(main(page)).toContainText(
                `network namespace ${crashingNetnsId} couldn't be shown`)
            await expect(netnsCard(page, crashingNetnsId)).toHaveCount(0)
            await expect(netnsCard(page, netnsIdOf('mock_foo_1'))).toBeAttached()
        })

    })

    test.describe('help chapter failing to load', () => {

        test.use({
            allowedConsoleErrors: [
                /Failed to load resource|Failed to fetch dynamically imported module/,
            ],
        })

        const chapterChunk = /\/assets\/Refresh-[^/]+\.js$/

        const loadErrorModal = (page: Page) => ixModal(page, "Content couldn't be loaded")

        /** Opens the failing chapter and returns the modal about it failing to load. */
        const openFailingChapter = async (page: Page) => {
            await page.goto('/help/refresh')
            const modal = loadErrorModal(page)
            await expect(modal.getByRole('dialog')).toBeVisible()
            return modal
        }

        test('offers to retry', async ({ page }) => {
            let failing = true
            await page.route(chapterChunk, route => failing ? route.abort() : route.fallback())

            const modal = await openFailingChapter(page)
            await expect(modal.getByRole('button', { name: 'Reload page' })).toBeFocused()
            await modal.getByRole('button', { name: 'Close modal' }).click()
            await expect(modal.getByRole('dialog')).toBeHidden()
            await expect(main(page)).toContainText("This content couldn't be loaded")

            failing = false
            await main(page).getByRole('button', { name: 'Retry' }).click()
            await expectChapterRendered(page)
            await expect(main(page)).not.toContainText("couldn't be loaded")
        })

        test('retries from the modal, leaving the page usable', async ({ page }) => {
            await page.route(chapterChunk, route => route.abort(), { times: 1 })

            const modal = await openFailingChapter(page)
            await modal.getByRole('button', { name: 'Retry' }).click()
            await expectChapterRendered(page)
            await expect(modal).toHaveCount(0)
            await tocChapter(page, 'Settings').click()
            await expect(page).toHaveURL(/\/help\/settings$/)
        })

        test('offers to reload the page', async ({ page }) => {
            await page.route(chapterChunk, route => route.abort(), { times: 1 })

            const modal = await openFailingChapter(page)
            const reloaded = page.waitForEvent('load')
            await modal.getByRole('button', { name: 'Reload page' }).click()
            await reloaded
            await expectChapterRendered(page)
            await expect(modal).toHaveCount(0)
        })

    })

    test.describe('unhandled errors', () => {

        test.use({ allowedConsoleErrors: [/boom/] })

        test('are posted as notifications', async ({ page }) => {
            await page.goto('/w')
            await expect(main(page)).toContainText('nothing discovered yet')

            await page.evaluate(() => { setTimeout(() => { throw new Error('boom: handler') }) })
            await expect(page.getByText('unexpected error: boom: handler')).toBeVisible()

            await page.evaluate(() => { void Promise.reject(new Error('boom: rejection')) })
            await expect(page.getByText('unexpected error: boom: rejection')).toBeVisible()
        })

        test('are notified once while shown, and at most three at a time', async ({ page }) => {
            await page.goto('/w')
            await expect(main(page)).toContainText('nothing discovered yet')
            const notifications = page.locator('ix-toast')

            await page.evaluate(() => {
                for (const n of [1, 1, 2]) {
                    setTimeout(() => { throw new Error(`boom ${n}`) })
                }
            })
            await expect(notifications).toHaveCount(2)
            await expect(page.getByText('unexpected error: boom 1')).toHaveCount(1)

            // the oldest notification makes room for the newest one.
            await page.evaluate(() => {
                for (const n of [3, 4]) {
                    setTimeout(() => { throw new Error(`boom ${n}`) })
                }
            })
            await expect(notifications).toHaveCount(3)
            await expect(page.getByText('unexpected error: boom 1')).toHaveCount(0)
            await expect(page.getByText('unexpected error: boom 4')).toBeVisible()
        })

    })

})
