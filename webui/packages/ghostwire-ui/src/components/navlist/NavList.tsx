// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { Link as RouterLink } from 'react-router-dom'

import styled from '@emotion/styled'
import type { Theme } from '@emotion/react'


/** List of navigation entries, without bullets and indentation. */
export const NavList = styled('ul')({
    position: 'relative',
    listStyle: 'none',
    margin: 0,
    padding: 0,
})

/** Item of a `NavList`, containing an entry or a nested `NavList`. */
export const NavListItem = styled('li')({
    display: 'block',
    position: 'relative',
    boxSizing: 'border-box',
    width: '100%',
    textAlign: 'left',
})

// The interactive entries of navigation lists get their hover, pressed, and
// selected backgrounds, as well as their focus ring, from the Siemens iX tokens,
// the same as the iX list items. The current entry (with aria-current) gets the
// selected background.
const entryStyles = (theme: Theme) => {
    return {
        display: 'flex',
        flexGrow: 1,
        justifyContent: 'flex-start',
        alignItems: 'center',
        position: 'relative',
        boxSizing: 'border-box',
        minWidth: 0,
        margin: 0,
        border: 0,
        borderRadius: 0,
        padding: theme.spacing(0.5, 2),
        outline: 0,
        color: 'inherit',
        backgroundColor: 'transparent',
        textAlign: 'left',
        textDecoration: 'none',
        verticalAlign: 'middle',
        cursor: 'pointer',
        userSelect: 'none',
        WebkitTapHighlightColor: 'transparent',
        appearance: 'none',
        transition: theme.transitions.create('background-color'),
        '&[aria-current="page"]': {
            backgroundColor: 'var(--si-sys-color-background-selected)',
        },
        '&:hover': {
            backgroundColor: 'var(--si-sys-color-background-hover)',
            '@media (hover: none)': { backgroundColor: 'transparent' },
        },
        '&[aria-current="page"]:hover': {
            '@media (hover: none)': { backgroundColor: 'var(--si-sys-color-background-selected)' },
        },
        '&:focus-visible': {
            outline: 'var(--si-sys-sizing-focus-ring-width) solid var(--si-sys-color-effects-focus)',
            outlineOffset: 'var(--si-sys-sizing-focus-ring-offset)',
        },
        '&:active': {
            backgroundColor: 'var(--si-sys-color-background-active)',
        },
        '&[aria-current="page"]:active': {
            backgroundColor: 'var(--si-sys-color-background-selected)',
        },
    } as const
}

/**
 * Entry of a `NavList` linking to a route; marks the current entry by
 * `aria-current="page"`.
 */
export const NavListLink = styled(RouterLink)(({ theme }) => entryStyles(theme))

/**
 * Entry of a `NavList` acting as a button, such as for expanding and
 * collapsing nested entries.
 */
export const NavListButton = styled('button')(({ theme }) => ({
    ...entryStyles(theme),
    width: '100%',
    font: 'inherit',
    letterSpacing: 'inherit',
    wordSpacing: 'inherit',
    textTransform: 'inherit',
}))
