// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { IxButton, IxTypography } from '@siemens/ix-react'

import { Collapse, type CollapseProps } from './Collapse'

const Toggle = (props: CollapseProps) => {
    const [expanded, setExpanded] = useState(true)
    return <>
        <IxButton variant="secondary" onClick={() => setExpanded(!expanded)}>
            {expanded ? 'collapse' : 'expand'}
        </IxButton>
        <Collapse {...props} in={expanded}>
            <IxTypography format="body-paragraph" style={{ paddingBlock: 'var(--si-sys-sizing-spacing-y-40, 8px)' }}>
                lorem ipsum dolor sit amet, consetetur sadipsicing eliter, sed
                superbus esse semper latinum labere.
            </IxTypography>
        </Collapse>
        <IxTypography format="body-paragraph">(below)</IxTypography>
    </>
}

const meta: Meta<typeof Collapse> = {
    title: 'Universal/Collapse',
    component: Collapse,
    render: (args) => <Toggle {...args} />,
    argTypes: {
        in: { control: false },
        children: { control: false },
    },
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof Collapse>

/** By default, expanding and collapsing takes 300ms. */
export const Standard: Story = {}

/** With an "auto" timeout, the duration depends on the height of the children. */
export const AutoTimeout: Story = {
    args: {
        timeout: 'auto',
    },
}

/** The children can also be removed when collapsed. */
export const UnmountOnExit: Story = {
    args: {
        unmountOnExit: true,
    },
}
