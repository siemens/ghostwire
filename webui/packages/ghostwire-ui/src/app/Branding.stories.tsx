// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useMemo } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { ThemeProvider, useTheme } from '@emotion/react'
import styled from '@emotion/styled'
import { IxApplicationHeader, IxButton } from '@siemens/ix-react'

import communityLight from '@siemens/ix/css/theme/community-light.css?raw'
import communityDark from '@siemens/ix/css/theme/community-dark.css?raw'

import { BrandIcon } from '../components/brandicon'
import { BrandingProvider, useBrandName } from '../components/branding'
import { SvgIcon, type SvgIconProps } from '../components/svgicon'
import { IX_DEFAULT_THEME } from '../styles/themes'
import { About, resolveAboutTabs } from '../views/about'

import { resolveBranding, type GhostwireAppConfig } from './config'
import { createGhostwireTheme } from './themes'

// An example iX theme, as a downstream brand theme: it is the iX community
// theme under a different name, with different accent and background tokens,
// in the same way as the branded e2e test overlay.
const exampleTheme = 'example'
const exampleThemeStyle = document.createElement('style')
exampleThemeStyle.textContent = [communityLight, communityDark]
    .map(css => css.replaceAll('data-ix-theme=community', `data-ix-theme=${exampleTheme}`))
    .concat(`[data-ix-theme=${exampleTheme}][data-ix-color-schema]{`
        + '--si-sys-color-background-0:light-dark(#faf7fc,#120a1e);'
        + '--si-sys-color-background-1:light-dark(#ede4f3,#2a1a3a);'
        + '--si-sys-color-background-accent:light-dark(#6a1b9a,#ce93d8)}')
    .join('\n')
document.head.appendChild(exampleThemeStyle)

const ExampleIcon = (props: SvgIconProps) =>
    <SvgIcon {...props}><path d="M12 2 2 22h20z" /></SvgIcon>

const exampleConfig: GhostwireAppConfig = {
    branding: {
        name: 'Example Netview',
        icon: ExampleIcon,
        links: [
            { label: 'Imprint', href: 'https://example.org/imprint' },
            { label: 'Open Source Software Notices', href: 'https://example.org/oss' },
        ],
        version: '9.8.7-example',
    },
    ixTheme: exampleTheme,
}

const Backdrop = styled('div')(({ theme }) => ({
    backgroundColor: theme.palette.background.default,
}))

const ButtonRow = styled('div')(({ theme }) => ({
    margin: theme.spacing(2),
}))

// Renders the iX application header with the brand name and icon.
const BrandedHeader = () => (
    <IxApplicationHeader name={useBrandName()}>
        <BrandIcon slot="logo" fontSize="large" />
    </IxApplicationHeader>
)

/**
 * Renders the application header and the about tabs of the Ghostwire app in
 * the configured iX theme, for the current light or dark mode, and with the
 * configured branding. The iX theme applies only to the rendered elements,
 * while the Ghostwire theme gets created using `createGhostwireTheme`.
 */
const Showcase = ({ config }: { config: GhostwireAppConfig }) => {
    const branding = resolveBranding(config)
    const { mode } = useTheme().palette
    const ixTheme = config.ixTheme ?? IX_DEFAULT_THEME
    const theme = useMemo(() => createGhostwireTheme(mode, ixTheme), [mode, ixTheme])
    return (
        <BrandingProvider value={branding}>
            <ThemeProvider theme={theme}>
                <Backdrop data-ix-theme={ixTheme} data-ix-color-schema={mode}>
                    <BrandedHeader />
                    <ButtonRow>
                        <IxButton variant="primary">primary</IxButton>&nbsp;
                        <IxButton variant="secondary">secondary</IxButton>
                    </ButtonRow>
                    {resolveAboutTabs(branding).map(tab => <About key={tab.key} tab={tab} />)}
                </Backdrop>
            </ThemeProvider>
        </BrandingProvider>
    )
}

const meta: Meta<typeof Showcase> = {
    title: 'Ghostwire/App Theming and Branding',
    component: Showcase,
    argTypes: {
        config: { control: false },
    },
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof Showcase>

export const Default: Story = {
    args: {
        config: {},
    },
}

/**
 * A different iX theme, derived from the iX community theme with different
 * accent and background colors, as well as a different brand name, icon,
 * version, and legal links.
 */
export const Rebranded: Story = {
    args: {
        config: exampleConfig,
    },
}
