// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { IxTypography } from '@siemens/ix-react'

import {
    ContaineeBadge, firstContainee, type GhostwireViewProps, netnsName, NothingDiscovered, useContaineeFilter,
    useDiscovery, useDiscoveryExtension, useShowContainee,
} from 'ghostwire-ui'

import { helloExtension } from './helloextension'

/**
 * Shows the number of processes attached to each network namespace, filtered
 * by the containee filter of the navigator next to the view; clicking a
 * containee shows its details.
 */
export const Processes = ({ ref }: GhostwireViewProps) => {
    const discovery = useDiscovery()
    const hello = useDiscoveryExtension(helloExtension)
    const filter = useContaineeFilter()
    const showContainee = useShowContainee()

    if (Object.keys(discovery.networkNamespaces).length === 0) {
        return <NothingDiscovered ref={ref} />
    }
    const rows = [...(hello?.processes ?? [])]
        .filter(([netns]) => filter.matches(netns))
        .map(([netns, processes]) => ({ netns, containee: firstContainee(netns), name: netnsName(netns), processes }))
        .sort((a, b) => b.processes - a.processes || a.name.localeCompare(b.name))
    return <div ref={ref} style={{ padding: 'var(--si-sys-sizing-spacing-x-200, 16px)' }}>
        <IxTypography format="h3">{hello ? `${hello.greeting}, processes` : 'Processes'}</IxTypography>
        {rows.length > 0
            ? <table className="ix-table ix-table-striped" aria-label="processes per network namespace">
                <thead><tr><th>Network namespace</th><th>Processes</th></tr></thead>
                <tbody>
                    {rows.map(({ netns, containee, name, processes }) =>
                        <tr key={netns.netnsid}>
                            <td>{containee
                                ? <ContaineeBadge containee={containee} button onClick={showContainee} />
                                : name}</td>
                            <td>{processes}</td>
                        </tr>)}
                </tbody>
            </table>
            : <IxTypography format="body-paragraph">
                {filter.filtering ? 'No network namespaces match the filter.' : 'No process counts discovered (yet).'}
            </IxTypography>}
    </div>
}
