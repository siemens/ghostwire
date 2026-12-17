// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { atom } from 'jotai'

import { AddressFamily } from '../../models/gw'
import { NEVER } from '../../components/cutoffselector'
// not via the refresher's index, as the Refresher component uses these atoms.
import { isRefreshInterval, refreshIntervalsAtom } from '../../components/refresher/intervals'
import { atomOf, defineUpstreamSetting } from './setting'


const themeKey = 'ghostwire.theme'

const showLoopbackKey = 'ghostwire.showlo'
const showEmptyNetnsKey = 'ghostwire.showemptynetns'
const showMACKey = 'ghostwire.showmac'
const showIpv4Key = 'ghostwire.ipv4'
const showIpv6Key = 'ghostwire.ipv6'

const showSandboxesKey = 'ghostwire.showsandboxes'
const showNamespaceIds = 'ghostwire.shownsids'

const cutoffContaineesKey = 'ghostwire.cutoff.containees'
const cutoffNeighborhoodKey = 'ghostwire.cutoff.neighborhood'
const cutoffPortsKey = 'ghostwire.cutoff.ports'
const cutoffForwardedPortsKey = 'ghostwire.cutoff.forwardedports'
const cutoffRoutesKey = 'ghostwire.cutoff.routes'
const cutoffNifsKey = 'ghostwire.cutoff.nifs'

const snapshotDensityKey = 'ghostwire.snapshot.density'

const showIEAppIconsKey = 'ghostwire.showieappicons'

const showMultiBroadcastRoutesKey = 'ghostwire.showmultibroadcastroutes'

const filterPatternKey = 'ghostwire.filter.pattern'
const filterCaseSensitiveKey = 'ghostwire.filter.case'
const filterRegexpKey = 'ghostwire.filter.regexp'

const menuExpandedKey = 'ghostwire.menu.expanded'
const navigatorExpandedKey = 'ghostwire.navigator.expanded'
const navigatorCollapsedSectionsKey = 'ghostwire.navigator.collapsed'
const helpTocExpandedKey = 'ghostwire.help.toc.expanded'
const expandMetadataKey = 'ghostwire.expandmd'

// the historic key of the discovery refresh interval.
const refreshIntervalKey = 'gw.refresh.interval'


// The upstream settings, with the help values of the settings affecting the
// living examples in the help; the other settings start with the user's stored
// values in the help.

// The values of the theme setting. The index.html page shell reads the stored
// theme setting before the app has loaded, so keep its key and values in sync.
export const THEME_USERPREF = 0
export const THEME_LIGHT = 1
export const THEME_DARK = -1
export const themeSetting = defineUpstreamSetting(themeKey, THEME_USERPREF)

export const showLoopbackSetting = defineUpstreamSetting(showLoopbackKey, false, { helpValue: false })
export const showEmptyNetnsSetting = defineUpstreamSetting(showEmptyNetnsKey, false, { helpValue: false })
export const showMACSetting = defineUpstreamSetting(showMACKey, false, { helpValue: true })

// The "IP families" setting actually consists of separate IPv4 and IPv6 boolean
// settings.
export const showIpv4Setting = defineUpstreamSetting(showIpv4Key, true, { helpValue: true })
export const showIpv6Setting = defineUpstreamSetting(showIpv6Key, false, { helpValue: true }) // this default is PAINFUL!
export const showIpFamiliesAtom = atom((get) => {
    const families: AddressFamily[] = get(atomOf(showIpv4Setting)) ? [AddressFamily.IPv4] : []
    if (get(atomOf(showIpv6Setting))) {
        families.push(AddressFamily.IPv6)
    }
    return families
})

export const containeesCutoffSetting = defineUpstreamSetting(cutoffContaineesKey, 3, { helpValue: 100 })
export const neighborhoodCutoffSetting = defineUpstreamSetting(cutoffNeighborhoodKey, 10)
export const portsCutoffSetting = defineUpstreamSetting(cutoffPortsKey, 10, { helpValue: 100 })
export const forwardedPortsCutoffSetting = defineUpstreamSetting(cutoffForwardedPortsKey, 10)
export const routesCutoffSetting = defineUpstreamSetting(cutoffRoutesKey, 10, { helpValue: 100 })
export const nifsCutoffSetting = defineUpstreamSetting(cutoffNifsKey, NEVER, { helpValue: 100 })

export const showSandboxesSetting = defineUpstreamSetting(showSandboxesKey, false, { helpValue: false })

export const showNamespaceIdsSetting = defineUpstreamSetting(showNamespaceIds, false, { helpValue: true })

export const snapshotDensitySetting = defineUpstreamSetting(snapshotDensityKey, 1)

// The server-side "--prefer-showing-app-icons" flag only provides the default;
// any user setting already stored in the browser takes precedence.
export const showIEAppIconsSetting = defineUpstreamSetting(showIEAppIconsKey,
    window.dynvars?.preferAppIcons === true)

export const showMultiBroadcastRoutesSetting = defineUpstreamSetting(showMultiBroadcastRoutesKey, false)

export const filterPatternSetting = defineUpstreamSetting(filterPatternKey, '', { helpValue: '' })
export const filterCaseSensitiveSetting = defineUpstreamSetting(filterCaseSensitiveKey, false, { helpValue: false })
export const filterRegexpSetting = defineUpstreamSetting(filterRegexpKey, false, { helpValue: false })

// The remembered expanded states of the application menu (on large screens)
// and of the containee navigator and help table of contents panes (on medium
// and large screens), as well as of the discovery metadata.
export const menuExpandedSetting = defineUpstreamSetting(menuExpandedKey, false)
export const navigatorExpandedSetting = defineUpstreamSetting(navigatorExpandedKey, true)
export const helpTocExpandedSetting = defineUpstreamSetting(helpTocExpandedKey, true)
export const expandMetadataSetting = defineUpstreamSetting(expandMetadataKey, true)

// The kinds of containee sections the user collapsed in the containee
// navigator.
export const navigatorCollapsedSectionsSetting = defineUpstreamSetting<string[]>(
    navigatorCollapsedSectionsKey, [], { helpValue: [] })

// The discovery refresh interval in milliseconds, or null when refreshing only
// on request. Unless users opt into automatic refreshing, they stay in control
// of when discoveries (and thus host load) happen, so the interval defaults to
// null, also in place of invalid stored intervals and of stored intervals not
// offered by the auto-refresh menu, such as stored by other builds; the stored
// interval itself stays untouched.
const storedRefreshIntervalSetting = defineUpstreamSetting<number | null>(refreshIntervalKey, null)
export const discoveryRefreshIntervalAtom = atom(
    (get) => {
        const interval = get(atomOf(storedRefreshIntervalSetting))
        return isRefreshInterval(interval) && get(refreshIntervalsAtom).some(entry => entry.interval === interval)
            ? interval : null
    },
    (_get, set, interval: number | null) => set(atomOf(storedRefreshIntervalSetting), interval))
