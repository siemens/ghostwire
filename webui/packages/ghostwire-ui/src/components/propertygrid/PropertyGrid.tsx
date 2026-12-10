// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import type { HTMLAttributes, ReactNode } from 'react'

import styled from '@emotion/styled'

import { ClearIcon } from '../../icons/ix/Clear'

const Grid = styled('div')(({ theme }) => ({
    display: 'grid',
    gridTemplateColumns: 'minmax(auto, max-content) minmax(50%, auto)', // https://stackoverflow.com/a/62163763
    columnGap: theme.spacing(2),
}))

/**
 * `PropertyGrid` lays out its `Property` children as a grid (table) of
 * property names and their values; even if some values consist of multiple
 * values themselves, the grid won't notice.
 */
export const PropertyGrid = (props: HTMLAttributes<HTMLDivElement>) => <Grid {...props} />

const Name = styled('div')(({ theme }) => ({
    gridColumn: '1 / 2',
    color: theme.palette.text.secondary,
    minHeight: '24px', // ensures consistent height when no icon in value.
    alignSelf: 'baseline',
    overflowWrap: 'break-word',
}))

const Value = styled('div')({
    gridColumn: '2 / 3',
    minHeight: '24px', // ensures consistent height when no icon in value.
    alignSelf: 'baseline',
    overflowWrap: 'break-word',

    '& > .svgicon': { verticalAlign: 'middle' },
})

export interface PropertyProps {
    /** property name. */
    name: string
    /** property value; renders a disabled "clear" icon for falsy values. */
    children?: ReactNode
}

/**
 * Renders a property name and its value as a row of a `PropertyGrid`.
 */
export const Property = ({ name, children }: PropertyProps) => <>
    <Name className="property-name">{name}</Name>
    <Value>{children || <ClearIcon fontSize="inherit" color="disabled" />}</Value>
</>
