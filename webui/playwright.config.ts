import { defineConfig, devices } from '@playwright/test'

// End-to-end tests of the production build against a mocked discovery API; see
// playwright.live.config.ts for the tests against a real Ghostwire service.
// Additionally, tests a production build with non-default themes and branding,
// and the Storybook of the branded components.

const port = 4173
const brandedPort = 4174
const brandedStorybookPort = 4175
// relative to the app package directory.
const brandedOutDir = '../../build-branded'

export default defineConfig({
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
    use: {
        baseURL: `http://127.0.0.1:${port}`,
        trace: 'retain-on-failure',
    },
    projects: [
        {
            name: 'chromium',
            testDir: './e2e/mocked',
            use: { ...devices['Desktop Chrome'] },
        },
        {
            name: 'branded',
            testDir: './e2e/branded',
            use: { ...devices['Desktop Chrome'], baseURL: `http://127.0.0.1:${brandedPort}` },
        },
    ],
    webServer: [
        {
            command: `yarn build && yarn preview --host 127.0.0.1 --port ${port} --strictPort`,
            url: `http://127.0.0.1:${port}`,
            reuseExistingServer: false,
            timeout: 180_000,
        },
        {
            // Vite refuses to build or preview the same project as another
            // running Vite process, unless bypassing its process lock, as
            // needed here alongside the default build and preview.
            command: `yarn workspace ghostwire-app vite build --bypass-lock --outDir ${brandedOutDir} && yarn workspace ghostwire-app vite preview --bypass-lock --outDir ${brandedOutDir} --host 127.0.0.1 --port ${brandedPort} --strictPort`,
            env: {
                VITE_APP_CONFIG: 'e2e/branded/overlay/config.tsx',
                VITE_APP_INDEX_HTML: 'e2e/branded/overlay/index.html',
            },
            url: `http://127.0.0.1:${brandedPort}`,
            reuseExistingServer: false,
            timeout: 180_000,
        },
        {
            // the dev server of the branded Storybook, for e2e/branded/storybook.spec.ts.
            command: `yarn workspace ghostwire-ui exec storybook dev -c ../../e2e/branded/storybook/.storybook --ci --host 127.0.0.1 --port ${brandedStorybookPort} --exact-port`,
            url: `http://127.0.0.1:${brandedStorybookPort}/iframe.html`,
            reuseExistingServer: false,
            timeout: 180_000,
        },
    ],
})
