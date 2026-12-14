// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { useMemo } from 'react'


import { useDiscovery } from '../../components/discovery'
import { getFilterFn } from '../../components/filterinput'
import { emptyNonContainerNetns, type NetworkNamespace, netnsMatchesFilter, orderNetnsByContainees } from '../../models/gw'
import {
    filterCaseSensitiveSetting, filterPatternSetting, filterRegexpSetting, showEmptyNetnsSetting, useSettingValue,
} from '../settings'

export interface FilteredNetnses {
    /**
     * the network namespaces subject to the containee filter, after applying
     * the "show empty network namespaces" setting.
     */
    candidates: NetworkNamespace[]
    /** the candidates matching the containee filter, ordered by containees. */
    shown: NetworkNamespace[]
    /** is a containee filter pattern set? */
    filtering: boolean
}

/**
 * Returns the network namespaces to show in the overall views. The
 * candidates also tell whether an empty result is due to the containee filter
 * ("no matches") or due to nothing having been discovered yet ("please
 * refresh").
 *
 * The result stays the same as long as the discovery and the settings stay
 * the same, so that memoized components receiving it don't re-render when
 * their view re-renders upon a location change, such as when opening an
 * overlay.
 */
export const useFilteredNetnses = (): FilteredNetnses => {
    const discovery = useDiscovery()
    const showEmptyNetns = useSettingValue(showEmptyNetnsSetting)
    const filterPattern = useSettingValue(filterPatternSetting)
    const filterCase = useSettingValue(filterCaseSensitiveSetting)
    const filterRegexp = useSettingValue(filterRegexpSetting)

    return useMemo(() => {
        const filterfn = getFilterFn({
            pattern: filterPattern,
            isCaseSensitive: filterCase,
            isRegexp: filterRegexp,
        })
        const candidates = Object.values(discovery.networkNamespaces)
            .filter(netns => showEmptyNetns || !emptyNonContainerNetns(netns))
        const shown = candidates
            .filter(netns => netnsMatchesFilter(netns, filterfn))
            .sort(orderNetnsByContainees)
        return { candidates, shown, filtering: !!filterPattern }
    }, [discovery.networkNamespaces, showEmptyNetns, filterPattern, filterCase, filterRegexp])
}

/** The containee filter of the containee navigator. */
export interface ContaineeFilter {
    /** the filter pattern, empty when not filtering. */
    pattern: string
    /** is a filter pattern set? */
    filtering: boolean
    /**
     * returns true if the network namespace matches the filter in the same
     * way as in the wiring and details views, that is, the name of one of its
     * containees or its composer project; without a filter pattern, all
     * network namespaces match.
     */
    matches: (netns: NetworkNamespace) => boolean
}

/**
 * Returns the containee filter of the containee navigator, so that views can
 * filter their contents in the same way as the wiring and details views do.
 */
export const useContaineeFilter = (): ContaineeFilter => {
    const pattern = useSettingValue(filterPatternSetting)
    const isCaseSensitive = useSettingValue(filterCaseSensitiveSetting)
    const isRegexp = useSettingValue(filterRegexpSetting)

    return useMemo(() => {
        const filterfn = getFilterFn({ pattern, isCaseSensitive, isRegexp })
        return {
            pattern,
            filtering: !!pattern,
            matches: (netns: NetworkNamespace) => !pattern || netnsMatchesFilter(netns, filterfn),
        }
    }, [pattern, isCaseSensitive, isRegexp])
}

/**
 * Returns the identifier of the network namespace the specified location hash
 * navigates to, if any.
 */
export const highlightedNetnsId = (hash: string) =>
    parseInt(hash.match(/^#.*-netns-(\d+)$/)?.[1] ?? '') || undefined
