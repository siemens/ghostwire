import { test as base, expect, type Locator, type Page } from '@playwright/test'

export { expect }

type Options = {
    /**
     * console error messages and uncaught exception messages expected by a
     * test that thus must not fail it.
     */
    allowedConsoleErrors: RegExp[]
}

type Fixtures = {
    failOnErrors: void
}

/**
 * Fails tests on uncaught exceptions and console errors, as otherwise crashes
 * might go unnoticed behind error boundary fallbacks; React logs the errors
 * caught by error boundaries to the console.
 */
export const test = base.extend<Options & Fixtures>({
    allowedConsoleErrors: [[], { option: true }],
    failOnErrors: [async ({ page, allowedConsoleErrors }, use) => {
        const errors: string[] = []
        const allowed = (message: string) => allowedConsoleErrors.some(re => re.test(message))
        page.on('pageerror', err => {
            if (!allowed(err.message)) {
                errors.push(`uncaught: ${err.message}`)
            }
        })
        page.on('console', msg => {
            if (msg.type() === 'error' && !allowed(msg.text())) {
                errors.push(`console: ${msg.text()}`)
            }
        })
        await use()
        expect(errors, 'uncaught errors and console errors').toEqual([])
    }, { auto: true }],
})

// The iX application shell renders its landmarks and dialogs inside shadow
// DOMs, so our slotted content isn't a descendant of them for locators; thus,
// locators need to start from the slotted elements instead.

/** Returns the content area showing the current primary view. */
export const main = (page: Page) => page.locator('ix-pane-layout > [slot="content"]')

/** Returns the settings overlay of the application menu. */
export const settingsOverlay = (page: Page) => page.locator('ix-menu-settings')

/** Returns the about overlay of the application menu. */
export const aboutOverlay = (page: Page) => page.locator('ix-menu-about')

/**
 * Returns the tab panel of the specified settings or about overlay, which
 * scrolls the content of the shown tab.
 */
export const overlayTabContent = (overlay: Locator) => overlay.getByRole('tabpanel')

/**
 * Returns the iX modal with the specified header title; use `.getByRole('dialog')`
 * on it to check whether the modal is shown.
 */
export const ixModal = (page: Page, title: string) =>
    page.locator('ix-modal', { has: page.locator('ix-modal-header', { hasText: title }) })

/** Returns the application menu item with the specified name. */
export const menuItem = (page: Page, name: string) =>
    page.locator('ix-menu').getByRole('menuitem', { name })

/** Returns the expand/collapse button of the application menu. */
export const menuToggle = (page: Page, name: 'Expand' | 'Collapse') =>
    page.locator('ix-menu').getByRole('button', { name, exact: true })

/** Returns the list of the containee navigator. */
export const navigator = (page: Page) => page.getByRole('list', { name: 'containees' })

/** Returns the collapsible header of the containee navigator section with the specified label. */
export const navigatorSection = (page: Page, label: string) =>
    navigator(page).getByRole('button', { name: label })

/** Returns the containee filter input in the navigator pane. */
export const containeeFilter = (page: Page) => page.getByRole('textbox', { name: 'filter' })

/**
 * Refreshes the discovery via the application header button and waits for the
 * discovery API response, as automatic refreshing is off by default.
 */
export const discover = async (page: Page) => {
    const response = page.waitForResponse(resp => new URL(resp.url()).pathname.endsWith('/json'))
    await page.getByRole('banner').getByRole('button', { name: 'refresh', exact: true }).click()
    await response
}

/** Navigates to the specified path and then refreshes the discovery. */
export const gotoAndDiscover = async (page: Page, path: string) => {
    await page.goto(path)
    await discover(page)
}

/** Returns the table of contents in the help pane. */
export const toc = (page: Page) => page.getByRole('list', { name: 'table of contents' })

/**
 * Returns the chapter links of the help table of contents, but not the links
 * to the sections of the current chapter.
 */
export const tocChapters = (page: Page) => toc(page).locator(':scope > li > a')

/** Returns the link to the chapter with the specified title in the help table of contents. */
export const tocChapter = (page: Page, title: string) =>
    tocChapters(page).and(page.getByRole('link', { name: title, exact: true }))

/** Returns the chapter titles from the help table of contents, in order. */
export const tocTitles = async (page: Page) => {
    await expect(tocChapters(page).first()).toBeVisible()
    return tocChapters(page).allTextContents()
}

/** Waits for the lazily loaded help chapter to have been fully rendered. */
export const expectChapterRendered = async (page: Page) => {
    await expect(main(page).getByRole('heading').first()).toHaveText(/\S/)
    await expect(main(page).locator('.bone')).toHaveCount(0)
}

/** Expects the table of contents to mark the specified chapter as current. */
export const expectCurrentChapter = async (page: Page, title: string) => {
    await expect(tocChapters(page).and(page.locator('[aria-current="page"]'))).toHaveText(title)
}

/** Returns the rgb() CSS color of the specified "#rrggbb" color. */
export const rgb = (hex: string) => `rgb(${[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`
