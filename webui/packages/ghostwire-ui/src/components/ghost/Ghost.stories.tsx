// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import { IxTypography } from '@siemens/ix-react'

import type { GhostwireStoryParameters } from '../../storybook'

import { Ghost } from './Ghost'

const meta: Meta<typeof Ghost> = {
    title: 'Ghostwire/Ghost',
    component: Ghost,
    args: {
        children: <IxTypography format="body-paragraph">Nothing to see here, no refresh going on.</IxTypography>,
    },
    argTypes: {
        children: { control: false },
    },
    decorators: [
        (Story) => <div style={{ height: '30ex' }}><Story /></div>,
    ],
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof Ghost>

export const Idle: Story = {}

/** Keeps the discovery refresh going forever. */
export const Refreshing: Story = {
    parameters: {
        ghostwire: {
            refreshing: true,
        } satisfies GhostwireStoryParameters,
    },
}
