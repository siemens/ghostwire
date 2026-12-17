// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useDiscoveryExtension } from 'ghostwire-ui'

import { zonesExtension } from './zonesextension'

/** Shows the number of network namespaces in each zone of the example discovery extension. */
export const ZoneSummary = () => {
    const data = useDiscoveryExtension(zonesExtension)
    const counts = new Map<string, number>()
    for (const zone of data?.zones.values() ?? []) {
        counts.set(zone, (counts.get(zone) ?? 0) + 1)
    }
    const summary = [...counts]
        .map(([zone, count]) => `${zone}: ${count}`)
        .sort((a, b) => a.localeCompare(b))
    return <div style={{ margin: 16 }}>
        <h1>Zone Summary</h1>
        <ul aria-label="zone summary">{summary.map(zone => <li key={zone}>{zone}</li>)}</ul>
    </div>
}
