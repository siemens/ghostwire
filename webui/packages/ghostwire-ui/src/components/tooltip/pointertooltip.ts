// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { createContext, type ReactNode, useContext } from 'react'

/** Position of the mouse pointer, as found in mouse events. */
export type PointerPosition = { clientX: number, clientY: number }

/**
 * A tooltip shown at the mouse pointer, instead of next to an element; for
 * instance, for long wires, where the pointer can be far away from the center
 * of a wire.
 */
export interface PointerTooltip {
    /** shows the title at the pointer position of the (mouse) event. */
    show: (title: ReactNode, event: PointerPosition) => void
    /** moves the tooltip shown to the pointer position of the (mouse) event. */
    move: (event: PointerPosition) => void
    /** hides the tooltip. */
    hide: () => void
}

export const PointerTooltipContext = createContext<PointerTooltip | null>(null)

const noPointerTooltip: PointerTooltip = { show: () => { }, move: () => { }, hide: () => { } }

/**
 * Returns the tooltip shown at the mouse pointer, for elements where a tooltip
 * shown next to the element would be too far away from the pointer, such as
 * long wires. Without a `TooltipProvider`, no tooltip is shown.
 */
export const usePointerTooltip = () => useContext(PointerTooltipContext) ?? noPointerTooltip
