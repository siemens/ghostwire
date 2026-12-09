import type { Page } from '@playwright/test'

import { aboutOverlay, gotoAndDiscover, main, tocTitles } from '../fixtures'
import { expect, test } from '../mocked/discovery'
import { exampleBackgrounds, exampleTheme } from './overlay/exampletheme'

// Tests the production build with the e2e/branded/overlay/config.tsx app
// configuration, see playwright.config.ts.

const brand = 'Example Netview'

// Returns the rgb() CSS color of the specified "#rrggbb" color.
const rgb = (hex: string) => `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`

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
        // The dark background of the iX theme stays, as it isn't overridden.
        await expect(page.locator('body')).toHaveCSS('background-color', rgb(exampleBackgrounds.dark[0]))
    })

    for (const colorScheme of ['light', 'dark'] as const) {
        test(`follows the configured iX theme in ${colorScheme} mode`, async ({ page }) => {
            await page.emulateMedia({ colorScheme })
            await page.goto('/help/navigator')
            await expect(page.locator('html')).toHaveAttribute('data-ix-theme', exampleTheme)
            // The background tokens of the example theme use light-dark(), so
            // they need to resolve for the color schema switched to, too.
            const switched = colorScheme === 'light' ? 'dark' : 'light'
            for (const schema of [colorScheme, switched]) {
                await page.emulateMedia({ colorScheme: schema })
                const [background0, background1] = exampleBackgrounds[schema].map(rgb)
                // The iX application shell gets its colors from the iX theme,
                // and so do the cards...
                await expect(page.locator('ix-application-header')).toHaveCSS('background-color', background1)
                await expect(main(page).locator('.card').first()).toHaveCSS('background-color', background1)
                // ...while the MUI theme derives its colors from the iX
                // theme's design tokens, such as the body background in dark
                // mode, where the theme options don't override it.
                if (schema === 'dark') {
                    await expect(page.locator('body')).toHaveCSS('background-color', background0)
                }
            }
        })
    }

    test('falls back to the community iX theme without the configured one', async ({ page }) => {
        // drops the CSS of the example iX theme, which the configuration
        // overlay injects.
        await page.addInitScript(theme => {
            const appendChild = Node.prototype.appendChild
            Node.prototype.appendChild = function <T extends Node>(this: Node, node: T): T {
                return node instanceof HTMLStyleElement && !!node.textContent?.includes(`data-ix-theme=${theme}`)
                    ? node
                    : appendChild.call(this, node) as T
            }
        }, exampleTheme)
        const warnings: string[] = []
        page.on('console', msg => {
            if (msg.type() === 'warning') {
                warnings.push(msg.text())
            }
        })
        await page.emulateMedia({ colorScheme: 'dark' })
        await page.goto('/help/navigator')
        await expect(page.locator('html')).toHaveAttribute('data-ix-theme', 'community')
        const header = page.locator('ix-application-header')
        const background1 = await header.evaluate(el => getComputedStyle(el).backgroundColor)
        expect(background1).not.toBe(rgb(exampleBackgrounds.dark[1]))
        await expect(main(page).locator('.card').first()).toHaveCSS('background-color', background1)
        // the MUI theme falls back to the community theme, too.
        const background0 = await page.evaluate(() => {
            const probe = document.createElement('div')
            probe.style.backgroundColor = 'var(--si-sys-color-background-0)'
            document.body.append(probe)
            const color = getComputedStyle(probe).backgroundColor
            probe.remove()
            return color
        })
        expect(background0).not.toBe(rgb(exampleBackgrounds.dark[0]))
        await expect(page.locator('body')).toHaveCSS('background-color', background0)
        expect(warnings).toContain(`Siemens iX theme "${exampleTheme}" not loaded, falling back to "community"`)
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
