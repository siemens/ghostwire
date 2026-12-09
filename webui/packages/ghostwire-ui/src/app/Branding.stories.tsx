// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import styled from '@emotion/styled'
import { Button, createSvgIcon, ThemeProvider, type Theme } from '@mui/material'
import { IxApplicationHeader } from '@siemens/ix-react'

import { BrandIcon } from '../components/brandicon'
import { BrandingProvider, useBrandName } from '../components/branding'
import { About } from '../views/about'

import { resolveBranding, type GhostwireAppConfig } from './config'
import { createGhostwireTheme } from './themes'

const ExampleIcon = createSvgIcon(<path d="M12 2 2 22h20z" />, 'ExampleIcon')

const exampleConfig: Required<Pick<GhostwireAppConfig, 'themes' | 'branding'>> = {
    themes: {
        light: { palette: { primary: { main: '#6a1b9a' }, background: { default: '#f3e5f5' } } },
        dark: { palette: { primary: { main: '#ce93d8' } } },
    },
    branding: {
        name: 'Example Netview',
        icon: ExampleIcon,
        links: [
            { label: 'Imprint', href: 'https://example.org/imprint' },
            { label: 'Open Source Software Notices', href: 'https://example.org/oss' },
        ],
        version: '9.8.7-example',
    },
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
 * Renders the application header and about view of the Ghostwire app, themed using
 * `createGhostwireTheme` with the specified app configuration's theme options
 * for the current light or dark mode.
 */
const Showcase = ({ config }: { config: GhostwireAppConfig }) => {
    const branding = resolveBranding(config)
    return (
        <BrandingProvider value={branding}>
            <ThemeProvider theme={(outer: Theme) =>
                createGhostwireTheme(outer.palette.mode, config.themes?.[outer.palette.mode])}
            >
                <Backdrop>
                    <BrandedHeader />
                    <ButtonRow>
                        <Button variant="contained">primary</Button>&nbsp;
                        <Button variant="contained" color="secondary">secondary</Button>
                    </ButtonRow>
                    <About />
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
 * Non-default MUI theme options for light and dark mode, as well as a
 * different brand name, icon, version, and legal links.
 */
export const Rebranded: Story = {
    args: {
        config: exampleConfig,
    },
}
