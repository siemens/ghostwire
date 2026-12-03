// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import { IxApplicationHeader } from '@siemens/ix-react'

import { NetnsCountBadge } from './NetnsCountBadge'

const meta: Meta<typeof NetnsCountBadge> = {
    title: 'Ghostwire/NetnsCountBadge',
    component: NetnsCountBadge,
    decorators: [
        (Story) => <IxApplicationHeader name="Ghostwire">
            <Story />
        </IxApplicationHeader>,
    ],
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof NetnsCountBadge>

export const AllShown: Story = {
    args: {
        shown: 19,
        total: 19,
    },
}

/**
 * When some network namespaces are hidden, such as the "lo"-only network
 * namespaces of stand-alone processes, the badge appends a "+" and its tooltip
 * tells how many network namespaces are shown out of all.
 */
export const SomeHidden: Story = {
    args: {
        shown: 19,
        total: 21,
    },
}
