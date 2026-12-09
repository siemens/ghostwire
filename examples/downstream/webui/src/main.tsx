// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { createGhostwireApp, SvgIcon, type SvgIconProps } from 'ghostwire-ui'

import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/600.css'
import '@fontsource/roboto/700.css'
import '@fontsource/roboto-mono/400.css'

import './theme.css'

const ExampleIcon = (props: SvgIconProps) =>
    <SvgIcon {...props}><path d="M12 2 2 22h20z" /></SvgIcon>

const App = createGhostwireApp({
    branding: {
        name: 'Example Netview',
        icon: ExampleIcon,
        links: [
            { label: 'Open Source Software Notices', href: 'https://example.org/oss' },
        ],
    },
})

createRoot(document.getElementById('root')!).render(
    <StrictMode><App /></StrictMode>
)
