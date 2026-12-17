// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { createGhostwireApp, SvgIcon, type SvgIconProps } from 'ghostwire-ui'
import { defaultHelpChapters, type HelpChapter, lazyHelpChapter } from 'ghostwire-ui/help'
import { iconBarchart } from '@siemens/ix-icons/icons'

import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/600.css'
import '@fontsource/roboto/700.css'
import '@fontsource/roboto-mono/400.css'

import './theme.css'

import { helloExtension } from './helloextension'
import { Processes } from './Processes'

const ExampleIcon = (props: SvgIconProps) =>
    <SvgIcon {...props}><path d="M12 2 2 22h20z" /></SvgIcon>

// The own first chapter, titled with the brand name, replaces the upstream
// introduction, followed by the other upstream chapters.
const helpChapters: HelpChapter[] = [
    {
        title: brand => brand,
        slug: 'netview',
        chapter: lazyHelpChapter(() => import('./help/Netview.mdx')),
        source: () => import('./help/Netview.mdx?raw'),
    },
    ...defaultHelpChapters.filter(({ slug }) => slug !== 'gw'),
]

const App = createGhostwireApp({
    branding: {
        name: 'Example Netview',
        icon: ExampleIcon,
        links: [
            { label: 'Open Source Software Notices', href: 'https://example.org/oss' },
        ],
    },
    help: { chapters: helpChapters },
    // parses the example service's additional discovery data, and shows it in
    // an additional view.
    discovery: { extensions: [helloExtension] },
    views: [
        {
            key: 'hello', label: 'Processes', tooltip: 'Processes per Network Namespace',
            icon: iconBarchart, component: Processes, navigator: true, snapshot: true,
        },
    ],
})

createRoot(document.getElementById('root')!).render(
    <StrictMode><App /></StrictMode>
)
