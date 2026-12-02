import { discover, gotoAndDiscover, menuItem, settingsOverlay } from '../fixtures'
import { expect, hiddenNetnsIds, netnsCard, test } from './discovery'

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
        await page.reload()
        await discover(page)
        await expect(netnsCard(page, id)).toBeVisible()
    })

    test('switches the theme', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' })
        await page.goto('/settings')
        const body = page.locator('body')
        const lightBackground = await body.evaluate(el => getComputedStyle(el).backgroundColor)
        const html = page.locator('html')
        await expect(html).toHaveAttribute('data-ix-theme', 'community')
        await expect(html).toHaveAttribute('data-ix-color-schema', 'light')
        const dark = settingsOverlay(page).getByRole('radiogroup', { name: 'Theme' })
            .getByRole('radio', { name: 'dark' })
        await dark.click()
        await expect(dark).toBeChecked()
        await expect(body).not.toHaveCSS('background-color', lightBackground)
        await expect(html).toHaveAttribute('data-ix-color-schema', 'dark')
    })

    test('switches the theme from the application menu, in sync with the settings', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' })
        await page.goto('/settings')
        const html = page.locator('html')
        const switcher = menuItem(page, 'Theme')
        const radio = (name: string) => settingsOverlay(page)
            .getByRole('radiogroup', { name: 'Theme' }).getByRole('radio', { name })
        await expect(switcher).toHaveAccessibleName('Toggle theme (currently system)')

        await switcher.click()
        await expect(switcher).toHaveAccessibleName('Toggle theme (currently light)')
        await expect(radio('light')).toBeChecked()
        await switcher.click()
        await expect(switcher).toHaveAccessibleName('Toggle theme (currently dark)')
        await expect(html).toHaveAttribute('data-ix-color-schema', 'dark')
        await expect(radio('dark')).toBeChecked()
        // switching the theme keeps the settings open.
        await expect(page).toHaveURL(/\/settings$/)
        await expect(settingsOverlay(page)).toBeVisible()

        await page.reload()
        await expect(html).toHaveAttribute('data-ix-color-schema', 'dark')
        await expect(switcher).toHaveAccessibleName('Toggle theme (currently dark)')

        await switcher.click()
        await expect(switcher).toHaveAccessibleName('Toggle theme (currently system)')
        await expect(radio('system')).toBeChecked()
        await expect(html).toHaveAttribute('data-ix-color-schema', 'light')
        await page.emulateMedia({ colorScheme: 'dark' })
        await expect(html).toHaveAttribute('data-ix-color-schema', 'dark')
    })

})
