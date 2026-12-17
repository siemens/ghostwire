// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Page } from '@playwright/test'

import { main } from '../fixtures'
import { expect, test } from '../mocked/discovery'

// Tests the auto-refresh intervals of the e2e/branded/overlay/config.tsx app
// configuration, which lack "off" and label one of their intervals.

const refreshIntervalKey = 'gw.refresh.interval'

/** Returns the auto-refresh menu button with the specified accessible name. */
const intervalsButton = (page: Page, name: string) => page.locator(`ix-dropdown-button[aria-label="${name}"]`)

/** Returns the items of the opened auto-refresh menu. */
const intervalItems = (page: Page) =>
    page.locator('ix-dropdown-button[aria-label^="auto-refresh"]').getByRole('menuitem')

/** Returns the item of the opened auto-refresh menu with the specified label. */
const intervalItem = (page: Page, label: string) =>
    page.locator('ix-dropdown-button[aria-label^="auto-refresh"]').getByRole('menuitem', { name: label, exact: true })

const storedInterval = (page: Page) => page.evaluate(key => localStorage.getItem(key), refreshIntervalKey)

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

test.describe('auto-refresh intervals', () => {

    test('offers "off" and the configured intervals, in order', async ({ page }) => {
        await page.goto('/w')
        await intervalsButton(page, 'auto-refresh off').click()
        const items = intervalItems(page)
        const labels = ['off', '10s', 'every 2 minutes']
        await expect(items).toHaveCount(labels.length)
        for (const [index, label] of labels.entries()) {
            await expect(items.nth(index)).toHaveAccessibleName(label)
        }
        await expect(intervalItem(page, 'off')).toHaveJSProperty('checked', true)
    })

    test('remembers the chosen interval', async ({ page }) => {
        await page.goto('/w')
        await intervalsButton(page, 'auto-refresh off').click()
        await intervalItem(page, 'every 2 minutes').click()
        const interval = intervalsButton(page, 'auto-refresh interval 2min')
        await expect(interval).toBeAttached()
        expect(await storedInterval(page)).toBe('120000')

        const discoveries = discoveryRequests(page)
        await page.reload()
        await expect(interval).toBeAttached()
        // automatic refreshing discovers right away.
        await expect.poll(() => discoveries.length).toBeGreaterThanOrEqual(1)
        await interval.click()
        await expect(intervalItem(page, 'every 2 minutes')).toHaveJSProperty('checked', true)
        await expect(intervalItem(page, 'off')).toHaveJSProperty('checked', false)
    })

    test('does not discover automatically for a stored interval not offered', async ({ page }) => {
        // 1s is a default interval, but not one of the configured intervals.
        await page.addInitScript(key => localStorage.setItem(key, '1000'), refreshIntervalKey)
        const discoveries = discoveryRequests(page)
        await page.goto('/w')
        await page.waitForLoadState('networkidle')
        await expect(intervalsButton(page, 'auto-refresh off')).toBeAttached()
        await expect(main(page)).toContainText('nothing discovered yet')
        expect(discoveries).toHaveLength(0)
        expect(await storedInterval(page)).toBe('1000')
    })

})
