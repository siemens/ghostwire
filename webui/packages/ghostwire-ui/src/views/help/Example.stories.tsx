// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import { NetnsPlainCard } from '../../components/netnsplaincard'
import type { NetworkNamespace } from '../../models/gw'

import { WiringExample } from './examples'
import { containerBox, eth0, initNetns, morbidNetns } from './mockdata'
import { Example } from './shortcodes'

// A container with a hardware network interface passed into it, such as the
// isolated fieldbus network interface of a virtual PLC.
const isolatedNicNetns: NetworkNamespace = {
    ...morbidNetns,
    netnsid: 815,
    isInitial: false,
    containers: [],
    nifs: {},
}
isolatedNicNetns.containers.push({ ...containerBox, name: 'Virtual_PLC_1', netns: isolatedNicNetns })
isolatedNicNetns.nifs[1] = { ...eth0, name: 'profinet0', index: 1, netns: isolatedNicNetns }

// A paragraph around the example, showing the frame being flush with it.
const paragraph = <p style={{ margin: '8px 0' }}>
    Surrounding paragraph text, so that the left and right edges of the example
    can be compared with the edges of paragraphs.
</p>

const meta: Meta<typeof Example> = {
    title: 'Ghostwire/Example',
    component: Example,
    decorators: [(Story) => <div style={{ maxWidth: '40em' }}>{paragraph}<Story />{paragraph}</div>],
    argTypes: {
        children: { control: false },
    },
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof Example>

/**
 * By default, examples show on an elevated card, indented from the
 * surrounding paragraphs; this suits static illustrations.
 */
export const Card: Story = {
    args: {
        p: 2,
        children: <NetnsPlainCard netns={morbidNetns} />,
    },
}

/**
 * A label implies the "frame" variant: an outlined frame flush with the
 * surrounding paragraphs, with the label as its caption. Interactive examples
 * bringing their own cards, such as `WiringExample`, then show on the help's
 * own background, as card trays inside frames are transparent.
 */
export const Frame: Story = {
    args: {
        label: 'Living example – hover and click to explore',
        p: 2,
        children: <WiringExample netns={[initNetns, morbidNetns]} />,
    },
}

/**
 * The same `WiringExample` on a card instead shows the card tray's background
 * as a "hole" in the card, while the wires run on the card.
 */
export const WiringOnCard: Story = {
    args: {
        p: 2,
        children: <WiringExample netns={[initNetns, morbidNetns]} />,
    },
}

/**
 * Several wiring examples on the same page wire their own network interfaces,
 * even when sharing network namespaces, as each example gets its own DOM
 * element identifier context. Here, the second example additionally shows a
 * container with a hardware network interface passed into it.
 */
export const SeveralWiringExamples: Story = {
    render: () => <>
        <Example label="Living example – hover and click to explore" p={2}>
            <WiringExample netns={[initNetns, morbidNetns]} />
        </Example>
        {paragraph}
        <Example label="Living example – the same, with an isolated network interface" p={2}>
            <WiringExample netns={[initNetns, morbidNetns, isolatedNicNetns]} />
        </Example>
    </>,
}
