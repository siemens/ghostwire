// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Page } from '@playwright/test'

import { expect, rgb, test } from '../fixtures'
import { exampleBackgrounds, exampleTheme } from './overlay/exampletheme'

// Smoke tests of the branded Storybook in e2e/branded/storybook, served by
// Storybook's dev server, see playwright.config.ts. As this Storybook resolves
// the library inside node_modules, like downstreams linking it via "portal:",
// this covers the library's Vite preset for these dev servers, too.

const storybookURL = 'http://127.0.0.1:4175'

/** Opens the story with the specified id on its own, in light mode. */
const gotoStory = (page: Page, id: string) =>
    page.goto(`${storybookURL}/iframe.html?id=${id}&viewMode=story&globals=backgrounds.value:light`)

/** Returns the zone column of the zone table. */
const zoneColumn = (page: Page) =>
    page.getByRole('region', { name: 'zone table' }).locator('tbody > tr > td:nth-child(2)')

test.describe('branded Storybook', () => {

    test('renders stories with the discovery and its extension data in the iX theme', async ({ page }) => {
        await gotoStory(page, 'example-zones--standard')
        await expect(zoneColumn(page)).toHaveText(['Core', 'Dmz'])
        await expect(page.locator('html')).toHaveAttribute('data-ix-theme', exampleTheme)
        await expect(page.locator('#storybook-root > div').filter({ has: page.getByRole('table') }))
            .toHaveCSS('background-color', rgb(exampleBackgrounds.light[1]))
    })

    test('overrides settings in stories', async ({ page }) => {
        await gotoStory(page, 'example-zones--upper-case-zone-names')
        await expect(zoneColumn(page)).toHaveText(['CORE', 'DMZ'])
    })

})
