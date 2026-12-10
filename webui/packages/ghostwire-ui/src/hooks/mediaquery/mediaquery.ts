// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useCallback, useSyncExternalStore } from 'react'

/**
 * Returns whether the specified CSS media query currently matches, updating
 * whenever this changes.
 */
export const useMediaQuery = (query: string) => {
    const subscribe = useCallback((onChange: () => void) => {
        const mediaQueryList = window.matchMedia(query)
        mediaQueryList.addEventListener('change', onChange)
        return () => mediaQueryList.removeEventListener('change', onChange)
    }, [query])
    return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}
