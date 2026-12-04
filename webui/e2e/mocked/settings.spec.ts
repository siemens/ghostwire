import type { Locator } from '@playwright/test'
import { iconLightDark, iconMoon, iconSun } from '@siemens/ix-icons/icons'

import { discover, gotoAndDiscover, menuItem, settingsOverlay } from '../fixtures'
import { expect, hiddenNetnsIds, netnsCard, shownNetnsIds, test } from './discovery'

test.describe('settings', () => {

    test('shows "lo"-only process network namespaces when enabled, persistently', async ({ page }) => {
        const id = hiddenNetnsIds[0]
        await page.goto('/settings/datalink')
        const toggle = settingsOverlay(page).getByRole('switch', { name: 'Isolated network namespaces' })
        // iX controls update their checked states asynchronously, so click
        // instead of check() and then wait for the state change.
        await toggle.click()
        await expect(toggle).toBeChecked()
        await gotoAndDiscover(page, '/w')
        await expect(netnsCard(page, id)).toBeVisible()
        await expect(page.getByRole('img', {
            name: `${shownNetnsIds.length + hiddenNetnsIds.length} network namespaces`, exact: true,
        })).toBeVisible()
        await page.reload()
        await discover(page)
        await expect(netnsCard(page, id)).toBeVisible()
    })

    test('switches the theme from the application menu, below the settings', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' })
        await page.goto('/settings')
        const html = page.locator('html')
        await expect(html).toHaveAttribute('data-ix-theme', 'community')
        const toggle = page.locator('ix-menu').getByRole('menuitemcheckbox', { name: /^Toggle theme/ })
        const expectTheme = async (name: string, icon: string, colorSchema: string) => {
            await expect(toggle).toHaveAccessibleName(`Toggle theme (${name})`)
            await expect(page.locator('ix-menu #toggleTheme')).toHaveJSProperty('icon', icon)
            await expect(html).toHaveAttribute('data-ix-color-schema', colorSchema)
        }

        // following the iX application menu guide, the theme toggle sits
        // between the settings and the about items.
        const top = async (item: Locator) => (await item.boundingBox())!.y
        const toggleTop = await top(toggle)
        expect(await top(menuItem(page, 'Settings'))).toBeLessThan(toggleTop)
        expect(await top(menuItem(page, 'About & legal information'))).toBeGreaterThan(toggleTop)

        await expectTheme('system', iconLightDark, 'light')
        await toggle.click()
        await expectTheme('light', iconSun, 'light')
        await toggle.click()
        await expectTheme('dark', iconMoon, 'dark')
        // switching the theme keeps the settings open.
        await expect(page).toHaveURL(/\/settings$/)
        await expect(settingsOverlay(page)).toBeVisible()

        await page.reload()
        await expectTheme('dark', iconMoon, 'dark')

        await toggle.click()
        await expectTheme('system', iconLightDark, 'light')
        await page.emulateMedia({ colorScheme: 'dark' })
        await expect(html).toHaveAttribute('data-ix-color-schema', 'dark')
    })

    test('keeps the fields in place while a cutoff selector list is open', async ({ page }) => {
        await page.goto('/settings/expansion')
        const containees = settingsOverlay(page).getByRole('combobox', { name: 'Containees' })
        const below = settingsOverlay(page).getByRole('combobox', { name: 'Forwarded transport ports' })
        await expect(below).toBeVisible()
        // relative to the opened selector, so the overlay's slide-in doesn't matter.
        const offset = async () => (await below.boundingBox())!.y - (await containees.boundingBox())!.y
        const closedOffset = await offset()

        await containees.click()
        const option = page.getByRole('option', { name: 'up to 5 containees' })
        await expect(option).toBeVisible()
        expect(await offset()).toBe(closedOffset)

        await option.click()
        await expect(settingsOverlay(page).locator('ix-select').first()).toHaveJSProperty('value', '5')
        expect(await offset()).toBe(closedOffset)
    })

})
