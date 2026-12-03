// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useSyncExternalStore } from 'react'

/** the responsive layouts of the Siemens iX application frame. */
export type IxBreakpoint = 'sm' | 'md' | 'lg'

// The breakpoints as implemented by Siemens iX 6 in its
// components/utils/breakpoints.ts, which differ from the iX documentation.
const lgQuery = '(min-width: 80.0625em)'
const mdQuery = '(min-width: 48.0625em)'

/** Returns the current iX breakpoint of the viewport. */
export const ixBreakpoint = (): IxBreakpoint =>
    window.matchMedia(lgQuery).matches ? 'lg'
        : window.matchMedia(mdQuery).matches ? 'md' : 'sm'

const subscribe = (onChange: () => void) => {
    const queries = [lgQuery, mdQuery].map(query => window.matchMedia(query))
    queries.forEach(query => query.addEventListener('change', onChange))
    return () => queries.forEach(query => query.removeEventListener('change', onChange))
}

/**
 * Returns the current iX breakpoint of the viewport, updating whenever the
 * viewport crosses a breakpoint, as the iX application frame changes its
 * layout at these breakpoints.
 */
export const useIxBreakpoint = (): IxBreakpoint =>
    useSyncExternalStore(subscribe, ixBreakpoint)
