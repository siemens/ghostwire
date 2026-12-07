// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useEffect } from 'react'

import { errorMessage } from '../../utils/errors'
import { notify } from '../../utils/notify'


// Browsers report a ResizeObserver not being able to deliver all notifications
// within a single animation frame as an error, yet this is harmless.
const isHarmless = (message: string) => /^ResizeObserver loop/.test(message)

/**
 * The `UnhandledErrors` component posts errors that would otherwise go
 * unnoticed as notifications: these are exceptions thrown outside rendering,
 * such as in event handlers (clicks, websocket messages, ...), as well as
 * unhandled promise rejections. Errors thrown while rendering are instead
 * caught by error boundaries.
 *
 * This component doesn't render anything itself.
 */
export const UnhandledErrors = () => {
    useEffect(() => {
        const report = (error: unknown) => notify(
            'unexpected error: ' + errorMessage(error),
            { type: 'error', preventDuplicate: true })

        const handleError = (event: ErrorEvent) => {
            if (!isHarmless(event.message)) {
                report(event.error ?? event.message)
            }
        }
        const handleRejection = (event: PromiseRejectionEvent) => report(event.reason)

        window.addEventListener('error', handleError)
        window.addEventListener('unhandledrejection', handleRejection)
        return () => {
            window.removeEventListener('error', handleError)
            window.removeEventListener('unhandledrejection', handleRejection)
        }
    }, [])

    return null
}
