// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { IxTypography } from '@siemens/ix-react'

import { NavList, NavListButton, NavListItem, NavListLink } from './NavList'

const Example = () => {
    const [expanded, setExpanded] = useState(true)
    return <NavList aria-label="example" style={{ width: '16em' }}>
        <NavListItem>
            <NavListLink to="#current" aria-current="page">
                <IxTypography format="body-paragraph">current entry</IxTypography>
            </NavListLink>
        </NavListItem>
        <NavListItem>
            <NavListLink to="#other">
                <IxTypography format="body-paragraph">other entry</IxTypography>
            </NavListLink>
        </NavListItem>
        <NavListItem>
            <NavListButton type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                <IxTypography format="body-paragraph-sbold">{expanded ? 'collapse' : 'expand'} nested entries</IxTypography>
            </NavListButton>
            {expanded &&
                <NavList aria-label="nested" style={{ paddingLeft: '1.5em' }}>
                    <NavListItem>
                        <NavListLink to="#nested">
                            <IxTypography format="body-paragraph">nested entry</IxTypography>
                        </NavListLink>
                    </NavListItem>
                </NavList>}
        </NavListItem>
    </NavList>
}

const meta: Meta<typeof NavList> = {
    title: 'Universal/NavList',
    component: NavList,
    render: () => <Example />,
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof NavList>

/**
 * Navigation lists consist of entries linking to routes, with the current
 * entry marked by `aria-current="page"`, as well as entries acting as buttons,
 * such as for expanding and collapsing nested entries.
 */
export const Standard: Story = {}
