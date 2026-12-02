// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import { Provider, useAtomValue } from 'jotai'

import { Typography } from '@mui/material'

import { THEME_DARK, THEME_LIGHT, themeAtom } from '../../views/settings'

import ThemeSwitcher from './ThemeSwitcher'

const Theme = () => {
    const theme = useAtomValue(themeAtom)
    return <Typography>
        theme setting: {theme === THEME_LIGHT ? 'light' : theme === THEME_DARK ? 'dark' : 'system'}
    </Typography>
}

const meta: Meta<typeof ThemeSwitcher> = {
    title: 'Ghostwire/ThemeSwitcher',
    component: ThemeSwitcher,
    decorators: [
        (Story) => <Provider>
            <Theme />
            <Story />
        </Provider>,
    ],
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof ThemeSwitcher>

/**
 * Outside the application menu, the theme switcher renders as a stand-alone
 * menu item. Clicking it cycles through the system, light, and dark themes;
 * here, this only changes the theme setting, as Storybook switches its own
 * themes independently.
 */
export const Standard: Story = {}
