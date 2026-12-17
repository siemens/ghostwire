// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import { discovery } from '../../models/gw/mock'

import { VxlanProperties } from './VxlanProperties'

const vxlan = Object.values(discovery.networkNamespaces)
    .flatMap(netns => Object.values(netns.nifs))
    .find(nif => nif.kind === 'vxlan')!

const meta: Meta<typeof VxlanProperties> = {
    title: 'Ghostwire/VxlanProperties',
    component: VxlanProperties,
    args: {
        nif: vxlan,
    },
    argTypes: {
        nif: { control: false },
    },
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof VxlanProperties>

export const Standard: Story = {}

export const ArpProxy: Story = {
    args: {
        nif: {
            ...vxlan,
            vxlanDetails: { vid: 42, arpProxy: true, remotePort: 4789, sourcePortLow: 0, sourcePortHigh: 0 },
        },
    },
}

export const AddressesAndPorts: Story = {
    args: {
        nif: {
            ...vxlan,
            vxlanDetails: {
                vid: 42, arpProxy: false,
                remote: '2001:db8::1', remotePort: 4789,
                source: '2001:db8::2', sourcePortLow: 32768, sourcePortHigh: 61000,
            },
        },
    },
}
