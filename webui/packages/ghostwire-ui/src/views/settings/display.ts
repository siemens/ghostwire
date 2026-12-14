// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { atom, useAtomValue } from 'jotai'

import type { AddressFamilySet } from '../../models/gw'
import {
    containeesCutoffSetting, forwardedPortsCutoffSetting, neighborhoodCutoffSetting, nifsCutoffSetting,
    portsCutoffSetting, routesCutoffSetting, showEmptyNetnsSetting, showIEAppIconsSetting, showIpFamiliesAtom,
    showLoopbackSetting, showMACSetting, showMultiBroadcastRoutesSetting, showNamespaceIdsSetting,
    showSandboxesSetting,
} from './atoms'
import { atomOf } from './setting'

/**
 * The display settings of the upstream views, as set by the user in the
 * settings overlay; inside the help, these are the help's well-defined
 * settings.
 */
export interface DisplaySettings {
    /** the IP address families to show: IPv4, IPv6, or both. */
    readonly showIpFamilies: AddressFamilySet
    /** shows "lo" network interfaces. */
    readonly showLoopback: boolean
    /** shows MAC addresses; 00:00:00:00:00:00 MAC addresses are always hidden. */
    readonly showMAC: boolean
    /** shows the Linux kernel identifiers of network and PID namespaces. */
    readonly showNamespaceIds: boolean
    /** shows the sandbox containers of pods. */
    readonly showSandboxes: boolean
    /** shows non-container network namespaces with only a "lo" network interface. */
    readonly showEmptyNetns: boolean
    /** shows the icons and titles of Industrial Edge apps. */
    readonly showIEAppIcons: boolean
    /** shows multicast and broadcast routes. */
    readonly showMultiBroadcastRoutes: boolean
    /**
     * up to how many elements to initially expand detail sections, where 0
     * always collapses them and `NEVER` always expands them.
     */
    readonly cutoffs: {
        readonly containees: number
        readonly neighborhood: number
        readonly ports: number
        readonly forwardedPorts: number
        readonly routes: number
        readonly nifs: number
    }
}

const displaySettingsAtom = atom((get): DisplaySettings => ({
    showIpFamilies: get(showIpFamiliesAtom),
    showLoopback: get(atomOf(showLoopbackSetting)),
    showMAC: get(atomOf(showMACSetting)),
    showNamespaceIds: get(atomOf(showNamespaceIdsSetting)),
    showSandboxes: get(atomOf(showSandboxesSetting)),
    showEmptyNetns: get(atomOf(showEmptyNetnsSetting)),
    showIEAppIcons: get(atomOf(showIEAppIconsSetting)),
    showMultiBroadcastRoutes: get(atomOf(showMultiBroadcastRoutesSetting)),
    cutoffs: {
        containees: get(atomOf(containeesCutoffSetting)),
        neighborhood: get(atomOf(neighborhoodCutoffSetting)),
        ports: get(atomOf(portsCutoffSetting)),
        forwardedPorts: get(atomOf(forwardedPortsCutoffSetting)),
        routes: get(atomOf(routesCutoffSetting)),
        nifs: get(atomOf(nifsCutoffSetting)),
    },
}))

/**
 * Returns the display settings of the upstream views, read-only, so that
 * additional views can show what the upstream views show; only the settings
 * overlay changes them.
 */
export const useDisplaySettings = (): DisplaySettings => useAtomValue(displaySettingsAtom)
