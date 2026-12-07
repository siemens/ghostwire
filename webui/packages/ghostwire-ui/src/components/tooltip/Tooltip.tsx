// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import {
    cloneElement, createContext, type FocusEvent, type MouseEvent, type ReactElement,
    type ReactNode, useCallback, useContext, useState,
} from 'react'

import { IxTooltip } from '@siemens/ix-react'

export type TooltipPlacement = 'top' | 'right' | 'bottom' | 'left'

type ShowTooltip = (title: ReactNode, placement: TooltipPlacement) => void

const TooltipContext = createContext<ShowTooltip | null>(null)

// Elements with tooltips get marked with this attribute (and value): the
// Siemens iX tooltip watches for this attribute changing, in addition to
// elements getting added and removed.
const tooltipAttribute = 'data-ix-tooltip'
const tooltipValue = 'ghostwire'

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
 */
export const TooltipProvider = ({ children }: TooltipProviderProps) => {
    const [tip, setTip] = useState<{ title: ReactNode, placement: TooltipPlacement }>(
        { title: null, placement: 'top' })
    const show = useCallback<ShowTooltip>(
        (title, placement) => setTip({ title, placement }), [])

    return <TooltipContext.Provider value={show}>
        {children}
        <IxTooltip
            for={`[${tooltipAttribute}="${tooltipValue}"]`}
            placement={tip.placement}
        >{tip.title}</IxTooltip>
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
