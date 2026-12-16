import type { Page } from '@playwright/test'

import {
    aboutOverlay, expectChapterRendered, expectCurrentChapter, gotoAndDiscover, main, menuItem, navigator,
    navigatorSection, overlayTabContent, rgb, tocTitles,
} from '../fixtures'
import { expect, test } from '../mocked/discovery'
import { exampleAccents, exampleBackgrounds, exampleTheme } from './overlay/exampletheme'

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

    // Not only the iX application shell, including the settings and the
    // modals, follows the iX theme, but also Ghostwire's own views, such as
    // the headings and links in help chapters.
    const helpLink = async (page: Page) => {
        await page.goto('/help/navigator')
        const link = main(page).getByRole('link', { name: 'containees', exact: true }).first()
        await expect(link).toBeVisible()
        return link
    }

    for (const colorScheme of ['light', 'dark'] as const) {
        test(`applies the iX theme's colors in ${colorScheme} mode`, async ({ page }) => {
            await page.emulateMedia({ colorScheme })
            const accent = rgb(exampleAccents[colorScheme])
            await expect(await helpLink(page)).toHaveCSS('color', accent)
            await expect(main(page).getByRole('heading', { level: 1 })).toHaveCSS('color', accent)
            await expect(page.locator('body')).toHaveCSS('background-color', rgb(exampleBackgrounds[colorScheme][0]))
        })
    }

    test('applies the iX theme\'s fonts', async ({ page }) => {
        // the example theme keeps the fonts of the iX community theme, as
        // Ghostwire's fonts apply only to the community theme itself.
        await helpLink(page)
        await expect(page.locator('body')).toHaveCSS('font-family', /^Arial,/)
    })

    for (const colorScheme of ['light', 'dark'] as const) {
        test(`follows the configured iX theme in ${colorScheme} mode`, async ({ page }) => {
            await page.emulateMedia({ colorScheme })
            // the chapter about network interfaces shows its examples on cards.
            await page.goto('/help/nifs')
            await expect(page.locator('html')).toHaveAttribute('data-ix-theme', exampleTheme)
            // The background tokens of the example theme use light-dark(), so
            // they need to resolve for the color schema switched to, too.
            const switched = colorScheme === 'light' ? 'dark' : 'light'
            for (const schema of [colorScheme, switched] as const) {
                await page.emulateMedia({ colorScheme: schema })
                const [background0, background1] = exampleBackgrounds[schema].map(rgb)
                // The iX application shell gets its colors from the iX theme,
                // and so do the cards using the iX design tokens directly...
                await expect(page.locator('ix-application-header')).toHaveCSS('background-color', background1)
                await expect(main(page).locator('.card').first()).toHaveCSS('background-color', background1)
                // ...as well as the Ghostwire theme deriving its colors from
                // the iX theme's design tokens, such as the body background.
                await expect(page.locator('body')).toHaveCSS('background-color', background0)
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
        await page.goto('/help/nifs')
        await expect(page.locator('html')).toHaveAttribute('data-ix-theme', 'community')
        const header = page.locator('ix-application-header')
        const background1 = await header.evaluate(el => getComputedStyle(el).backgroundColor)
        expect(background1).not.toBe(rgb(exampleBackgrounds.dark[1]))
        await expect(main(page).locator('.card').first()).toHaveCSS('background-color', background1)
        // the Ghostwire theme falls back to the community theme, too.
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

    test.describe('About tabs', () => {

        const tab = (page: Page, name: string, selected?: boolean) =>
            aboutOverlay(page).getByRole('tab', { name, exact: true, selected })

        test('shows the configured tabs in order, with their contents and links', async ({ page }) => {
            await gotoAndDiscover(page, '/about')
            const about = aboutOverlay(page)
            await expect(about.getByRole('heading', { name: `About ${brand}`, exact: true })).toBeVisible()
            await expect(about.getByRole('tab')).toHaveText(['Overview', 'License', 'Imprint & Notices', 'Ghostwire About'])
            await expect(tab(page, 'Overview', true)).toBeVisible()
            await expect(about.getByRole('heading', { name: brand, exact: true })).toBeVisible()
            await expect(about).toContainText('An example downstream distribution')
            await expect(about).toContainText('web app version: 9.8.7-example')

            await tab(page, 'License').click()
            await expect(page).toHaveURL(/\/about\/license$/)
            await expect(about.getByRole('heading', { name: 'License', exact: true })).toBeVisible()
            await expect(about).toContainText(`${brand} is an example of license terms shown inside the app`)

            await tab(page, 'Imprint & Notices').click()
            await expect(page).toHaveURL(/\/about\/legal$/)
            const links = about.getByRole('list', { name: 'Imprint & Notices' }).getByRole('link')
            await expect(links).toHaveText(['Imprint', 'Open Source Software Notices'])
            await expect(links.first()).toHaveAttribute('href', 'https://example.org/imprint')
            await expect(links.first()).toHaveAttribute('target', '_blank')

            // the reused upstream about tab.
            await tab(page, 'Ghostwire About').click()
            await expect(page).toHaveURL(/\/about\/upstream-about$/)
            await expect(about.getByRole('heading', { name: 'In a Nutshell' })).toBeVisible()
        })

        test('deep-links to tabs, falling back to the first tab', async ({ page }) => {
            for (const [path, name] of [
                ['/about/license', 'License'],
                ['/about/legal', 'Imprint & Notices'],
                ['/about/upstream-about', 'Ghostwire About'],
            ]) {
                await page.goto(path)
                await expect(tab(page, name, true)).toBeVisible()
            }
            await page.goto('/about/nonsense')
            await expect(page).toHaveURL(/\/about$/)
            await expect(tab(page, 'Overview', true)).toBeVisible()
        })

        test('reopens with the last shown tab', async ({ page }) => {
            await page.goto('/w')
            await menuItem(page, 'About & legal information').click()
            await expect(page).toHaveURL(/\/about$/)
            await tab(page, 'License').click()
            await expect(page).toHaveURL(/\/about\/license$/)
            await page.getByRole('button', { name: 'Close About' }).click()
            await expect(page).toHaveURL(/\/w$/)
            await menuItem(page, 'About & legal information').click()
            await expect(page).toHaveURL(/\/about\/license$/)
            await expect(tab(page, 'License', true)).toBeVisible()
        })

        // In a low window, the reused upstream about tab is taller than the
        // overlay, so its content needs to scroll, keeping its distance to the
        // scrollbar, which lines up with the end of the tabs; the content also
        // keeps the gap of iX's own tab layout to the tabs.
        test('scrolls a long tab, spacing its content from the tabs and scrollbar', async ({ page }) => {
            await page.setViewportSize({ width: 1280, height: 320 })
            await page.goto('/about/upstream-about')
            const about = aboutOverlay(page)
            const content = overlayTabContent(about)
            await expect(content).toHaveAccessibleName('Ghostwire About')
            await expect(about.getByRole('heading', { name: 'In a Nutshell' })).toBeVisible()
            await expect.poll(() => content.evaluate(el => el.scrollHeight - el.clientHeight)).toBeGreaterThan(0)
            await expect(about).toBeInViewport({ ratio: 1 })
            await expect(content).toBeInViewport({ ratio: 1 })

            const last = content.getByRole('listitem').last()
            await expect(last).toContainText('packet capture streaming')
            await last.scrollIntoViewIfNeeded()
            await expect(last).toBeInViewport()

            const { top, right, clientRight, contentRight } = await content.evaluate(el => {
                const box = el.getBoundingClientRect()
                return {
                    top: box.top,
                    right: box.right,
                    clientRight: box.left + el.clientLeft + el.clientWidth,
                    contentRight: Math.max(...[...el.children].map(child => child.getBoundingClientRect().right)),
                }
            })
            expect(clientRight - contentRight).toBeGreaterThanOrEqual(16)
            const tabs = await about.locator(':scope > ix-tabs').boundingBox()
            expect(right).toBeCloseTo(tabs!.x + tabs!.width, 0)
            expect(top - (tabs!.y + tabs!.height)).toBeCloseTo(24, 0)

            await page.getByRole('button', { name: 'Close About' }).click()
            await expect(about).toBeHidden()
        })

    })

    test.describe('help chapters', () => {

        const search = (page: Page) => page.getByRole('textbox', { name: 'search help' })
        const results = (page: Page) => page.getByRole('list', { name: 'search results' })

        test('opens the own first chapter from the menu', async ({ page }) => {
            await page.goto('/w')
            await menuItem(page, 'Help').click()
            await expect(page).toHaveURL(/\/help\/start$/)
            await expectChapterRendered(page)
            await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Getting Started')
            await expectCurrentChapter(page, 'Getting Started')
        })

        test('lands on the own first chapter from the about content', async ({ page }) => {
            await page.goto('/about')
            await aboutOverlay(page).getByRole('link', { name: 'help', exact: true }).click()
            await expect(page).toHaveURL(/\/help\/start$/)
            await expectChapterRendered(page)
            await expectCurrentChapter(page, 'Getting Started')
        })

        test('reuses the upstream chapters, titling the first one with the brand name', async ({ page }) => {
            await page.goto('/help/gw')
            const titles = await tocTitles(page)
            expect(titles.slice(0, 3)).toEqual(['Getting Started', brand, 'Menu and App Header'])
            await expectChapterRendered(page)
            await expectCurrentChapter(page, brand)
        })

        test('searches the own chapter', async ({ page }) => {
            await page.goto('/help/gw')
            await search(page).fill('sanitized discovery')
            const result = results(page).getByRole('list', { name: 'matches in Getting Started' }).getByRole('link')
            await expect(result).toHaveCount(1)
            await expect(result).toContainText('Apps and Their Networks')
            await result.click()
            await expect(page).toHaveURL(/\/help\/start#apps-and-their-networks$/)
            await expect(main(page).getByRole('heading', { name: 'Apps and Their Networks', level: 2 })).toBeInViewport()
        })

        test('renders living examples from discovery data', async ({ page }) => {
            await page.goto('/help/start')
            await expectChapterRendered(page)
            // the wiring example groups the Industrial Edge app into a card with
            // the app's title and icon, wired to the "proxy-redirect" network.
            const frame = main(page).getByRole('group', { name: 'Living example – hover and click to explore', exact: true })
            const app = frame.locator('.flavor-ie-app')
            await expect(app).toContainText('netview (Example Netview App)')
            await expect(app.locator('img')).toBeVisible()
            await expect(frame.locator('path.wire[class*="veth5d6e7f8"]')).toBeAttached()
            // the framed wiring shows on the help's own background, without
            // any opaque card tray between the frame and the cards.
            expect(await app.evaluate(card => {
                const backgrounds = []
                for (let el = card.parentElement; el && el.tagName !== 'FIELDSET'; el = el.parentElement) {
                    backgrounds.push(getComputedStyle(el).backgroundColor)
                }
                return backgrounds.filter(bg => bg !== 'rgba(0, 0, 0, 0)')
            })).toEqual([])
            // the navigator example lists the app in the "Apps" section of an
            // Industrial Edge device.
            await expect(navigatorSection(page, 'Apps')).toBeVisible()
            await expect(navigator(page)).toContainText('netview-app-1')
        })

        // Several wiring examples on the same page share network namespaces,
        // and a network interface badge in the prose precedes the second
        // example; each example nevertheless wires its own network interfaces.
        test('wires each of several living examples to its own network interfaces', async ({ page }) => {
            await page.goto('/help/start')
            await expectChapterRendered(page)
            const frames = main(page).getByRole('group', { name: /^Living example – hover and click to explore/ })
            await expect(frames).toHaveCount(2)
            // the app's network interface shows in the prose and in both
            // examples, each time with its own DOM element ID.
            const appNifs = main(page).locator('[id$="nif-4026532400-eth0"]')
            await expect(appNifs).toHaveCount(3)
            expect(new Set(await appNifs.evaluateAll(els => els.map(el => el.id))).size).toBe(3)

            for (const [index, wires] of [[0, 3], [1, 2]] as const) {
                const frame = frames.nth(index)
                await expect(frame.locator('svg path.wire')).toHaveCount(wires)
                // each wire starts within its own wiring and its ends are
                // level with the centers of the network interfaces it
                // connects in the same example.
                await expect(async () => {
                    expect(await frame.evaluate(frame => {
                        const frameBox = frame.getBoundingClientRect()
                        const center = (el: Element) => {
                            const box = el.getBoundingClientRect()
                            return (box.top + box.bottom) / 2
                        }
                        return [...frame.querySelectorAll<SVGPathElement>('svg path.wire')].flatMap(wire => {
                            const relation = [...wire.classList].find(cls => cls.includes('rel-nif-'))!
                            const ctm = wire.getScreenCTM()!
                            const [start, end] = [0, wire.getTotalLength()]
                                .map(at => wire.getPointAtLength(at).matrixTransform(ctm))
                            const svgBox = wire.ownerSVGElement!.getBoundingClientRect()
                            const misplaced: string[] = []
                            if (start.y < svgBox.top || start.y > svgBox.bottom
                                || start.x < frameBox.left || start.x > frameBox.right) {
                                misplaced.push(`${relation} starts outside of its wiring`)
                            }
                            const nifs = [...frame.getElementsByClassName(relation)]
                                .filter(el => !(el instanceof SVGElement))
                            const ends = (wire.classList.contains('external') ? [start.y] : [start.y, end.y])
                                .sort((a, b) => a - b)
                            const centers = nifs.map(center).sort((a, b) => a - b)
                            if (centers.length !== ends.length
                                || ends.some((y, idx) => Math.abs(y - centers[idx]) > 3)) {
                                misplaced.push(`${relation} ends at ${ends} instead of ${centers}`)
                            }
                            return misplaced
                        })
                    })).toEqual([])
                }).toPass()
            }

            // hovering the app's network interface in the second example
            // highlights its wire only in the second example.
            await frames.nth(1).locator('[id$="nif-4026532400-eth0"]').hover()
            await expect(frames.nth(1).locator('path.wire.hot')).toHaveCount(1)
            await expect(frames.nth(0).locator('path.wire.hot')).toHaveCount(0)
        })

    })

})
