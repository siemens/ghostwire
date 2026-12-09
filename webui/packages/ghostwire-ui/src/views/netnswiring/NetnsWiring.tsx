// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React, { useMemo } from 'react'

import { useLocation } from 'react-router-dom'

import { useAtom } from 'jotai'

import FilterIcon from '../../icons/ix/Filter'
import InfoIcon from '../../icons/ix/Info'
import { styled } from '@mui/material'
import { IxTypography } from '@siemens/ix-react'

import { useDiscovery } from '../../components/discovery'
import { emptyNonContainerNetns, netnsMatchesFilter, orderNetnsByContainees } from '../../models/gw'
import { NetnsBreadboard } from '../../components/netnsbreadboard'
import { filterCaseSensitiveAtom, filterPatternAtom, filterRegexpAtom, showEmptyNetnsAtom, showIpFamiliesAtom, showLoopbackAtom } from '../settings'
import { Ghost } from '../../components/ghost'
import RefreshButton from '../../components/refreshbutton'
import Metadata from '../../components/metadata'
import { getFilterFn } from '../../components/filterinput'
import { StripedNotice } from '../../components/stripednotice'


const ViewScroller = styled('div')({
    flex: 1,
    overflow: 'auto',
})

/**
 * Renders the wiring of all discovered network namespaces. In case, nothing
 * was (yet) discovered, this component renders a short informational notice
 * informing users that they need to refresh the discovery in order to see
 * wires.
 */
export const NetnsWiring = React.forwardRef<HTMLDivElement, React.BaseHTMLAttributes<HTMLDivElement>>((_props, ref) => {

    const [showLoopbacks] = useAtom(showLoopbackAtom)
    const [showEmptyNetns] = useAtom(showEmptyNetnsAtom)
    const [showIpFamilies] = useAtom(showIpFamiliesAtom)

    const [filterPattern] = useAtom(filterPatternAtom)
    const [filterCase] = useAtom(filterCaseSensitiveAtom)
    const [filterRegexp] = useAtom(filterRegexpAtom)

    const discovery = useDiscovery()
    // The candidate network namespaces for containee filter pattern matching:
    // the "show empty network namespaces" user setting has already been taken
    // into account here. These candidates also are the baseline deciding
    // whether an empty result is due to the filter pattern ("no matches") or
    // due to nothing having been discovered yet ("please refresh").
    //
    // The network namespaces to actually render get additionally narrowed down
    // by the containee filter pattern; this is exactly what the breadboard will
    // show, without any further dropping downstream. They stay the same as
    // long as the discovery and the settings stay the same, so that the
    // memoized breadboard doesn't re-render when this view re-renders upon a
    // location change, such as when opening an overlay.
    const { candidateNetnses, netnses } = useMemo(() => {
        const filterfn = getFilterFn({
            pattern: filterPattern,
            isCaseSensitive: filterCase,
            isRegexp: filterRegexp,
        })
        const candidateNetnses = Object.values(discovery.networkNamespaces)
            .filter(netns => showEmptyNetns || !emptyNonContainerNetns(netns))
        const netnses = candidateNetnses
            .filter(ns => netnsMatchesFilter(ns, filterfn))
            .sort(orderNetnsByContainees)
        return { candidateNetnses, netnses }
    }, [discovery.networkNamespaces, showEmptyNetns, filterPattern, filterCase, filterRegexp])

    // Did the user navigate to a specific network namespace...? This view
    // reads the location for the breadboard, so that the breadboard doesn't
    // re-render upon every location change, see PrimaryRoute.
    const location = useLocation()
    const highlight = parseInt(location.hash.match(/^#.*-netns-(\d+)$/)?.[1] ?? '') || undefined

    return (
        <ViewScroller>
            {(netnses.length &&
                <div ref={ref} /* so we can take a snapshot */>
                    <Metadata />
                    {!!filterPattern &&
                        <StripedNotice>
                            <FilterIcon color="inherit" style={{ verticalAlign: 'middle' }} />&nbsp;
                            filtering applied
                        </StripedNotice>}
                    <NetnsBreadboard
                        netns={netnses}
                        filterLo={!showLoopbacks}
                        families={showIpFamilies}
                        highlight={highlight}
                    />
                </div>)
                || (candidateNetnses.length &&
                    <div ref={ref}>
                        <IxTypography format="body-paragraph" textColor="secondary" style={{ margin: 'var(--si-sys-sizing-spacing-y-40, 8px) var(--si-sys-sizing-spacing-x-40, 8px)' }}>
                            <FilterIcon color="inherit" style={{ verticalAlign: 'middle' }} />&nbsp;
                            no matches, please check the filter settings in the sidebar.
                        </IxTypography>
                    </div>)
                || (<Ghost m={1}>
                    <div ref={ref}>
                        <IxTypography format="body-paragraph" textColor="secondary">
                            <InfoIcon color="inherit" style={{ verticalAlign: 'middle' }} />&nbsp;
                            nothing discovered yet, please refresh <RefreshButton />
                        </IxTypography>
                    </div>
                </Ghost>)}
        </ViewScroller>
    )
})
NetnsWiring.displayName = "NetnsWiring"

export default NetnsWiring
