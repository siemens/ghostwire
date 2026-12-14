// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

// The example's discovery extension, shown by the view in Processes.tsx: the
// example service adds the number of processes attached to each network
// namespace to its discovery results, see endpoint/extension.go.

import { defineDiscoveryExtension, type NetworkNamespace } from 'ghostwire-ui'

/** The example's discovery extension data. */
export interface HelloData {
    greeting: string
    /** number of processes attached to each network namespace. */
    processes: Map<NetworkNamespace, number>
}

const isObject = (value: unknown): value is { [key: string]: unknown } =>
    typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Parses the "example.org/hello" member of the discovery results, resolving
 * the network namespace IDs to the network namespaces of the discovery.
 */
export const helloExtension = defineDiscoveryExtension('example.org/hello', (json, discovery): HelloData => {
    if (!isObject(json) || typeof json.greeting !== 'string' || !isObject(json['network-namespaces'])) {
        throw new Error('malformed hello data')
    }
    const processes = new Map<NetworkNamespace, number>()
    for (const [netnsid, hello] of Object.entries(json['network-namespaces'])) {
        if (!isObject(hello) || typeof hello.processes !== 'number') {
            throw new Error(`malformed hello data of network namespace ${netnsid}`)
        }
        const netns = discovery.networkNamespaces[Number(netnsid)]
        if (netns) {
            processes.set(netns, hello.processes)
        }
    }
    return { greeting: json.greeting, processes }
})
