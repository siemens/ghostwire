import type { Page } from '@playwright/test'

import {
    discover, expectChapterRendered, gotoAndDiscover, main, menuItem, overlayTabContent, settingsOverlay,
} from '../fixtures'
import { discovery, expect, netnsIdOf, test } from '../mocked/discovery'

// Tests the downstream settings of the e2e/branded/overlay/config.tsx app
// configuration, see overlay/settings.ts and overlay/ZoneSettings.tsx, with
// an additional settings tab, a further field of an upstream tab, and a help
// chapter showing a setting in a living example.

const nameCaseKey = 'example.zones.namecase'
const processesKey = 'example.zones.processes'

const tab = (page: Page, name: string) => settingsOverlay(page).getByRole('tab', { name, exact: true })

const zoneTable = (page: Page) => main(page).getByRole('region', { name: 'zone table' })

const zoneNames = (page: Page) => zoneTable(page).locator('tbody > tr > td:nth-child(2)')

const stored = (page: Page, key: string) => page.evaluate(key => localStorage.getItem(key), key)

test.describe('downstream settings', () => {

    test.use({
        discoveryData: {
            ...discovery,
            'example.org/zones': {
                [netnsIdOf('nostalgic_shannon')]: 'dmz',
                [netnsIdOf('ghostwire_ghostwire_1')]: 'core',
            },
        },
    })

    test('places the additional tab, deep-linking to it', async ({ page }) => {
        await page.goto('/settings/zones')
        await expect(page).toHaveURL(/\/settings\/zones$/)
        const tabs = settingsOverlay(page).getByRole('tab')
        const names = ['Network Layer', 'Data Link Layer', 'Containees', 'Zones', 'Detail Sections', 'Industrial Edge']
        await expect(tabs).toHaveCount(names.length)
        for (const [index, name] of names.entries()) {
            await expect(tabs.nth(index)).toHaveAccessibleName(name)
        }
        await expect(settingsOverlay(page).getByRole('tab', { name: 'Zones', selected: true })).toBeVisible()
        await expect(settingsOverlay(page).getByRole('radio', { name: 'upper case' })).toBeVisible()

        await tab(page, 'Data Link Layer').click()
        await expect(page).toHaveURL(/\/settings\/datalink$/)
        await tab(page, 'Zones').click()
        await expect(page).toHaveURL(/\/settings\/zones$/)
    })

    test('adds the further field after the upstream field of the extended tab', async ({ page }) => {
        await page.goto('/settings/industrialedge')
        const toggles = settingsOverlay(page).getByRole('switch')
        await expect(toggles).toHaveCount(2)
        await expect(toggles.nth(0)).toHaveAccessibleName('IE app icons and titles')
        await expect(toggles.nth(1)).toHaveAccessibleName('Zone processes')
    })

    test('scrolls a tab taller than the overlay', async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 320 })
        await page.goto('/settings/expansion')
        const settings = settingsOverlay(page)
        const content = overlayTabContent(settings)
        await expect(content).toHaveAccessibleName('Detail Sections')
        const last = settings.getByRole('combobox', { name: 'Network interfaces' })
        await expect(last).toBeVisible()
        await expect.poll(() => content.evaluate(el => el.scrollHeight - el.clientHeight)).toBeGreaterThan(0)
        await expect(content).toBeInViewport({ ratio: 1 })
        await last.scrollIntoViewIfNeeded()
        await expect(last).toBeInViewport()

        await page.getByRole('button', { name: 'Close Settings' }).click()
        await expect(settings).toBeHidden()
    })

    test('changes the view, persistently', async ({ page }) => {
        await gotoAndDiscover(page, '/zones')
        await expect(zoneNames(page)).toHaveText(['core', 'dmz'])
        await expect(zoneTable(page).getByRole('columnheader', { name: 'Process' })).toBeVisible()

        await menuItem(page, 'Settings').click()
        await tab(page, 'Zones').click()
        await settingsOverlay(page).getByRole('radio', { name: 'upper case' }).click()
        await expect(zoneNames(page)).toHaveText(['CORE', 'DMZ'])
        await tab(page, 'Industrial Edge').click()
        const toggle = settingsOverlay(page).getByRole('switch', { name: 'Zone processes' })
        await toggle.click()
        await expect(toggle).not.toBeChecked()
        await expect(zoneTable(page).getByRole('columnheader', { name: 'Process' })).toHaveCount(0)
        expect(await stored(page, nameCaseKey)).toBe('"upper"')
        expect(await stored(page, processesKey)).toBe('false')

        await gotoAndDiscover(page, '/zones')
        await expect(zoneNames(page)).toHaveText(['CORE', 'DMZ'])
        await expect(zoneTable(page).getByRole('columnheader')).toHaveText(['Containee', 'Zone', 'Addresses'])
    })

    test('shows the help value in the help, without persisting changes made there', async ({ page }) => {
        await page.goto('/help/start')
        await page.evaluate(key => localStorage.setItem(key, '"upper"'), nameCaseKey)
        await page.reload()
        await expectChapterRendered(page)
        const example = main(page).getByRole('group', { name: 'Living example – choose how to show zone names' })
        await expect(example.locator('q')).toHaveText('Dmz')
        await example.getByRole('radio', { name: 'as is' }).click()
        await expect(example.locator('q')).toHaveText('dmz')
        expect(await stored(page, nameCaseKey)).toBe('"upper"')

        // outside the help, the stored value still applies.
        await menuItem(page, 'Zones').click()
        await discover(page)
        await expect(zoneNames(page)).toHaveText(['CORE', 'DMZ'])
    })

})
