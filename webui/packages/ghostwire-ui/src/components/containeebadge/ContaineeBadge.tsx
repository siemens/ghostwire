// (c) Siemens AG 2023
//
// SPDX-License-Identifier: MIT

import React from 'react'
import clsx from 'clsx'

import type { CSSObject, Theme } from '@emotion/react'
import styled from '@emotion/styled'

import { containeeDescription, containeeState, ContainerState, containerStateString, type Containee, containeeFullName, isPrivilegedContainer, isElevatedContainer, isContainer, GHOSTWIRE_LABEL_ROOT, type Busybox, isProcessGroup, processContaineeName, processGroupDescription } from '../../models/gw'
import { ContaineeTypeIcon } from '../../utils/containeetypeicon'
import { TargetCapture } from '../targetcapture'
import { Tooltip } from '../tooltip'
import { PrivilegedIcon } from '../../icons/containeestates/Privileged'
import { IEAppDebuggableStateIcon } from '../../icons/containeestates/IEAppDebuggableState'
import { ElevatedIcon } from '../../icons/containeestates/Elevated'


// Obviously, there is quite some styling going on here in order to render
// badges for box entities, such containers, stand-alone processes, et cetera.
const Badge = styled('div')(() => ({
    display: 'inline-block',
}))

const CaptureButton = styled(TargetCapture)(({ theme }) => ({
    marginLeft: theme.spacing(0.5),
}))

// Styling common to passive containee badges and to badges acting as buttons.
const containeeBadgeStyles = (theme: Theme): CSSObject => ({
    // General+basis badge styling...
    display: 'inline-block',

    paddingLeft: 'calc(0.5em + 8px)', // increase padding to accommodate left thick border.
    paddingRight: '0.5em',
    paddingTop: '0.1ex',
    paddingBottom: '0.1ex',
    borderColor: theme.palette.outline,
    borderWidth: '1px',
    borderLeftWidth: '0',
    borderStyle: 'solid',

    // ...ensure that we DON'T inherit any hanging indentations! :(
    textIndent: '0',

    lineHeight: '1.75',

    // Ensures that the ::before pseudo element will show up.
    position: 'relative',

    // To get a left border without a slope where it changes into the
    // top/bottom borders, we need to place the badge's prominent left
    // border block separately before the badge itself; see also:
    // https://stackoverflow.com/a/11052405
    '&::before': {
        // Otherwise, pseudo-elment won't show up.
        display: 'inline-block',
        content: '""',

        // Set a solid, thick left border.
        borderLeftStyle: 'solid',
        borderLeftWidth: '8px',
        borderLeftColor: theme.palette.containee.bindmount,

        // place the pseudo-element's border where the normal border
        // should be; diverging from the SO answer linked to above, we
        // don't want the left border protrude from the badge, so we have
        // to fix the right border here instead and then ensure that
        // there's enough *left* padding inside the badge.
        position: 'absolute',
        top: '-1px',
        bottom: '-1px',
        left: '0px',
        right: '8px',
    },

    // Status colors for the left border indicator, depending on the
    // status of a container or process.
    [`&.${containerStateString(ContainerState.Running)}::before`]: {
        borderLeftColor: theme.palette.containee.running,
    },
    [`&.${containerStateString(ContainerState.Restarted)}::before`]: {
        borderLeftColor: theme.palette.containee.running,
    },
    [`&.${containerStateString(ContainerState.Paused)}::before`]: {
        borderLeftColor: theme.palette.containee.paused,
    },
    [`&.${containerStateString(ContainerState.Exited)}::before`]: {
        borderLeftColor: theme.palette.containee.exited,
    },

    // privileged warning
    '&.privileged': {
        backgroundColor: theme.palette.containee.privileged.main,
        color: `${theme.palette.containee.privileged.contrastText} !important`,
    },
    '& svg.MuiSvgIcon-root:first-of-type': {
        paddingRight: '0.2em',
    },
    '& .MuiSvgIcon-root + .MuiSvgIcon-root': {
        paddingLeft: 0,
        paddingRight: '0.2em',
    },
    '& .endicon > svg.MuiSvgIcon-root': {
        paddingLeft: '0.2em',
        paddingRight: 0,
    },
    '&.elevated .MuiSvgIcon-root.kinginthebox': {
        color: theme.palette.containee.elevated.main,
    },

    // Align the icons with the line box instead of the text's x-height, so
    // that they are vertically centered on the badge text.
    '& .MuiSvgIcon-root': {
        verticalAlign: 'top',
    },
})

