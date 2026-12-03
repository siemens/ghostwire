// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import { Box } from '@mui/material'
import { IxPaneLayout } from '@siemens/ix-react'

import { Help } from './Help'
import { HelpPane } from './HelpPane'
import { HelpStateProvider } from './HelpStateProvider'

const meta: Meta<typeof HelpPane> = {
    title: 'Ghostwire/HelpPane',
    component: HelpPane,
    parameters: {
        routerProps: { initialEntries: ['/help/navigator'] },
    },
    // the pane needs to be placed into an iX pane layout, next to the help
    // view sharing the same help state.
    decorators: [
        (Story) => <HelpStateProvider>
            <IxPaneLayout style={{ height: '520px' }}>
                <Story />
                <Box slot="content" sx={{ height: '100%', overflow: 'auto' }}>
                    <Help />
                </Box>
            </IxPaneLayout>
        </HelpStateProvider>,
    ],
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof HelpPane>

/**
 * The help pane lists the help chapters as well as the sections of the
 * current chapter. Searching the help lists the matching sections instead,
 * and highlights the matches in the chapter shown.
 */
export const Standard: Story = {}
