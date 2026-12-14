import { gotoAndDiscover, main, menuItem, navigator } from '../fixtures'
import { discovery, expect, netnsIdOf, test } from '../mocked/discovery'

// Tests the discovery extension and the view of the e2e/branded/overlay/config.tsx
// app configuration, see overlay/zones.tsx.

const zonesKey = 'example.org/zones'

const zonesList = (page: Parameters<typeof main>[0]) => main(page).getByRole('list', { name: 'zones' })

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
            await expect(page.locator('ix-menu > ix-menu-item', { hasText: 'Zones' })).toHaveJSProperty('active', true)
            await expect(main(page).getByRole('heading', { name: 'Zones' })).toBeVisible()
            await expect(zonesList(page).getByRole('listitem'))
                .toHaveText([/ghostwire_ghostwire_1: core$/, /nostalgic_shannon: dmz$/, /packetflix_packetflix_1: dmz$/])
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

        test('deep-links to the view and the routes below it', async ({ page }) => {
            for (const path of ['/zones', '/zones/below']) {
                await gotoAndDiscover(page, path)
                await expect(page).toHaveURL(new RegExp(`${path}$`))
                await expect(page.locator('ix-menu > ix-menu-item', { hasText: 'Zones' })).toHaveJSProperty('active', true)
                await expect(zonesList(page).getByRole('listitem')).toHaveCount(3)
            }
        })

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
