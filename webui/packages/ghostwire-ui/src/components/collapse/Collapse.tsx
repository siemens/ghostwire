// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { type ReactNode, useRef } from 'react'
import clsx from 'clsx'
import { Transition } from 'react-transition-group'

import styled from '@emotion/styled'


// Expanding and collapsing takes the medium iX duration, which is zero when
// users prefer reduced motion.
const durationToken = '--theme-medium-time'

// Returns the duration in milliseconds of the specified CSS time, such as
// "300ms" or "0.3s".
const milliseconds = (time: string) => {
    const value = parseFloat(time) || 0
    return time.trim().endsWith('ms') ? value : value * 1000
}

const CollapseRoot = styled('div')(({ theme }) => ({
    height: 0,
    overflow: 'hidden',
    transition: theme.transitions.create('height', 'medium'),
    '&.entered': {
        height: 'auto',
        overflow: 'visible',
    },
    '&.collapsed': {
        visibility: 'hidden',
    },
}))

// The wrapper keeps the margins of the children inside, so that measuring its
// height includes them.
const CollapseWrapper = styled('div')({
    display: 'flex',
    width: '100%',
})

const CollapseWrapperInner = styled('div')({
    width: '100%',
})


export interface CollapseProps {
    /** expands (shows) the children if true, otherwise collapses (hides) them. */
    in?: boolean
    /** renders the children only when expanding for the first time. */
    mountOnEnter?: boolean
    /** removes the children when collapsed. */
    unmountOnExit?: boolean
    /** CSS class name(s) of the collapsing element. */
    className?: string
    /** children to expand and collapse. */
    children?: ReactNode
    /** animate when mounted while expanded; set by `TransitionGroup`s. */
    appear?: boolean
    /** animate expanding; set by `TransitionGroup`s. */
    enter?: boolean
    /** animate collapsing; set by `TransitionGroup`s. */
    exit?: boolean
    /** called after collapsing; set by `TransitionGroup`s. */
    onExited?: () => void
}

/**
 * `Collapse` vertically expands and collapses its children with an animation
 * of their height, such as for collapsible sections, taking the medium iX
 * duration. Inside a
 * [TransitionGroup](https://reactcommunity.org/react-transition-group/transition-group)
 * children get animated when they are added and removed.
 */
export const Collapse = ({ in: inProp, className, children, ...transitionProps }: CollapseProps) => {
    const nodeRef = useRef<HTMLDivElement>(null)
    const wrapperRef = useRef<HTMLDivElement>(null)
    const duration = useRef(0)

    const wrapperHeight = () => wrapperRef.current?.clientHeight ?? 0

    // Animates the height towards the specified height. Measuring the wrapper
    // beforehand also makes the browser apply the starting height set before,
    // so that the animation starts from there.
    const animateHeight = (towards: (height: number) => number) => {
        const node = nodeRef.current!
        const height = wrapperHeight()
        duration.current = milliseconds(getComputedStyle(node).getPropertyValue(durationToken))
        node.style.height = `${towards(height)}px`
    }

    // The duration is known only when starting to expand or collapse.
    return <Transition
        nodeRef={nodeRef}
        in={inProp}
        addEndListener={(done: () => void) => { setTimeout(done, duration.current) }}
        onEnter={() => { nodeRef.current!.style.height = '0px' }}
        onEntering={() => animateHeight(height => height)}
        onEntered={() => { nodeRef.current!.style.height = 'auto' }}
        onExit={() => { nodeRef.current!.style.height = `${wrapperHeight()}px` }}
        onExiting={() => animateHeight(() => 0)}
        {...transitionProps}
    >
        {state => <CollapseRoot
            ref={nodeRef}
            className={clsx(className,
                state === 'entered' && 'entered',
                state === 'exited' && !inProp && 'collapsed')}
        >
            <CollapseWrapper ref={wrapperRef}>
                <CollapseWrapperInner>
                    {children}
                </CollapseWrapperInner>
            </CollapseWrapper>
        </CollapseRoot>}
    </Transition>
}

export default Collapse
