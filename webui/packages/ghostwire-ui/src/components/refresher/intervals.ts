// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { atom } from 'jotai'

/** An entry of the auto-refresh menu of the application header. */
export interface RefresherInterval {
    /**
     * interval label to show; if undefined then a suitable label will be
     * derived from the interval number.
     */
    label?: string
    /** interval in milliseconds, or null if off. */
    interval: number | null
}

/**
 * Automatic refresh intervals must be whole numbers of milliseconds above this
 * minimum, so that automatic discoveries don't hog the host.
 */
export const MIN_REFRESH_INTERVAL = 500/* ms */

/** Returns true if the value is a valid automatic refresh interval. */
export const isRefreshInterval = (interval: unknown): interval is number =>
    typeof interval === 'number' && Number.isInteger(interval) && interval > MIN_REFRESH_INTERVAL

/** The refresh intervals offered unless configured otherwise. */
export const defaultRefreshIntervals: readonly RefresherInterval[] = [
    { interval: null },
    { interval: 1000 },
    { interval: 5 * 1000 },
    { interval: 30 * 1000 },
    { interval: 60 * 1000 },
    { interval: 5 * 60 * 1000 },
]

const show = (value: unknown) => typeof value === 'string' ? JSON.stringify(value) : String(value)

const entryName = (interval: number | null) => interval === null ? '"off" entry' : `interval ${interval}`

const intervalsProblem = (intervals: readonly RefresherInterval[]) => {
    if (!Array.isArray(intervals)) {
        return 'not a list of intervals'
    }
    if (intervals.length === 0) {
        return 'no intervals'
    }
    const seen = new Set<number | null>()
    for (const entry of intervals) {
        const interval: unknown = entry?.interval
        if (interval !== null && !isRefreshInterval(interval)) {
            return `interval ${show(interval)} is not a whole number of milliseconds above ${MIN_REFRESH_INTERVAL}`
        }
        if (seen.has(interval)) {
            return `duplicate ${entryName(interval)}`
        }
        seen.add(interval)
        if (entry.label !== undefined && typeof entry.label !== 'string') {
            return `${entryName(interval)} has a label that isn't a string`
        }
    }
    return undefined
}

/**
 * Returns the configured refresh intervals, if any, otherwise the default
 * refresh intervals. The resolved intervals always include "off", which comes
 * first unless configured elsewhere. Misconfigured intervals, such as empty
 * lists, duplicate intervals, or intervals not above the minimum, get logged
 * as a console error, falling back to the default refresh intervals.
 */
export const resolveRefreshIntervals = (
    intervals?: readonly RefresherInterval[],
): readonly RefresherInterval[] => {
    if (intervals === undefined) {
        return defaultRefreshIntervals
    }
    const problem = intervalsProblem(intervals)
    if (problem) {
        console.error(`invalid refresh intervals configuration: ${problem}; using the default refresh intervals instead`)
        return defaultRefreshIntervals
    }
    return intervals.some(entry => entry.interval === null)
        ? intervals
        : [{ interval: null }, ...intervals]
}

/**
 * The refresh intervals offered by the auto-refresh menu, which the app sets
 * from its configuration; stored refresh intervals not in this list read as
 * off.
 */
export const refreshIntervalsAtom = atom<readonly RefresherInterval[]>(defaultRefreshIntervals)
