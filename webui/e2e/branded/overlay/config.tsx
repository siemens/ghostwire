// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

// An example app configuration overlay with a non-default iX theme and
// branding, built using VITE_APP_CONFIG=e2e/branded/overlay/config.tsx,
// together with its own page shell using
// VITE_APP_INDEX_HTML=e2e/branded/overlay/index.html.

import type { GhostwireAppConfig } from 'ghostwire-ui'

import communityLight from '@siemens/ix/css/theme/community-light.css?raw'
import communityDark from '@siemens/ix/css/theme/community-dark.css?raw'

import About from './About.mdx'
import { exampleAccents, exampleBackgrounds, exampleTheme } from './exampletheme'
import { ExampleIcon } from './ExampleIcon'
import favicon from './favicon.svg?url'

// Loads the example iX theme, derived from the iX community theme by renaming
// it and overriding its background and accent tokens. Like the Siemens Design
// Language tokens, these tokens define both color schemas at once using
// light-dark(), so they resolve according to the color scheme of the element
// using them.
const { light, dark } = exampleBackgrounds
const exampleThemeStyle = document.createElement('style')
exampleThemeStyle.textContent = [communityLight, communityDark]
    .map(css => css.replaceAll('data-ix-theme=community', `data-ix-theme=${exampleTheme}`))
    .concat(`[data-ix-theme=${exampleTheme}][data-ix-color-schema]{`
        + `--si-sys-color-background-0:light-dark(${light[0]},${dark[0]});`
        + `--si-sys-color-background-1:light-dark(${light[1]},${dark[1]});`
        + `--si-sys-color-background-accent:light-dark(${exampleAccents.light},${exampleAccents.dark})}`)
    .join('\n')
document.head.appendChild(exampleThemeStyle)

const config: GhostwireAppConfig = {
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
