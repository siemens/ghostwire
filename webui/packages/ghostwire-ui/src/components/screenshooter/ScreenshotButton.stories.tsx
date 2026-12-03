// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useRef } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { SnackbarProvider } from 'notistack'

import { Box, Card } from '@mui/material'
import { IxApplicationHeader } from '@siemens/ix-react'

import { ScreenShooter } from './ScreenShooter'
import { ScreenshotButton } from './ScreenshotButton'

// Renders an application header with the screenshot button, capturing the
// card below the header.
const HeaderWithScreenshotButton = () => {
    const target = useRef<HTMLDivElement>(null)
    return <>
        <IxApplicationHeader name="Ghostwire">
            <ScreenshotButton target={target} />
        </IxApplicationHeader>
        <Box sx={{ p: 2 }} ref={target}>
            <Card>
                <Box sx={{ p: 2 }}>FOO<b>BAR</b>!</Box>
            </Card>
        </Box>
    </>
}

const meta: Meta<typeof ScreenshotButton> = {
    title: 'Universal/ScreenshotButton',
    component: ScreenshotButton,
    argTypes: {
        target: { control: false },
    },
    decorators: [
        (Story) => <SnackbarProvider maxSnack={3}>
            <ScreenShooter>
                <Story />
            </ScreenShooter>
        </SnackbarProvider>,
    ],
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof ScreenshotButton>

/**
 * Clicking the screenshot button in the application header opens the
 * screenshot modal of the enclosing `ScreenShooter`, capturing the card below
 * the header.
 */
export const InApplicationHeader: Story = {
    render: () => <HeaderWithScreenshotButton />,
}
