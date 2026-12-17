// (c) Siemens AG 2023
//
// SPDX-License-Identifier: MIT

import React, { type Key } from 'react'
import { TransitionGroup } from 'react-transition-group'

import styled from '@emotion/styled'

import { Collapse } from '../collapse'


// The surface paints the theme's default background, unless its context sets
// the custom property "--gw-cardtray-background", such as the transparent
// frames of living examples in the help.
const Surface = styled('div')(({ theme }) => ({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    backgroundColor: `var(--gw-cardtray-background, ${theme.palette.background.default})`,

    '& > *': {
        margin: theme.spacing(1),
    }
}))


export interface CardTrayProps {
    /** animate new children expanding? */
    animate?: boolean
}

/**
 * A `CardTray` renders its children (for instance, `Card` components) into a
 * vertical list, optionally animating these children (cards) to expand or
 * collapse as they get added or removed. To provide enough visual
 * differentiation between the background and the cards, a `CardTray` renders
 * its own background using the current theme's default background, instead
 * of white or paper. Setting the CSS custom property
 * `--gw-cardtray-background` on an ancestor overrides this background, such
 * as with `transparent`.
 *
 * @param children cards to render inside the card panel. 
 */
export const CardTray = ({ animate, ...otherprops }: React.PropsWithChildren<CardTrayProps>) => {
    if (animate) {
        const c = React.Children.map(
            otherprops?.children, 
            child => <Collapse key={(child as {key: Key}).key} in>{child}</Collapse>)
        return (
            <TransitionGroup component={Surface}>
                {c || undefined}
            </TransitionGroup>
        )
    }
    return <Surface>{otherprops?.children}</Surface>
}
