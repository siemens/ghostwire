import type { Page } from '@playwright/test'

import {
    containeeFilter, gotoAndDiscover, ixModal, main, menuItem, navigator, settingsOverlay,
} from '../fixtures'
import { discovery, expect, netnsCard, netnsIdOf, test } from '../mocked/discovery'

// Tests the discovery extension and the views of the
// e2e/branded/overlay/config.tsx app configuration, see overlay/Zones.tsx,
// overlay/ZoneTable.tsx, and overlay/ZoneSummary.tsx.

const zonesKey = 'example.org/zones'

const zonesList = (page: Page) => main(page).getByRole('list', { name: 'zones' })

const zonesMenuItem = (page: Page) => page.locator('ix-menu > ix-menu-item', { hasText: 'Zones' })

const zoneTable = (page: Page) => main(page).getByRole('region', { name: 'zone table' })

/** Returns the cells of the zone table's column with the specified (1-based) number. */
const zoneTableColumn = (page: Page, column: number) =>
    zoneTable(page).locator(`tbody > tr > td:nth-child(${column})`)

test.describe('discovery extensions and views', () => {

    test.describe('with extension data', () => {

        test.use({
            discoveryData: {
                ...discovery,
                [zonesKey]: {
                    [netnsIdOf('nostalgic_shannon')]: 'dmz',
                    [netnsIdOf('ghostwire_ghostwire_1')]: 'core',
                    [netnsIdOf('packetflix_packetflix_1')]: 'dmz',
                    '1': 'gone', // a network namespace not in the discovery.
                },
            },
        })

        test('places the views\' menu items', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            // the menu items' texts also contain their tooltips.
            await expect(page.locator('ix-menu > ix-menu-item'))
                .toHaveText([/^Wiring/, /^Zones/, /^Zone Summary/, /^Host Ports/, /^Details/, /Help$/])
        })

        test('shows the view from the menu with the parsed extension data', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            await menuItem(page, 'Zones').click()
            await expect(page).toHaveURL(/\/zones$/)
            await expect(zonesMenuItem(page)).toHaveJSProperty('active', true)
            await expect(main(page).getByRole('heading', { name: 'Zones' })).toBeVisible()
            await expect(zonesList(page).getByRole('listitem')).toHaveText([
                /ghostwire_ghostwire_1 core wiring/,
                /nostalgic_shannon dmz wiring/,
                /packetflix_packetflix_1 dmz wiring/,
            ])
        })

        test('shows the same extension data in another view', async ({ page }) => {
            await gotoAndDiscover(page, '/w')
            await menuItem(page, 'Zone Summary').click()
            await expect(page).toHaveURL(/\/zone-summary$/)
            await expect(page.locator('ix-menu > ix-menu-item', { hasText: 'Zone Summary' }))
                .toHaveJSProperty('active', true)
            await expect(main(page).getByRole('list', { name: 'zone summary' }).getByRole('listitem'))
                .toHaveText(['core: 1', 'dmz: 2'])
        })

        test('deep-links to the view and its own sub-routes', async ({ page }) => {
            await gotoAndDiscover(page, '/zones')
            await expect(zonesList(page).getByRole('listitem')).toHaveCount(3)
            // the view reads its sub-route using useParams.
            await gotoAndDiscover(page, '/zones/dmz')
            await expect(page).toHaveURL(/\/zones\/dmz$/)
            await expect(zonesMenuItem(page)).toHaveJSProperty('active', true)
            await expect(main(page).getByRole('heading', { name: 'Zone dmz' })).toBeVisible()
            await expect(zonesList(page).getByRole('listitem')).toHaveText([
                /nostalgic_shannon dmz/,
                /packetflix_packetflix_1 dmz/,
            ])
        })

        test('navigates from containee badges to the details, and links to the wiring', async ({ page }) => {
            await gotoAndDiscover(page, '/zones')
            const item = zonesList(page).getByRole('listitem').filter({ hasText: 'nostalgic_shannon' })
            await expect(item.getByRole('link', { name: 'wiring' }))
                .toHaveAttribute('href', /\/w\/nostalgic_shannon$/)
            await item.getByRole('button', { name: 'nostalgic_shannon' }).click()
            await expect(page).toHaveURL(/\/n\/nostalgic_shannon$/)
            await expect(main(page)).toContainText('nostalgic_shannon')
        })

        test('switches to the details from the building blocks navigating to containees', async ({ page }) => {
            await gotoAndDiscover(page, '/zones/dmz')
            // the veth peer of nostalgic_shannon's eth0 is in the initial
            // network namespace.
            const card = netnsCard(page, netnsIdOf('nostalgic_shannon'))
            await card.getByRole('button', { name: /^init \(1\)/ }).first().click()
            await expect(page).toHaveURL(/\/n\/init%20\(1\)$/)
        })

        test('shows network interface badges with their tooltips and relations', async ({ page }) => {
            await gotoAndDiscover(page, '/zones')
            const item = zonesList(page).getByRole('listitem').filter({ hasText: 'nostalgic_shannon' })
            await item.getByText('eth0', { exact: true }).hover()
            const tooltip = page.getByRole('tooltip').filter({ hasText: 'peer-to-peer Ethernet network interface' })
            await expect(tooltip).toContainText('⟷')
        })

        test('shows the navigator, filtering the view like the navigator', async ({ page }) => {
            await gotoAndDiscover(page, '/zones')
            await expect(navigator(page)).toContainText('nostalgic_shannon')
            await containeeFilter(page).fill('nostalgic')
            await expect(zonesList(page).getByRole('listitem')).toHaveText([/nostalgic_shannon dmz/])
            // navigator links lead to the details of their containees.
            const link = navigator(page).getByRole('link', { name: 'nostalgic_shannon' })
            await expect(link).toHaveAttribute('href', /\/n\/nostalgic_shannon$/)
            await link.click()
            await expect(page).toHaveURL(/\/n\/nostalgic_shannon$/)
        })

        test('downloads a screenshot of the view', async ({ page }) => {
            await gotoAndDiscover(page, '/zones')
            await expect(zonesList(page)).toBeVisible()
            await page.getByRole('banner').getByRole('button', { name: 'download PNG screenshot' }).click()
            const modal = ixModal(page, 'Download PNG screenshot')
            await expect(modal.getByRole('dialog')).toBeVisible()
            const downloaded = page.waitForEvent('download')
            await modal.getByRole('button', { name: 'Download' }).click()
            expect((await downloaded).suggestedFilename()).toMatch(/^examplenetview-\d{8}-\d{6}\.png$/)
        })

        test.describe('with capturing enabled', () => {

            // Enables capturing like the Gostwire service does for Edgeshark.
            test.beforeEach(async ({ page }) => {
                await page.route(url => url.pathname === '/zones', async route => {
                    const response = await route.fetch()
                    await route.fulfill({
                        response,
                        body: (await response.text())
                            .replace('window.dynvars = {}', 'window.dynvars = {"enableMonolith":true}'),
                    })
                })
            })

            test('links to capturing from the view', async ({ page }) => {
                await gotoAndDiscover(page, '/zones')
                const item = zonesList(page).getByRole('listitem').filter({ hasText: 'nostalgic_shannon' })
                await expect(item.getByRole('link', { name: /^start capture from / }))
                    .toHaveAttribute('href', /^packetflix:ws:/)
            })

        })

    })

    // Uses the building blocks of views from a consumer's point of view, see
    // overlay/ZoneTable.tsx.
    test.describe('with building blocks', () => {

        test.use({
            discoveryData: {
                ...discovery,
                [zonesKey]: {
                    [netnsIdOf('nostalgic_shannon')]: 'dmz',
                    [netnsIdOf('ghostwire_ghostwire_1')]: 'core',
                    [netnsIdOf('packetflix_packetflix_1')]: 'dmz',
                    [netnsIdOf('kindlymock-worker')]: 'core',
                },
            },
        })

        test('shows the discovery metadata', async ({ page }) => {
            await gotoAndDiscover(page, '/zones')
            await expect(main(page).getByRole('button', { name: 'discovery details' })).toBeVisible()
            await expect(main(page).getByText('Host name', { exact: true })).toBeVisible()
            await expect(main(page).getByText('mockbox', { exact: true })).toBeVisible()
        })

        test('sorts the table by the clicked column', async ({ page }) => {
            await gotoAndDiscover(page, '/zones')
            const containees = [
                /^ghostwire_ghostwire_1/, /^kindlymock-worker/, /^nostalgic_shannon/, /^packetflix_packetflix_1/,
            ]
            await expect(zoneTableColumn(page, 1)).toHaveText(containees)
            const zone = zoneTable(page).getByRole('columnheader', { name: 'Zone' })
            await zone.getByRole('button').click()
            await expect(zone).toHaveAttribute('aria-sort', 'ascending')
            await expect(zoneTableColumn(page, 2)).toHaveText(['core', 'core', 'dmz', 'dmz'])
            await expect(zoneTableColumn(page, 1)).toHaveText(containees)
            await zone.getByRole('button').click()
            await expect(zone).toHaveAttribute('aria-sort', 'descending')
            await expect(zoneTableColumn(page, 2)).toHaveText(['dmz', 'dmz', 'core', 'core'])
            await expect(zoneTableColumn(page, 1))
                .toHaveText([containees[2], containees[3], containees[0], containees[1]])
        })

        test('shows the processes of the containees', async ({ page }) => {
            await gotoAndDiscover(page, '/zones')
            await expect(zoneTable(page).getByRole('columnheader').nth(3)).toHaveText('Process')
            await expect(zoneTableColumn(page, 4).nth(2)).toContainText('apicurito-ui')
            await expect(zoneTableColumn(page, 4).nth(2)).toContainText('(67108)')
        })

        test('shows the IP address families of the display settings', async ({ page }) => {
            await gotoAndDiscover(page, '/zones')
            const addresses = zoneTableColumn(page, 3).nth(1)
            await expect(addresses).toContainText('192.168.48.2')
            await expect(addresses).not.toContainText('fc00:f853:ccd:e793::2')
            await menuItem(page, 'Settings').click()
            await settingsOverlay(page).getByRole('radio', { name: 'IPv4 and IPv6' }).click()
            await expect(addresses).toContainText('192.168.48.2')
            await expect(addresses).toContainText('fc00:f853:ccd:e793::2')
            await settingsOverlay(page).getByRole('radio', { name: 'IPv6 only' }).click()
            await expect(addresses).not.toContainText('192.168.48.2')
            await expect(addresses).toContainText('fc00:f853:ccd:e793::2')
        })

    })

    test('shows that nothing has been discovered yet', async ({ page }) => {
        await page.goto('/zones')
        await expect(main(page)).toContainText('nothing discovered yet')
        await expect(containeeFilter(page)).toBeVisible()
    })

    test('shows the view without extension data', async ({ page }) => {
        await gotoAndDiscover(page, '/zones')
        await expect(main(page)).toContainText('No zone information.')
    })

    test.describe('with malformed extension data', () => {

        const parseError = /cannot parse discovery extension "example\.org\/zones"/

        test.use({
            discoveryData: { ...discovery, [zonesKey]: ['not', 'zones'] },
            allowedConsoleErrors: [parseError],
        })

        test('logs the failing extension, but still shows the discovery', async ({ page }) => {
            const errors: string[] = []
            page.on('console', msg => {
                if (msg.type() === 'error') {
                    errors.push(msg.text())
                }
            })
            await gotoAndDiscover(page, '/zones')
            await expect(main(page)).toContainText('No zone information.')
            expect(errors).toContainEqual(expect.stringMatching(parseError))
            await menuItem(page, 'Wiring').click()
            await expect(navigator(page)).toContainText('nostalgic_shannon')
        })

    })

})
