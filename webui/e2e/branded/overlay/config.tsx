// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

// An example app configuration overlay with a non-default iX theme, branding,
// About tabs, and help chapters, as well as a discovery extension with its own
// views and settings, built using
// VITE_APP_CONFIG=e2e/branded/overlay/config.tsx, together with its own page
// shell using VITE_APP_INDEX_HTML=e2e/branded/overlay/index.html.

import { defaultAboutTabs, type BrandingLink, type GhostwireAppConfig } from 'ghostwire-ui'
import { defaultHelpChapters, type HelpChapter, lazyHelpChapter } from 'ghostwire-ui/help'
import { NetnsIconUrl } from 'ghostwire-ui/icons'

import communityLight from '@siemens/ix/css/theme/community-light.css?raw'
import communityDark from '@siemens/ix/css/theme/community-dark.css?raw'

import About from './About.mdx'
import License from './License.mdx'
import { exampleAccents, exampleBackgrounds, exampleTheme } from './exampletheme'
import { ExampleIcon } from './ExampleIcon'
import favicon from './favicon.svg?url'
import { Zones } from './Zones'
import { ZoneIndustrialEdgeSettings, ZoneSettings } from './ZoneSettings'
import { zonesExtension } from './zonesextension'
import { ZoneSummary } from './ZoneSummary'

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

const links: BrandingLink[] = [
    { label: 'Imprint', href: 'https://example.org/imprint' },
    { label: 'Open Source Software Notices', href: 'https://example.org/oss' },
]

// The own help chapter comes first and thus is the help's landing page,
// followed by the upstream chapters.
const helpChapters: HelpChapter[] = [
    {
        title: 'Getting Started',
        slug: 'start',
        chapter: lazyHelpChapter(() => import('./help/GettingStarted.mdx')),
        source: () => import('./help/GettingStarted.mdx?raw'),
    },
    ...defaultHelpChapters,
]

const config: GhostwireAppConfig = {
    branding: {
        name: 'Example Netview',
        icon: ExampleIcon,
        favicon: favicon,
        // relabels the tabs derived from the about content and links, adds a
        // license tab in between, and reuses the upstream about tab at the end.
        aboutTabs: [
            { key: 'about', label: 'Overview', content: About },
            { key: 'license', label: 'License', content: License },
            { key: 'legal', label: 'Imprint & Notices', links },
            ...defaultAboutTabs.map(tab => ({ ...tab, key: `upstream-${tab.key}`, label: `Ghostwire ${tab.label}` })),
        ],
        version: '9.8.7-example',
    },
    help: { chapters: helpChapters },
    ixTheme: exampleTheme,
    discovery: { extensions: [zonesExtension] },
    // the zone summary comes first here, but gets placed after the zones view
    // it's placed relative to, which in turn gets placed after the wiring view.
    views: [
        {
            key: 'zone-summary', label: 'Zone Summary', icon: NetnsIconUrl, component: ZoneSummary,
            placement: { after: 'zones' },
        },
        {
            key: 'zones', label: 'Zones', tooltip: 'Network Namespace Zones', icon: NetnsIconUrl, component: Zones,
            placement: { after: 'w' }, navigator: true, snapshot: true,
        },
    ],
    // an additional settings tab placed after the upstream "Containees" tab,
    // and a further field of the upstream "Industrial Edge" tab.
    settings: [
        {
            key: 'zones', title: 'Example Zones', tab: 'Zones', component: ZoneSettings,
            placement: { after: 'containees' },
        },
        { extends: 'industrialedge', component: ZoneIndustrialEdgeSettings },
    ],
}

export default config
