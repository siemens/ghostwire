// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { IxTypography } from '@siemens/ix-react'

import { netnsName, useDiscoveryExtension } from 'ghostwire-ui'

import { helloExtension } from './helloextension'

/** Shows the number of processes attached to each network namespace. */
export const Processes = () => {
    const hello = useDiscoveryExtension(helloExtension)
    const rows = [...(hello?.processes ?? [])]
        .map(([netns, processes]) => ({ netns, name: netnsName(netns), processes }))
        .sort((a, b) => b.processes - a.processes || a.name.localeCompare(b.name))
    return <div style={{ padding: 'var(--si-sys-sizing-spacing-x-200, 16px)' }}>
        <IxTypography format="h3">{hello ? `${hello.greeting}, processes` : 'Processes'}</IxTypography>
        {rows.length > 0
            ? <table className="ix-table ix-table-striped" aria-label="processes per network namespace">
                <thead><tr><th>Network namespace</th><th>Processes</th></tr></thead>
                <tbody>
                    {rows.map(({ netns, name, processes }) =>
                        <tr key={netns.netnsid}><td>{name}</td><td>{processes}</td></tr>)}
                </tbody>
            </table>
            : <IxTypography format="body-paragraph">No process counts discovered (yet).</IxTypography>}
    </div>
}
