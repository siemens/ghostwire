import { gotoAndDiscover } from '../fixtures'
import { expect, netnsCard, netnsIdOf, test } from './discovery'

// Enables capturing in the UI like the Gostwire service does for Edgeshark,
// by passing enableMonolith in the dynamic variables of the page shell.
test.beforeEach(async ({ page }) => {
    await page.route(url => url.pathname === '/w', async route => {
        const response = await route.fetch()
        await route.fulfill({
            response,
            body: (await response.text())
                .replace('window.dynvars = {}', 'window.dynvars = {"enableMonolith":true}'),
        })
    })
})

test.describe('capture', () => {

    test('links to capturing from containees and network interfaces', async ({ page }) => {
        await gotoAndDiscover(page, '/w')
        const card = netnsCard(page, netnsIdOf('mock_bar_1'))
        await expect(card.getByRole('link', { name: 'start capture from mock_bar_1' }))
            .toHaveAttribute('href', /^packetflix:ws:.*&nif=lo\/eth0$/)
        await expect(card.getByRole('link', { name: 'start capture from eth0' }))
            .toHaveAttribute('href', /^packetflix:ws:.*&nif=eth0$/)
    })

    test('selects network interfaces for capturing in the wiring view', async ({ page }) => {
        await gotoAndDiscover(page, '/w')
        const card = netnsCard(page, netnsIdOf('mock_bar_1'))
        const select = card.getByRole('button', { name: 'select network interfaces for capture' })
        // The per-interface "checkboxes" are toggle buttons, so that they can
        // show a shark fin when checked.
        const nifToggles = card.getByRole('button', { name: /^capture from / })
        await expect(nifToggles).toHaveCount(0)

        await select.click()
        await expect(select).toHaveAttribute('aria-pressed', 'true')
        // Until network interfaces get selected, capturing is disabled.
        const start = card.getByRole('link', { name: 'start capture from selected network interfaces' })
        await expect(start).toHaveAttribute('aria-disabled', 'true')
        await expect(start).not.toHaveAttribute('href')
        const eth0 = card.getByRole('button', { name: 'capture from eth0' })
        await expect(eth0).toHaveAttribute('aria-pressed', 'false')
        await eth0.click()
        await expect(eth0).toHaveAttribute('aria-pressed', 'true')
        await expect(start).toHaveAttribute('href', /^packetflix:ws:.*&nif=eth0$/)
        await expect(start).not.toHaveAttribute('aria-disabled')
        await eth0.click()
        await expect(eth0).toHaveAttribute('aria-pressed', 'false')
        await expect(start).toHaveAttribute('aria-disabled', 'true')

        await select.click()
        await expect(select).toHaveAttribute('aria-pressed', 'false')
        await expect(nifToggles).toHaveCount(0)
    })

    test('sizes network interface checkboxes like the capture links they replace', async ({ page }) => {
        await gotoAndDiscover(page, '/w')
        const card = netnsCard(page, netnsIdOf('mock_bar_1'))
        const capture = await card.getByRole('link', { name: 'start capture from eth0' }).boundingBox()
        await card.getByRole('button', { name: 'select network interfaces for capture' }).click()
        const checkbox = await card.getByRole('button', { name: 'capture from eth0' }).boundingBox()
        expect(checkbox).toMatchObject({ width: capture!.width, height: capture!.height })
    })

})
