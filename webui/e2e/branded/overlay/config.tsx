// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

// An example app configuration overlay with non-default themes and branding,
// built using VITE_APP_CONFIG=e2e/branded/overlay/config.tsx, together with its
// own page shell using VITE_APP_INDEX_HTML=e2e/branded/overlay/index.html.

import { createSvgIcon } from '@mui/material'

import type { GhostwireAppConfig } from 'ghostwire-ui'

import communityLight from '@siemens/ix/css/theme/community-light.css?raw'
import communityDark from '@siemens/ix/css/theme/community-dark.css?raw'

import About from './About.mdx'
import { exampleBackgrounds, exampleTheme } from './exampletheme'
import favicon from './favicon.svg?url'

// Loads the example iX theme, derived from the iX community theme by renaming
// it and overriding its background tokens.
const exampleThemeStyle = document.createElement('style')
exampleThemeStyle.textContent = [communityLight, communityDark]
    .map(css => css.replaceAll('data-ix-theme=community', `data-ix-theme=${exampleTheme}`))
    .concat(Object.entries(exampleBackgrounds).map(([schema, [bg0, bg1]]) =>
        `[data-ix-theme=${exampleTheme}][data-ix-color-schema=${schema}]{`
        + `--si-sys-color-background-0:${bg0};--si-sys-color-background-1:${bg1}}`))
    .join('\n')
document.head.appendChild(exampleThemeStyle)

const ExampleIcon = createSvgIcon(
    <path data-testid="example-brand-icon" d="M12 2 2 22h20z" />,
    'ExampleIcon')

const config: GhostwireAppConfig = {
    themes: {
        light: {
            palette: {
                primary: { main: '#6a1b9a' },
                background: { default: '#f3e5f5' },
            },
        },
        dark: {
            palette: {
                primary: { main: '#ce93d8' },
                markdown: { heading: 'inherit' },
            },
        },
    },
    branding: {
        name: 'Example Netview',
        icon: ExampleIcon,
        favicon: favicon,
        about: About,
        links: [
            { label: 'Imprint', href: 'https://example.org/imprint' },
            { label: 'Open Source Software Notices', href: 'https://example.org/oss' },
        ],
        version: '9.8.7-example',
    },
    ixTheme: exampleTheme,
}

export default config
