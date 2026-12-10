// (c) Siemens AG 2023
//
// SPDX-License-Identifier: MIT

import { useEffect } from 'react'

import { useAtom } from 'jotai'

import { useInterval } from '../../hooks/interval'
import { notify } from '../../utils/notify'

import { 
    discoveryRefreshingAtom, discoveryRefreshIntervalAtom, discoveryErrorAtom, 
    refreshIntervalKey,
} from './disco'

/**
 * The `Discovery` component is responsible for retrieving and updating
 * discovery information based on the refresh interval set (in milliseconds; can
 * also be `null` as opposed to `0`). On creation of this component it will
 * start an update automatically, unless the refresh interval is `null`.
 *
 * This component also handles posting discovery and update errors as
 * notifications.
 *
 * Please note that this component doesn't accept any children. Instead, just
 * place it somewhere where it can post notifications.
 *
 * This component originates from the [lxkns](https://github.com/thediveo/lxkns)
 * project and has been licensed under the MIT License to this project.
 */
export const Discovery = () => {
    // Discovery status and control...
    const [discoveryError] = useAtom(discoveryErrorAtom)
    const [interval] = useAtom(discoveryRefreshIntervalAtom)
    const [, setDiscoveryRefreshing] = useAtom(discoveryRefreshingAtom)

    // Get new discovery data after some time; please note that useInterval
    // interprets a null cycle as switching off the timer.
    useInterval(() => setDiscoveryRefreshing(true), interval)

    // Initially fetch discovery data, unless the cycle is null.
    useEffect(() => {
        if (interval !== null) {
            setDiscoveryRefreshing(true)
        }
        localStorage.setItem(refreshIntervalKey, JSON.stringify(interval))
    }, [interval, setDiscoveryRefreshing])

    useEffect(
        () => {
            if (discoveryError) {
                notify(discoveryError.message, { type: 'error' })
            }
        },
        [discoveryError])

    // Do not render anything.
    return null
}
