// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React from 'react'

import { useLocation } from 'react-router-dom'

import { useAtom } from 'jotai'

import { NetnsBreadboard } from '../../components/netnsbreadboard'
import { showIpFamiliesAtom, showLoopbackSetting, useSettingValue } from '../settings'
import { highlightedNetnsId, NetnsOverview, useFilteredNetnses } from '../common'

/**
 * Renders the wiring of all discovered network namespaces. In case, nothing
 * was (yet) discovered, this component renders a short informational notice
 * informing users that they need to refresh the discovery in order to see
 * wires.
 */
export const NetnsWiring = React.forwardRef<HTMLDivElement, React.BaseHTMLAttributes<HTMLDivElement>>((_props, ref) => {

    const showLoopbacks = useSettingValue(showLoopbackSetting)
    const [showIpFamilies] = useAtom(showIpFamiliesAtom)

    // The network namespaces to show are exactly what the breadboard shows,
    // without any further dropping downstream; they stay the same as long as
    // the discovery and the settings stay the same, so that the memoized
    // breadboard doesn't re-render when this view re-renders upon a location
    // change, such as when opening an overlay.
    const netnses = useFilteredNetnses()

    // Did the user navigate to a specific network namespace...? This view
    // reads the location for the breadboard, so that the breadboard doesn't
    // re-render upon every location change, see PrimaryRoute.
    const location = useLocation()

    return (
        <NetnsOverview ref={ref} netnses={netnses}>
            <NetnsBreadboard
                netns={netnses.shown}
                filterLo={!showLoopbacks}
                families={showIpFamilies}
                highlight={highlightedNetnsId(location.hash)}
            />
        </NetnsOverview>
    )
})
NetnsWiring.displayName = "NetnsWiring"
