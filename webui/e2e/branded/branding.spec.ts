import type { Page } from '@playwright/test'

import { aboutOverlay, gotoAndDiscover, main, tocTitles } from '../fixtures'
import { expect, test } from '../mocked/discovery'

// Tests the production build with the e2e/branded/overlay/config.tsx app
// configuration, see playwright.config.ts.

const brand = 'Example Netview'

test.describe('non-default theme and branding', () => {

    test('brands the app bar, title, and favicon', async ({ page }) => {
        await gotoAndDiscover(page, '/w')
        await expect(page).toHaveTitle(brand)
        const banner = page.getByRole('banner')
        await expect(banner).toContainText(brand)
        await expect(banner.getByTestId('example-brand-icon')).toBeVisible()
        // small assets get inlined as data URLs.
        await expect(page.locator('link[rel~="icon"]')).toHaveAttribute('href', /6a1b9a/)
    })

    test('serves its own page shell', async ({ page, request }) => {
        const shell = await (await request.get('/')).text()
        expect(shell).toContain('<title>Example Netview</title>')
        expect(shell).toContain('<meta name="description" content="Example Netview virtual network discovery" />')
        expect(shell).toContain('You need to enable JavaScript to run the Example Netview app.')
        expect(shell).toMatch(/<script type="module" crossorigin src="\.\/assets\/index-[^"]+\.js">/)
        expect(shell).not.toContain('Ghostwire')
        await page.goto('/w')
        await expect(page.locator('#example-spinner')).toBeHidden()
        await expect(page.getByRole('banner')).toContainText(brand)
    })

    // The iX application shell, including the settings and the modals,
    // follows the iX theme, while the theme options apply to the MUI-based
    // views, such as the headings and links in help chapters.
    const helpLink = async (page: Page) => {
        await page.goto('/help/navigator')
        const link = main(page).getByRole('link', { name: 'containees', exact: true }).first()
        await expect(link).toBeVisible()
        return link
    }

    test('applies the light theme options', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'light' })
        await expect(await helpLink(page)).toHaveCSS('color', 'rgb(106, 27, 154)')
        await expect(main(page).getByRole('heading', { level: 1 })).toHaveCSS('color', 'rgb(106, 27, 154)')
        await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(243, 229, 245)')
    })

    test('applies the dark theme options', async ({ page }) => {
        await page.emulateMedia({ colorScheme: 'dark' })
        await expect(await helpLink(page)).toHaveCSS('color', 'rgb(206, 147, 216)')
        // the dark theme options switch off colored headings.
        const textColor = await page.locator('body').evaluate(body => getComputedStyle(body).color)
        await expect(main(page).getByRole('heading', { level: 1 })).toHaveCSS('color', textColor)
        // The iX dark background stays, as it isn't overridden.
        await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(0, 6, 9)')
    })

    test('shows the about content, version, and legal links', async ({ page }) => {
        await gotoAndDiscover(page, '/about')
        const about = aboutOverlay(page)
        await expect(about.getByRole('heading', { name: `About ${brand}`, exact: true })).toBeVisible()
        await expect(about.getByRole('heading', { name: brand, exact: true })).toBeVisible()
        await expect(about).toContainText('An example downstream distribution')
        await expect(about).toContainText('web app version: 9.8.7-example')
        await about.getByRole('tab', { name: 'Legal Information' }).click()
        await expect(page).toHaveURL(/\/about\/legal$/)
        const links = about.getByRole('list', { name: 'legal information' }).getByRole('link')
        await expect(links).toHaveText(['Imprint', 'Open Source Software Notices'])
        await expect(links.first()).toHaveAttribute('href', 'https://example.org/imprint')

        await page.goto('/about/legal')
        await expect(about.getByRole('tab', { name: 'Legal Information', selected: true })).toBeVisible()
        await expect(links).toHaveText(['Imprint', 'Open Source Software Notices'])
    })

    test('brands the help', async ({ page }) => {
        await page.goto('/help/gw')
        expect((await tocTitles(page))[0]).toBe(brand)
    })

})
