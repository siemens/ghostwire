// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { HTMLAttributes, MouseEvent, ReactNode, TableHTMLAttributes } from 'react'
import clsx from 'clsx'

import { styled } from '@mui/material'

import ArrowDownIcon from '../../icons/ix/ArrowDown'


const Scroller = styled('div')({
    width: '100%',
    overflowX: 'auto',
    // hack: avoid unnecessary scrollbars in screenshots.
    minHeight: 'calc(100% + 2px)',
    minWidth: 'calc(100% + 2px)',
})

/**
 * `TableScroller` scrolls a table horizontally when it is wider than the
 * available space.
 */
export const TableScroller = (props: HTMLAttributes<HTMLDivElement>) => <Scroller {...props} />

// Compacts the Siemens iX table styles: less padding above and below the
// cells, and none to the right, using the iX spacing tokens, as well as rows
// with their contents vertically centered. As the iX styles live in the "ix"
// cascade layer, these unlayered styles take precedence.
const IxTable = styled('table')({
    marginBottom: 0,
    '& > thead > tr, & > tbody > tr': {
        verticalAlign: 'middle',
    },
    '& > :not(caption) > * > *': {
        padding: 'var(--si-sys-sizing-spacing-y-30) 0 var(--si-sys-sizing-spacing-y-30) var(--si-sys-sizing-spacing-x-40)',
        // the iX table styles rely on the iX reset stylesheet, which we don't
        // use, for drawing the lines between rows.
        borderBottomStyle: 'solid',
    },
    '& > thead > tr > th': {
        font: 'var(--si-sys-typography-body-paragraph-sbold)',
    },
})

/**
 * `CompactTable` renders a Siemens iX HTML table, with less space around the
 * cells than iX tables usually have.
 */
export const CompactTable = ({ className, ...props }: TableHTMLAttributes<HTMLTableElement>) =>
    <IxTable className={clsx('ix-table', className)} {...props} />


const SortButton = styled('button')(({ theme }) => ({
    display: 'inline-flex',
    justifyContent: 'flex-start',
    flexDirection: 'inherit',
    alignItems: 'center',
    position: 'relative',
    boxSizing: 'border-box',
    margin: 0,
    padding: 0,
    border: 0,
    borderRadius: 0,
    outline: 0,
    color: 'inherit',
    backgroundColor: 'transparent',
    font: 'inherit',
    letterSpacing: 'inherit',
    textAlign: 'inherit',
    textDecoration: 'none',
    verticalAlign: 'middle',
    cursor: 'pointer',
    userSelect: 'none',
    WebkitTapHighlightColor: 'transparent',
    appearance: 'none',
    '&:focus': {
        color: theme.palette.text.secondary,
    },
    '&:focus-visible': {
        outline: 'var(--si-sys-sizing-focus-ring-width) solid var(--si-sys-color-effects-focus)',
        outlineOffset: 'var(--si-sys-sizing-focus-ring-offset)',
    },
    '&:hover': {
        color: theme.palette.text.secondary,
        '& > .arrow': { opacity: 0.5 },
    },
    '&.active': {
        color: theme.palette.text.primary,
        '& > .arrow': { opacity: 1, color: theme.palette.text.secondary },
    },
    '& > .arrow': {
        fontSize: 18,
        marginLeft: 4,
        marginRight: 4,
        opacity: 0,
        transform: 'rotate(0deg)',
        transition: theme.transitions.create(['opacity', 'transform'], {
            duration: theme.transitions.duration.shorter,
        }),
        userSelect: 'none',
    },
    '&.asc > .arrow': {
        transform: 'rotate(180deg)',
    },
}))

export interface SortLabelProps {
    /** is the table currently sorted by the column of this label? */
    active: boolean
    /** sort direction shown by the arrow, ascending or descending. */
    direction: 'asc' | 'desc'
    /** called when users click on the label in order to sort by its column. */
    onClick: (event: MouseEvent<HTMLButtonElement>) => void
    /** the column label. */
    children: ReactNode
}

/**
 * `SortLabel` renders a column header label for sorting a table by this
 * column, with an arrow showing the sort direction when the table is sorted by
 * this column, and otherwise only when hovering.
 */
export const SortLabel = ({ active, direction, onClick, children }: SortLabelProps) =>
    <SortButton type="button" className={clsx(active && 'active', direction)} onClick={onClick}>
        {children}
        <ArrowDownIcon className="arrow" />
    </SortButton>
