// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import { AddressFamily } from '../../models/gw'
import { initialNetns, portsNetns } from '../../models/gw/mock'

import { TransportPortTable } from './TransportPortTable'

const meta: Meta<typeof TransportPortTable> = {
    title: 'Ghostwire/TransportPortTable',
    component: TransportPortTable,
    args: {
        netns: portsNetns,
    },
    argTypes: {
        netns: { control: false },
    },
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof TransportPortTable>

export const Standard: Story = {}

export const IPv4Only: Story = {
    name: 'IPv4 Only',
    args: {
        families: [AddressFamily.IPv4],
    },
}

export const InitialNamespace: Story = {
    args: {
        netns: initialNetns,
    },
}

export const IndustrialEdge: Story = {
    args: {
        industrialEdge: true,
    },
}
