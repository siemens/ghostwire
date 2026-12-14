// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

// An example discovery extension, shown by the Zones view in Zones.tsx: the
// discovery API results map the IDs (inode numbers) of network namespaces to
// zone names in their top-level "example.org/zones" member.

import { defineDiscoveryExtension, type NetworkNamespace } from 'ghostwire-ui'

/** The parsed zone data of the example discovery extension. */
export interface ZoneData {
    zones: Map<NetworkNamespace, string>
}

export const zonesExtension = defineDiscoveryExtension('example.org/zones', (json, discovery): ZoneData => {
    if (typeof json !== 'object' || json === null || Array.isArray(json)) {
        throw new Error('zones must be an object')
    }
    const zones = new Map<NetworkNamespace, string>()
    for (const [netnsid, zone] of Object.entries(json)) {
        if (typeof zone !== 'string') {
            throw new Error(`zone of network namespace ${netnsid} must be a string`)
        }
        // network namespaces might have gone in the meantime.
        const netns = discovery.networkNamespaces[Number(netnsid)]
        if (netns) {
            zones.set(netns, zone)
        }
    }
    return { zones }
})
