// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { netnsName, useDiscoveryExtension } from 'ghostwire-ui'

import { zonesExtension } from './zonesextension'

/** Shows the zones of the example discovery extension. */
export const Zones = () => {
    const data = useDiscoveryExtension(zonesExtension)
    const zones = [...(data?.zones ?? [])]
        .map(([netns, zone]) => `${netnsName(netns)}: ${zone}`)
        .sort((a, b) => a.localeCompare(b))
    return <div style={{ margin: 16 }}>
        <h1>Zones</h1>
        {zones.length > 0
            ? <ul aria-label="zones">{zones.map(zone => <li key={zone}>{zone}</li>)}</ul>
            : <p>No zone information.</p>}
    </div>
}
