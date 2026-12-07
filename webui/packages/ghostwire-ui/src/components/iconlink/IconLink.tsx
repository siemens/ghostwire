// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { Link, type To } from 'react-router-dom'

import { styled } from '@mui/material'
import { IxIcon, IxTooltip } from '@siemens/ix-react'

import useId from '../../hooks/id/id'

// The look of a Siemens iX "subtle-tertiary" icon button with a 24px icon,
// using the same iX design tokens as the iX icon buttons.
const IconAnchor = styled(Link)(() => ({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 'var(--si-sys-sizing-size-80)',
    minHeight: 'var(--si-sys-sizing-size-80)',
    borderRadius: 'var(--si-sys-sizing-border-radius-xs)',
    color: 'var(--si-sys-color-text-primary)',
    textDecoration: 'none',
    '&:hover': {
        backgroundColor: 'var(--si-sys-color-background-hover)',
    },
    '&:active': {
        backgroundColor: 'var(--si-sys-color-background-selected)',
    },
    '&:focus-visible': {
        outline: 'var(--si-sys-sizing-focus-ring-width) solid var(--si-sys-color-effects-focus)',
        outlineOffset: 'var(--si-sys-sizing-focus-ring-offset)',
    },
}))

export interface IconLinkProps {
    /** route to link to. */
    to: To
    /** iX icon, such as from `@siemens/ix-icons/icons`, or an SVG data URL. */
    icon: string
    /** accessible name of the link, also shown as its tooltip. */
    label: string
    /** CSS class name(s). */
    className?: string
}

/**
 * `IconLink` renders a link that looks like a Siemens iX icon button, with a
 * tooltip. Unlike an iX icon button, which only is a button, it stays a link,
 * so that users can open its route in a new tab, bookmark it, et cetera.
 */
export const IconLink = ({ to, icon, label, className }: IconLinkProps) => {
    const id = useId('iconlink-')
    return <>
        <IconAnchor id={id} to={to} aria-label={label} className={className}>
            <IxIcon name={icon} size="24" aria-hidden="true" />
        </IconAnchor>
        <IxTooltip for={`#${id}`}>{label}</IxTooltip>
    </>
}

export default IconLink
