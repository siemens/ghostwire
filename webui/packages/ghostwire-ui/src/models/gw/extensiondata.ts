// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

// Internal storage of the parsed discovery extension data; not part of the
// public API, see extensions.ts instead.

import type { DiscoveryExtension } from './extensions'
import type { Discovery } from './model'

// The parsed extension data of discovery results; as these are keyed by the
// discovery results themselves, the extension data always belongs to the same
// discovery as its network namespaces, containees, et cetera.
const extensionData = new WeakMap<Discovery, Map<DiscoveryExtension<unknown>, unknown>>()

/**
 * Returns the parsed data of the specified extension in the specified
 * discovery result, if any.
 */
export const parsedDiscoveryExtension = (discovery: Discovery, extension: DiscoveryExtension<unknown>) =>
    extensionData.get(discovery)?.get(extension)

/**
 * Parses the data of the specified extensions in the specified discovery JSON
 * data, if present, for the discovery result created from this JSON data. A
 * failing extension gets logged as a console error, but neither affects the
 * discovery result nor the other extensions.
 */
export const parseDiscoveryExtensions = (
    discovery: Discovery,
    jsondata: { [key: string]: unknown },
    extensions: readonly DiscoveryExtension<unknown>[],
) => {
    const parsed = new Map<DiscoveryExtension<unknown>, unknown>()
    for (const extension of extensions) {
        if (!Object.hasOwn(jsondata, extension.key)) {
            continue
        }
        try {
            parsed.set(extension, extension.parse(jsondata[extension.key], discovery))
        } catch (error) {
            console.error(`cannot parse discovery extension "${extension.key}":`, error)
        }
    }
    if (parsed.size > 0) {
        extensionData.set(discovery, parsed)
    }
}