const CeeBadge = styled('div')(({ theme }) => containeeBadgeStyles(theme))

// Containee badges acting as buttons are plain buttons instead of Siemens iX
// buttons, keeping the badge look, so that they align with passive badges, yet
// use the iX design tokens for their corner radius, text color, hover and
// pressed backgrounds, as well as the keyboard focus ring, like iX buttons do.
// Unless explicitly angled, badge buttons get rounded corners.
const CeeButton = styled('button')(({ theme }) => ({
    // Unlike other elements, buttons don't inherit the font and the letter and
    // word spacing.
    font: 'inherit',
    letterSpacing: 'inherit',
    wordSpacing: 'inherit',
    ...containeeBadgeStyles(theme),
    margin: 0,
    verticalAlign: 'middle',
    color: 'var(--si-sys-color-text-secondary)',
    backgroundColor: 'transparent',
    borderRadius: 0,
    whiteSpace: 'nowrap',
    cursor: 'pointer',
    userSelect: 'none',
    '&.rounded': {
        borderRadius: 'var(--si-sys-sizing-border-radius-sm)',
    },
    '&.rounded::before': {
        borderTopLeftRadius: 'var(--si-sys-sizing-border-radius-sm)',
        borderBottomLeftRadius: 'var(--si-sys-sizing-border-radius-sm)',
    },
    // Privileged containers keep their warning background.
    '&:not(.privileged):hover': {
        backgroundColor: 'var(--si-sys-color-background-hover)',
    },
    '&:not(.privileged):active': {
        backgroundColor: 'var(--si-sys-color-background-active)',
    },
    '&:focus-visible': {
        outline: 'var(--si-sys-sizing-focus-ring-width) solid var(--si-sys-color-effects-focus)',
        outlineOffset: 'var(--si-sys-sizing-focus-ring-offset)',
    },
}))

export interface ContaineeBadgeProps {
    /** 
     * containee object (bind mount, stand-alone process, container, pod, ...)
     * to render information about.
     */
    containee: Containee
    /**
     * optional group of same-named stand-alone processes, including
     * `containee` as its first member, such as returned by `groupContainees`.
     * Instead of a single process, the badge then shows the process name
     * together with the number of processes, and its tooltip lists the
     * processes.
     */
    members?: Containee[]
    /** 
     * turns the badge into a clickable button that fires an onclick event
     * with the boxed entity object (container, process) the user has clicked.
     * Unless angled is explicitly set, the badge will show rounded corners
     * like Siemens iX buttons.
     */
    button?: boolean
    /** 
     * optional click handler that will receive the boxed entity object
     * (tenant) which was clicked.
     */
    onClick?: ((containee: Containee) => void)
    /** keeps the angled badge design even with `button` enabled. */
    angled?: boolean
    /** 
     * optional element (usually an icon) to place to the right of the badge
     * contents.
     */
    endIcon?: React.ReactNode
    /** disable tooltip? */
    notooltip?: boolean
    /** show an additional capture button? */
    capture?: boolean
    hideCapture?: boolean
}

/**
 * Component `ContaineeBadge` renders information about a containee, that is, a
 * namespaced entity, such as a stand-alone process or a container. The badge
 * can be either a passive badge or an active button (and thus triggering some
 * action when pressed).
 *
 * Additionally, the containee badge can feature a capture button to start live
 * capture streaming.
 *
 * In case the containee is a privileged container or a container with
 * non-default Docker capabilities, then it will change style to indiciate
 * elevated capabilities.
 *
 * | view use case | button? | end icon? | capture? |
 * | --- | --- | --- | --- |
 * |  wiring | button ☞ containee details | maximize | yes |
 * |  all netns | button ☞ containee details | restore | yes |
 * |  single netns details | - | - | yes |
 * |  related containee | button ☞ containee details | - | - |
 *
 * In the case of an active badge button, this component calls the specified
 * `onClick` callback function, passing the `Containee` instance for this badge.
 * Callback handlers then might choose to (smoothly) scroll the related
 * containee into view, et cetera.
 *
 * - the name of the boxes entity, such as the container or process name.
 * - an icon signalling the type of boxed thing, or the type of container.
 * - the container or process status, in case this is a container "box" or a
 *   stand-alone process. Bind-mounted boxes get the theme's default color
 *   instead.
 * - a tooltip with the name and optional status of the boxed entity (can be
 *   disabled via the `notooltip` property). The initial process with PID 1
 *   also gets its own distinctive tooltip description.
 *
 * A group of same-named stand-alone processes renders as a single badge with
 * the process name and the number of processes, such as "bash ×3", and with a
 * tooltip listing the PIDs and command lines of the processes. Clicking the
 * badge passes the first process.
 */
