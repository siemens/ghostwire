// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { type ReactNode, useRef } from 'react'
import clsx from 'clsx'
import { Transition } from 'react-transition-group'

import { styled } from '@mui/material'


// Default duration of expanding and collapsing, in milliseconds.
const standardDuration = 300

/**
 * Returns the duration in milliseconds for expanding or collapsing the
 * specified height in pixels: the taller, the longer, yet at most 3s. Same as
 * Material UI's automatic duration, see also:
 * https://www.desmos.com/calculator/vbrp3ggqet
 */
const autoDuration = (height: number) => {
    if (!height) {
        return 0
    }
    const constant = height / 36
    return Math.min(Math.round((4 + 15 * constant ** 0.25 + constant / 5) * 10), 3000)
}

const CollapseRoot = styled('div')({
    height: 0,
    overflow: 'hidden',
    transition: `height ${standardDuration}ms cubic-bezier(0.4, 0, 0.2, 1) 0ms`,
    '&.entered': {
        height: 'auto',
        overflow: 'visible',
    },
    '&.collapsed': {
        visibility: 'hidden',
    },
})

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
    /**
     * duration of expanding and collapsing in milliseconds; "auto" derives the
     * duration from the height of the children. Defaults to 300ms.
     */
    timeout?: number | 'auto'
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
 * of their height, such as for collapsible sections. Inside a
 * [TransitionGroup](https://reactcommunity.org/react-transition-group/transition-group)
 * children get animated when they are added and removed.
 */
export const Collapse = ({ in: inProp, timeout = standardDuration, className, children, ...transitionProps }: CollapseProps) => {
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
        duration.current = timeout === 'auto' ? autoDuration(height) : timeout
        node.style.transitionDuration = `${duration.current}ms`
        node.style.height = `${towards(height)}px`
    }

    // With an "auto" timeout, the duration is known only when starting to
    // expand or collapse.
    const timing = timeout === 'auto'
        ? { addEndListener: (done: () => void) => { setTimeout(done, duration.current) } }
        : { timeout }

    return <Transition
        nodeRef={nodeRef}
        in={inProp}
        {...timing}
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
