// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useEffect, useEffectEvent } from 'react'

/**
 * Declarative `setInterval` hook: calls `callback` every `delay` milliseconds,
 * always using the most recent callback. A `null` delay stops the timer.
 *
 * @param callback function to call on each tick.
 * @param delay interval in milliseconds, or `null` to pause.
 */
export const useInterval = (callback: () => void, delay: number | null) => {
    const tick = useEffectEvent(callback)
    useEffect(() => {
        if (delay === null) {
            return
        }
        const id = setInterval(() => tick(), delay)
        return () => clearInterval(id)
    }, [delay])
}
