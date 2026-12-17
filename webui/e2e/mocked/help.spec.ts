import { readdirSync } from 'node:fs'
import path from 'node:path'

import type { Locator, Page } from '@playwright/test'

import { settingsSections } from '../../packages/ghostwire-ui/src/views/settings/sections'
import {
    expectChapterRendered, expectCurrentChapter, main, settingsOverlay, toc, tocChapter, tocTitles,
} from '../fixtures'
import { expect, test } from './discovery'

const chapterFiles = readdirSync(
    path.join(import.meta.dirname, '../../packages/ghostwire-ui/src/views/help/chapters'))
    .filter(name => name.endsWith('.mdx'))

const viewPaths = [
    '/w', '/n', '/lochla', '/settings', '/about',
    ...settingsSections.map(section => `/settings/${section.key}`),
]

/** Returns the same-origin link paths in the current chapter not in validPaths. */
const invalidChapterLinks = async (page: Page, validPaths: Set<string>) => {
    const origin = new URL(page.url()).origin
    const hrefs = await main(page).locator('a[href]').evaluateAll(
        anchors => anchors.map(a => (a as HTMLAnchorElement).href))
    return hrefs
        .map(href => new URL(href))
        .filter(url => url.origin === origin && !validPaths.has(url.pathname))
        .map(url => url.pathname)
}

