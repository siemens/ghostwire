// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { useEffect, useState } from 'react'

import { useAtom, useAtomValue } from 'jotai'

import { IxDropdownButton, IxDropdownItem, IxIconButton, IxTooltip } from '@siemens/ix-react'
import { iconRefresh, iconRefreshCancelled, iconReload } from '@siemens/ix-icons/icons'

import { discoveryRefreshingAtom } from '../discovery'
import { discoveryRefreshIntervalAtom } from '../../views/settings'
import { useId } from '../../hooks/id'

import { refreshIntervalsAtom } from './intervals'


const defaultThrobberThreshold = 500/* ms */

/**
 * Converts an interval number in milliseconds into a suitable textual label,
 * such as 500ms, 30s, et cetera. An interval value of null is taken as
 * "off".
 *
 * @param interval milliseconds or null (=off)
 */
const intervalToLabel = (interval: number | null) => {
    if (interval === null) {
        return "off"
    }
    const ms = interval % 1000
    const t = ms ? [`${ms}ms`] : []
    interval = Math.floor(interval / 1000)
    const sec = interval % 60
    if (sec) {
        t.unshift(`${sec}s`)
    }
    const min = Math.floor(interval / 60)
    if (min) {
        t.unshift(`${min}min`)
    }
    return t.join(' ')
}

// Returns true after the specified delay as long as active is true; returns
// false immediately after active becomes false.
const useDelayed = (active: boolean, delay: number) => {
    const [delayed, setDelayed] = useState(false)
    const [prevActive, setPrevActive] = useState(active)
    if (active !== prevActive) {
        setPrevActive(active)
        if (!active) {
            setDelayed(false)
        }
    }
    useEffect(() => {
        if (!active) {
            return
        }
        const timer = setTimeout(() => setDelayed(true), delay)
        return () => clearTimeout(timer)
    }, [active, delay])
    return delayed
}

export interface RefresherProps {
    /** 
     * show throbber if refresh takes longer than the specified threshold;
     * defaults to 500ms. 
     */
    throbberThreshold?: number
}

/**
 * A refresher that doesn't stink. This component gives users control over the
 * interval between refreshes, as well as a chance to fire off single-shot
 * on-demand refreshes. Users can switch off automatic refreshing completely. If
 * a refresh takes more than a certain threshold (defaults to 500ms), then the
 * refresh button shows a progress indicator instead of its icon.
 *
 * This component actually renders two Siemens iX buttons:
 * - on-demand refresh button,
 * - refresh interval dropdown button, which shows an interval selection menu
 *   when pressed (clicked, touched, ...); the menu offers the intervals of
 *   `refreshIntervalsAtom`, which the app sets from its configuration.
 *
 * This component originates from the [lxkns](https://github.com/thediveo/lxkns)
 * project and has been licensed under the MIT License to this project.
 */
export const Refresher = ({ throbberThreshold }: RefresherProps) => {
    const refreshId = useId('refresher')
    const intervalsId = useId('refresherintervals')
    const intervals = useAtomValue(refreshIntervalsAtom)
    const [refreshInterval, setRefreshInterval] = useAtom(discoveryRefreshIntervalAtom)
    const [refreshing, setRefreshing] = useAtom(discoveryRefreshingAtom)
    const throbbing = useDelayed(refreshing, throbberThreshold ?? defaultThrobberThreshold)
    const [showIntervals, setShowIntervals] = useState(false)

    const intervalTitle = refreshInterval !== null
        ? "auto-refresh interval " + intervalToLabel(refreshInterval)
        : "auto-refresh off"

    return <>
        <IxIconButton
            id={refreshId}
            variant="subtle-tertiary"
            icon={iconReload}
            loading={throbbing}
            aria-label="refresh"
            onClick={() => setRefreshing(true)}
        />
        <IxTooltip for={`#${refreshId}`}>refresh</IxTooltip>
        {/* without a label, iX renders the compact icon-only trigger with its
            dropdown indicator right at the icon, so that icon and indicator
            read as a single control; the tooltip tells the interval. */}
        <IxDropdownButton
            id={intervalsId}
            variant="subtle-tertiary"
            icon={refreshInterval !== null ? iconRefresh : iconRefreshCancelled}
            aria-label={intervalTitle}
            onShowChanged={(event) => setShowIntervals(event.detail)}
        >
            {intervals.map(i =>
                <IxDropdownItem
                    key={i.interval ?? -1}
                    label={i.label || intervalToLabel(i.interval)}
                    checked={i.interval === refreshInterval}
                    onClick={() => setRefreshInterval(i.interval)}
                />)}
        </IxDropdownButton>
        {/* the tooltip would otherwise cover the opened interval menu */}
        {!showIntervals && <IxTooltip for={`#${intervalsId}`}>{intervalTitle}</IxTooltip>}
    </>
}
