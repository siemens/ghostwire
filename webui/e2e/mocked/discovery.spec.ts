import type { Page } from '@playwright/test'

import { discover, gotoAndDiscover, main } from '../fixtures'
import { expect, shownNetnsIds, netnsCard, test } from './discovery'

/** Returns the discovery API requests the page makes from now on. */
const discoveryRequests = (page: Page) => {
    const requests: string[] = []
    page.on('request', req => {
        if (new URL(req.url()).pathname === '/json') {
            requests.push(req.url())
        }
    })
    return requests
}

/**
 * Loads the wiring view, expecting it to not discover on its own, and returns
 * the discovery API requests the page makes from now on.
 */
const loadWithoutDiscovery = async (page: Page) => {
    const discoveries = discoveryRequests(page)
    await page.goto('/w')
    await page.waitForLoadState('networkidle')
    expect(discoveries).toHaveLength(0)
    await expect(main(page)).toContainText('nothing discovered yet')
    return discoveries
}

test.describe('discovery', () => {

    test('does not discover until the user refreshes', async ({ page }) => {
        const discoveries = await loadWithoutDiscovery(page)

        await discover(page)
        await expect(netnsCard(page, shownNetnsIds[0])).toBeVisible()
        expect(discoveries).toHaveLength(1)
    })

    // 2000 is a valid interval, but not offered by the default intervals.
    for (const stored of ['"bogus"', 'garbage{', '250', '2000']) {
        test(`does not discover automatically for the invalid stored refresh interval ${stored}`, async ({ page }) => {
            await page.addInitScript(value => localStorage.setItem('gw.refresh.interval', value), stored)
            await loadWithoutDiscovery(page)
            await expect(page.locator('ix-dropdown-button[aria-label="auto-refresh off"]')).toBeAttached()
        })
    }

    test('remembers the automatic refresh interval', async ({ page }) => {
        const discoveries = discoveryRequests(page)
        await page.goto('/w')
        await page.locator('ix-dropdown-button[aria-label="auto-refresh off"]').click()
        await page.locator('ix-dropdown-item', { hasText: /^1s$/ }).click()
        const interval = page.locator('ix-dropdown-button[aria-label="auto-refresh interval 1s"]')
        await expect(interval).toBeAttached()
        expect(await page.evaluate(() => localStorage.getItem('gw.refresh.interval'))).toBe('1000')

        await page.reload()
        discoveries.length = 0
        await expect(interval).toBeAttached()
        await expect.poll(() => discoveries.length).toBeGreaterThanOrEqual(2)
    })

    test('shows a spinner on the refresh button while a discovery takes long', async ({ page }) => {
        let respond = () => { }
        await page.route(url => url.pathname === '/json', async route => {
            await new Promise<void>(resolve => { respond = resolve })
            await route.fallback()
        })
        await page.goto('/w')
        const refresh = page.getByRole('banner').getByRole('button', { name: 'refresh', exact: true })
        await expect(refresh.locator('ix-spinner')).toHaveCount(0)

        await refresh.click()
        await expect(refresh.locator('ix-spinner')).toBeVisible()
        await expect(refresh).toBeDisabled()

        respond()
        await expect(netnsCard(page, shownNetnsIds[0])).toBeVisible()
        await expect(refresh.locator('ix-spinner')).toHaveCount(0)
        await expect(refresh).toBeEnabled()
    })

    test.describe('failing', () => {

        test.use({
            discoveryStatus: 500,
            allowedConsoleErrors: [/the server responded with a status of 500/],
        })

        test('notifies about the failure and shows no namespaces', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            await expect(page.getByText(/^refreshing failed: 500/).first()).toBeVisible()
            await expect(main(page)).toContainText('nothing discovered yet')
        })

        test('notifies about each failure, even with the same message', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            const notifications = page.getByText(/^refreshing failed: 500/)
            await expect(notifications).toHaveCount(1)
            await discover(page)
            await expect(notifications).toHaveCount(2)
        })

    })

})
