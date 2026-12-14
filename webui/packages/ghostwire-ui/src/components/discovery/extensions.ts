// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { DiscoveryExtension } from '../../models/gw'

// The top-level members of the discovery API results used by upstream.
const upstreamKeys = new Set(['metadata', 'network-namespaces', 'pid-namespaces'])

const extensionsProblem = (extensions: readonly DiscoveryExtension<unknown>[]) => {
    if (!Array.isArray(extensions)) {
        return 'not a list of extensions'
    }
    const seen = new Set<string>()
    for (const extension of extensions) {
        const key = extension?.key
        if (typeof key !== 'string' || key === '') {
            return `key ${JSON.stringify(key)} is not a name`
        }
        if (upstreamKeys.has(key)) {
            return `key "${key}" is used by upstream`
        }
        if (seen.has(key)) {
            return `duplicate key "${key}"`
        }
        seen.add(key)
        if (typeof extension.parse !== 'function') {
            return `"${key}" lacks a parse function`
        }
    }
    return undefined
}

/**
 * Returns the configured discovery extensions, if any. Misconfigured
 * extensions, such as with duplicate or upstream keys, get logged as a console
 * error, falling back to no extensions.
 */
export const resolveDiscoveryExtensions = (
    extensions?: readonly DiscoveryExtension<unknown>[],
): readonly DiscoveryExtension<unknown>[] => {
    if (extensions === undefined) {
        return []
    }
    const problem = extensionsProblem(extensions)
    if (problem) {
        console.error(`invalid discovery extensions configuration: ${problem}; using no extensions instead`)
        return []
    }
    return extensions
}
