// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import { IxPaneLayout, IxTypography } from '@siemens/ix-react'

import { discovery } from '../../models/gw/mock'

import { ContaineePane } from './ContaineePane'

const meta: Meta<typeof ContaineePane> = {
    title: 'Ghostwire/ContaineePane',
    component: ContaineePane,
    args: {
        allnetns: discovery.networkNamespaces,
    },
    argTypes: {
        allnetns: { control: false },
    },
    // the pane needs to be placed into an iX pane layout, next to a view.
    decorators: [
        (Story) => <IxPaneLayout style={{ height: '480px' }}>
            <Story />
            <IxTypography slot="content" format="body-paragraph" style={{ padding: 'var(--si-sys-sizing-spacing-y-60, 16px) var(--si-sys-sizing-spacing-x-60, 16px)' }}>(view)</IxTypography>
        </IxPaneLayout>,
    ],
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof ContaineePane>

/**
 * In the overall wiring and details views, the pane shows the containee filter
 * above the containee navigator. While filtering, the pane header tells the
 * number of matching containees out of all containees.
 */
export const WithFilter: Story = {
    args: {
        canFilter: true,
    },
}

/** In the detail views of single IP stacks, the pane shows no filter. */
export const WithoutFilter: Story = {}