export const ContaineeBadge = ({
    containee,
    members,
    button,
    angled,
    endIcon,
    notooltip,
    capture,
    hideCapture,
    onClick
}: ContaineeBadgeProps) => {
    const privileged = isPrivilegedContainer(containee)
    const elevated = !privileged && isElevatedContainer(containee)
    const appdebuggable = isContainer(containee) && !!containee.labels[GHOSTWIRE_LABEL_ROOT+'ieapp/debuggable']
    const grouped = isProcessGroup(members)

    const classNames = clsx(
        containeeState(containee),
        button && 'button',
        button && !angled && 'rounded',
        privileged && 'privileged',
        elevated && 'elevated',
        appdebuggable && 'ieapp-debuggable',
    )

    const shark = capture && (!hideCapture
        ? <CaptureButton target={containee} />
        : <span style={{ width: '30px', display: 'inline-block' }} />)

    const kingOfBoxIcon = privileged
        ? <PrivilegedIcon className="kinginthebox" />
        : elevated ? <ElevatedIcon className="kinginthebox" /> : ''

    const bugMeIcon = appdebuggable
        ? <IEAppDebuggableStateIcon className="iebugme" />
        : ''

    // User pressed the badge button, now call the supplied callback function
    // and pass it the containee object.
    const handleClick = () => {
        if (onClick) {
            onClick(containee)
        }
    }

    const name = grouped
        ? <>{processContaineeName(members[0])} <span className="count">×{members.length}</span></>
        : containeeFullName(containee)

    const badge = (button &&
        <Badge>
            <CeeButton
                type="button"
                className={classNames}
                onClick={handleClick}
            >
                <ContaineeTypeIcon containee={containee} className="typeicon" />{kingOfBoxIcon}{bugMeIcon}{name}{endIcon && <span className="endicon">{endIcon}</span>}
            </CeeButton>
            {shark}
        </Badge>
    ) || <Badge>
            <CeeBadge className={classNames}>
                <ContaineeTypeIcon containee={containee} className="typeicon" />{kingOfBoxIcon}{bugMeIcon}{name}{endIcon && <span className="endicon">{endIcon}</span>}
            </CeeBadge>
            {shark}
        </Badge>

    const tooltip = grouped
        ? <>{processGroupDescription(members)}<ProcessGroupList processes={members} /></>
        : containeeDescription(containee)

    return <Tooltip title={notooltip ? undefined : tooltip}>{badge}</Tooltip>
}

// Show the command lines of only so many processes in a group, in order to not
// overflow tooltips.
const maxListedProcesses = 10

const ProcessItems = styled('ul')(({ theme }) => ({
    margin: 0,
    marginTop: theme.spacing(0.5),
    padding: 0,
    listStyle: 'none',
    '& > li': {
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
}))

/**
 * Lists the PIDs and command lines of a group of stand-alone processes, such as
 * in tooltips. The command lines get shortened as necessary to a single line.
 */
export const ProcessGroupList = ({ processes }: { processes: Busybox[] }) =>
    <ProcessItems>
        {processes.slice(0, maxListedProcesses).map(proc =>
            <li key={proc.ealdorman.pid}>{proc.ealdorman.pid}: {proc.ealdorman.cmdline.join(' ')}</li>)}
        {processes.length > maxListedProcesses &&
            <li>…and {processes.length - maxListedProcesses} more</li>}
    </ProcessItems>