test.describe('help', () => {

    test('has a table of contents entry for every chapter file', async ({ page }) => {
        await page.goto('/help')
        expect(await tocTitles(page)).toHaveLength(chapterFiles.length)
    })

    test('renders and deep-links all chapters, with valid in-chapter links', async ({ page }) => {
        test.slow()
        await page.goto('/help')
        const titles = await tocTitles(page)

        const chapterPaths: string[] = []
        for (const title of titles) {
            await test.step(`select "${title}" from table of contents`, async () => {
                await tocChapter(page, title).click()
                await expect(page).toHaveURL(/\/help\/[^/]+$/)
                await expectChapterRendered(page)
                chapterPaths.push(new URL(page.url()).pathname)
                await expectCurrentChapter(page, title)
            })
        }
        expect(new Set(chapterPaths).size, 'unique chapter paths').toBe(titles.length)

        const validPaths = new Set([...viewPaths, ...chapterPaths])
        for (const [idx, chapterPath] of chapterPaths.entries()) {
            await test.step(`deep-link to ${chapterPath}`, async () => {
                await page.goto(chapterPath)
                await expectChapterRendered(page)
                await expectCurrentChapter(page, titles[idx])
                expect.soft(await invalidChapterLinks(page, validPaths),
                    `invalid links in chapter "${titles[idx]}"`).toEqual([])
            })
        }
    })

    test('walks through all chapters forward and backward', async ({ page }) => {
        test.slow()
        await page.goto('/help')
        const titles = await tocTitles(page)
        const prev = main(page).locator('ix-button.prev')
        const next = main(page).locator('ix-button.next')

        await expectChapterRendered(page)
        await expect(prev).toHaveCount(0)
        for (const title of titles.slice(1)) {
            await expect(next).toContainText(title)
            await next.click()
            await expectChapterRendered(page)
        }
        await expect(next).toHaveCount(0)
        for (const title of titles.slice(0, -1).reverse()) {
            await expect(prev).toContainText(title)
            await prev.click()
            await expectChapterRendered(page)
        }
        await expect(prev).toHaveCount(0)
    })

    test('falls back to the first chapter for unknown chapters', async ({ page }) => {
        await page.goto('/help')
        const [first] = await tocTitles(page)
        await page.goto('/help/doesnotexist')
        await expectChapterRendered(page)
        await expectCurrentChapter(page, first)
    })

    test('lists and scrolls to the sections of the current chapter only', async ({ page }) => {
        // returns the distance of the specified heading from the top of the view.
        const headingOffset = (name: string) => main(page).getByRole('heading', { name, level: 2 })
            .evaluate(heading => heading.getBoundingClientRect().top
                - heading.closest('[slot="content"]')!.getBoundingClientRect().top)

        await page.goto('/help/settings')
        await expectChapterRendered(page)
        const sections = toc(page).getByRole('list', { name: 'sections of Settings' }).getByRole('link')
        await expect(sections.first()).toHaveText('Network Layer')
        await expect(sections.last()).toHaveText('Industrial Edge')
        await expect(toc(page).getByRole('list')).toHaveCount(1)

        // even an already visible section scrolls to the top.
        await sections.getByText('Network Layer', { exact: true }).click()
        await expect(page).toHaveURL(/\/help\/settings#network-layer$/)
        await expect(async () => expect(await headingOffset('Network Layer')).toBeLessThan(8)).toPass()

        await sections.last().click()
        await expect(page).toHaveURL(/\/help\/settings#industrial-edge$/)
        await expect(main(page).getByRole('heading', { name: 'Industrial Edge', level: 2 })).toBeInViewport()
        await expectCurrentChapter(page, 'Settings')

        await tocChapter(page, 'Containees').click()
        await expect(toc(page).getByRole('list', { name: 'sections of Containees' })).toBeVisible()
        await expect(toc(page).getByRole('list')).toHaveCount(1)

        // deep links to sections scroll to them after loading the chapter.
        await page.goto('/help/settings#data-link-layer')
        await expectChapterRendered(page)
        await expect(async () => expect(await headingOffset('Data Link Layer')).toBeLessThan(8)).toPass()
    })

    test('remembers the collapsed table of contents', async ({ page }) => {
        await page.goto('/help/settings')
        await page.getByRole('button', { name: 'Collapse pane' }).click()
        await expect(toc(page)).toBeHidden()
        await page.reload()
        await expectChapterRendered(page)
        await expect(toc(page)).toBeHidden()
    })

    test.describe('search', () => {

        const search = (page: Page) => page.getByRole('textbox', { name: 'search help' })
        const results = (page: Page) => page.getByRole('list', { name: 'search results' })

        test('finds sections in all chapters, and navigates to them', async ({ page }) => {
            await page.goto('/help/gw')
            await expectChapterRendered(page)
            await page.keyboard.press('/')
            await expect(search(page)).toBeFocused()
            await page.keyboard.type('Regular  EXPRESSION')
            await expect(toc(page)).toBeHidden()
            const filterResult = results(page).getByRole('list', { name: 'matches in Containee Navigator' })
                .getByRole('link').filter({ hasText: /^Filter/ })
            await expect(filterResult).toContainText('regular expression')
            await expect(filterResult.locator('mark')).toHaveText(['regular', 'expression'])

            await filterResult.click()
            await expect(page).toHaveURL(/\/help\/navigator#filter$/)
            await expect(main(page).getByRole('heading', { name: 'Filter', level: 2 })).toBeInViewport()
            // the results stay until clearing the search.
            await expect(results(page)).toBeVisible()
            await page.getByRole('button', { name: 'clear search' }).click()
            await expect(toc(page)).toBeVisible()
            await expectCurrentChapter(page, 'Containee Navigator')
        })

        test('searches for all words, including the brand name', async ({ page }) => {
            await page.goto('/help')
            await search(page).fill('ghostwire mascot')
            await expect(page.getByRole('status')).toHaveText('no matches')
            await search(page).fill('Ghostwire nutshell')
            await expect(results(page).getByRole('link')).toHaveCount(1)
            await expect(results(page).getByRole('link')).toContainText('Explore')
        })

        test('moves from the search to the first result, and clears with Escape', async ({ page }) => {
            await page.goto('/help')
            await search(page).fill('promiscuous')
            await expect(results(page).getByRole('link').first()).toBeVisible()
            await search(page).press('Enter')
            await expect(results(page).getByRole('link').first()).toBeFocused()
            await search(page).press('Escape')
            await expect(search(page)).toHaveValue('')
            await expect(toc(page)).toBeVisible()
        })

    })

    test('frames living examples flush with the paragraphs', async ({ page }) => {
        await page.goto('/help/wiring')
        await expectChapterRendered(page)
        const frame = main(page).getByRole('group', { name: 'Living example – hover and click to explore' })
        await expect(frame.locator('path.wire').first()).toBeAttached()

        const edges = async (locator: Locator) => {
            const box = (await locator.boundingBox())!
            return [Math.round(box.x), Math.round(box.x + box.width)]
        }
        expect(await edges(frame)).toEqual(
            await edges(main(page).locator('.md-p', { hasText: 'The wiring view shows the discovered' })))
    })

    test('follows in-chapter links to views', async ({ page }) => {
        await page.goto('/help/details')
        await main(page).getByRole('link', { name: 'settings', exact: true }).first().click()
        await expect(page).toHaveURL(/\/settings\/expansion$/)
        await expect(settingsOverlay(page)
            .getByRole('tab', { name: 'Detail Sections', selected: true })).toBeVisible()
        await expect(settingsOverlay(page).getByRole('combobox', { name: 'Routes' })).toBeVisible()
    })

})
