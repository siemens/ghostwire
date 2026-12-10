// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { type RefObject, useEffect, useState } from 'react'

import { debounce } from '../../utils/debounce'

export interface Size {
    width: number
    height: number
}

/**
 * Returns the size of the content box of the referenced element, updating it
 * only after the size has stopped changing for the specified debounce time.
 * Returns undefined until the size has first been observed.
 *
 * @param ref reference to the element to observe, which must not change.
 * @param debounceMs debounce time in milliseconds.
 */
export const useResizeObserver = (ref: RefObject<Element | null>, debounceMs = 100) => {
    const [size, setSize] = useState<Size>()
    useEffect(() => {
        const element = ref.current
        if (!element) {
            return
        }
        const update = debounce((entries: ResizeObserverEntry[]) => {
            const { width, height } = entries[entries.length - 1].contentRect
            setSize(prev => prev?.width === width && prev.height === height ? prev : { width, height })
        }, debounceMs)
        const observer = new ResizeObserver(update)
        observer.observe(element)
        return () => {
            observer.disconnect()
            update.cancel()
        }
    }, [ref, debounceMs])
    return size
}
