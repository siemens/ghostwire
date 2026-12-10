// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import {
    cloneElement, createContext, type CSSProperties, type FocusEvent, type MouseEvent,
    type ReactElement, type ReactNode, useCallback, useContext, useMemo, useRef, useState,
} from 'react'

import { IxTooltip } from '@siemens/ix-react'

import { type PointerPosition, type PointerTooltip, PointerTooltipContext } from './pointertooltip'

export type TooltipPlacement = 'top' | 'right' | 'bottom' | 'left'

type ShowTooltip = (title: ReactNode, placement: TooltipPlacement) => void

const TooltipContext = createContext<ShowTooltip | null>(null)

// Elements with tooltips get marked with this attribute (and value): the
// Siemens iX tooltip watches for this attribute changing, in addition to
// elements getting added and removed.
const tooltipAttribute = 'data-ix-tooltip'
const tooltipValue = 'ghostwire'
const pointerTooltipValue = 'ghostwire-pointer'

// The pointer tooltip anchors at an invisible element that follows the mouse
// pointer, as the Siemens iX tooltip can only anchor at elements.
const pointerAnchorStyle: CSSProperties = {
    position: 'fixed',
    width: 0,
    height: 0,
    pointerEvents: 'none',
}

export interface TooltipProviderProps {
    children?: ReactNode
}

/**
 * `TooltipProvider` renders a single Siemens iX tooltip, which shows the title
 * of the `Tooltip` the mouse hovers over or which has the focus.
 *
 * As views can show hundreds of elements with tooltips, such as network
 * interface and containee badges, and addresses, a single iX tooltip serves
 * all of them: each iX tooltip watches the whole document for changes and
 * then updates its listeners on all elements it serves, so one iX tooltip per
 * element would get expensive.
 *
 * Additionally, `TooltipProvider` renders a second iX tooltip shown at the
 * mouse pointer, see `usePointerTooltip`.
 */
export const TooltipProvider = ({ children }: TooltipProviderProps) => {
    const [tip, setTip] = useState<{ title: ReactNode, placement: TooltipPlacement }>(
        { title: null, placement: 'top' })
    const show = useCallback<ShowTooltip>(
        (title, placement) => setTip({ title, placement }), [])

    const [pointerTitle, setPointerTitle] = useState<ReactNode>(null)
    const pointerAnchorRef = useRef<HTMLSpanElement>(null)
    const pendingPointerHideRef = useRef<ReturnType<typeof setTimeout>>(undefined)
    const pointerTooltip = useMemo<PointerTooltip>(() => {
        const move = ({ clientX, clientY }: PointerPosition) => {
            const anchor = pointerAnchorRef.current
            if (anchor) {
                anchor.style.left = `${clientX}px`
                anchor.style.top = `${clientY}px`
            }
        }
        // The iX tooltip shows and hides when the mouse enters and leaves its
        // anchor, so the pointer tooltip tells it so. However, it tells about
        // leaving only after any immediately following showing, such as when
        // moving from one wire directly to another: otherwise, the iX tooltip
        // would still hide after showing again.
        return {
            show: (title, event) => {
                clearTimeout(pendingPointerHideRef.current)
                setPointerTitle(title)
                move(event)
                pointerAnchorRef.current?.dispatchEvent(new Event('mouseenter'))
            },
            move,
            hide: () => {
                clearTimeout(pendingPointerHideRef.current)
                pendingPointerHideRef.current = setTimeout(
                    () => pointerAnchorRef.current?.dispatchEvent(new Event('mouseleave')))
            },
        }
    }, [])

    return <TooltipContext.Provider value={show}>
        <PointerTooltipContext.Provider value={pointerTooltip}>
            {children}
        </PointerTooltipContext.Provider>
        <IxTooltip
            for={`[${tooltipAttribute}="${tooltipValue}"]`}
            placement={tip.placement}
        >{tip.title}</IxTooltip>
        <span
            ref={pointerAnchorRef}
            style={pointerAnchorStyle}
            {...{ [tooltipAttribute]: pointerTooltipValue }}
        />
        {/* repositions itself whenever its anchor follows the mouse pointer,
            and also when the anchor jumps to another element while shown. */}
        <IxTooltip
            for={`[${tooltipAttribute}="${pointerTooltipValue}"]`}
            placement="top"
            animationFrame
        >{pointerTitle}</IxTooltip>
    </TooltipContext.Provider>
}

type TooltipTargetProps = {
    [tooltipAttribute]?: string
    onMouseEnter?: (event: MouseEvent<HTMLElement>) => void
    onFocus?: (event: FocusEvent<HTMLElement>) => void
}

export interface TooltipProps {
    /** tooltip contents; no tooltip is shown when empty. */
    title?: ReactNode
    /** preferred placement of the tooltip; defaults to `top`. */
    placement?: TooltipPlacement
    /**
     * single element to show the tooltip for; it must pass on its properties
     * to its DOM element.
     */
    children: ReactElement<TooltipTargetProps>
}

/**
 * `Tooltip` shows a tooltip with the specified title for its child element,
 * when the mouse hovers over the child element or it has the focus. Without a
 * `TooltipProvider`, no tooltips are shown.
 *
 * Instead of wrapping its child element, `Tooltip` marks it, so that toggling
 * the tooltip doesn't recreate the child element. Unlike MUI tooltips,
 * `Tooltip` doesn't pass on refs, so transitions need to wrap an element
 * containing the `Tooltip`, instead of the `Tooltip` itself.
 */
export const Tooltip = ({ title, placement = 'top', children }: TooltipProps) => {
    const show = useContext(TooltipContext)
    if (!show || title === undefined || title === null || title === '') {
        return children
    }
    const { onMouseEnter, onFocus } = children.props
    return cloneElement(children, {
        [tooltipAttribute]: tooltipValue,
        onMouseEnter: (event: MouseEvent<HTMLElement>) => {
            show(title, placement)
            onMouseEnter?.(event)
        },
        onFocus: (event: FocusEvent<HTMLElement>) => {
            show(title, placement)
            onFocus?.(event)
        },
    })
}
