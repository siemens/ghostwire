// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

/** A debounced function that also can cancel its pending call. */
export interface Debounced<Args extends unknown[]> {
    (...args: Args): void
    /** cancels the pending call, if any. */
    cancel: () => void
}

/**
 * Returns a debounced version of the specified function that calls the
 * function with the most recent arguments only after the specified wait time
 * has passed without any further calls.
 *
 * @param fn function to debounce.
 * @param wait wait time in milliseconds.
 */
export const debounce = <Args extends unknown[]>(fn: (...args: Args) => void, wait: number): Debounced<Args> => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const cancel = () => {
        clearTimeout(timer)
        timer = undefined
    }
    return Object.assign((...args: Args) => {
        cancel()
        timer = setTimeout(() => {
            timer = undefined
            fn(...args)
        }, wait)
    }, { cancel })
}
