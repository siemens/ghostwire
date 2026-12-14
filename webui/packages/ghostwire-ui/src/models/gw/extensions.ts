// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Discovery } from './model'
import { parsedDiscoveryExtension } from './extensiondata'

/**
 * A discovery extension of downstream builds, parsing additional data that the
 * discovery API returns in the top-level member named by `key` of its results,
 * such as `"example.org/foo"`, alongside the upstream discovery data.
 *
 * Define extensions using {@link defineDiscoveryExtension} only once, such as
 * at module level, as the extension object itself identifies its parsed data.
 */
export interface DiscoveryExtension<T> {
    /**
     * name of the top-level member of the discovery API results containing
     * the extension's data; preferably prefixed by a domain, such as
     * `"example.org/foo"`, so that it doesn't clash with upstream members.
     */
    readonly key: string
    /**
     * parses the extension's JSON data into the extension's own data model,
     * which can refer to the network namespaces, containees, and so on of the
     * passed discovery result. As the JSON data is unknown, parse needs to
     * check it, throwing an error for unusable data.
     */
    readonly parse: (json: unknown, discovery: Discovery) => T
}

/**
 * The data type of the specified discovery extension type, that is, the type
 * returned by its parse function. For instance,
 * `DiscoveryExtensionData<typeof fooExtension>`.
 */
export type DiscoveryExtensionData<E> = E extends DiscoveryExtension<infer T> ? T : never

/**
 * Returns a discovery extension parsing the top-level member `key` of the
 * discovery API results using the specified parse function. The extension's
 * data type is the return type of the parse function.
 */
export const defineDiscoveryExtension = <T,>(
    key: string,
    parse: (json: unknown, discovery: Discovery) => T,
): DiscoveryExtension<T> => Object.freeze({ key, parse })

/**
 * Returns the data of the specified extension in the specified discovery
 * result, or undefined if the discovery API results didn't contain the
 * extension's data, the extension failed parsing it, or the extension wasn't
 * passed to {@link fromjson}.
 */
export const discoveryExtension = <T,>(discovery: Discovery, extension: DiscoveryExtension<T>) =>
    parsedDiscoveryExtension(discovery, extension) as T | undefined
