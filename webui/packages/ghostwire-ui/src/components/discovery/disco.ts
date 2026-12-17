// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { atom, useAtom, type Setter } from 'jotai'
import { useMemo } from 'react'

import {
    type Discovery as DiscoveryResult, type DiscoveryExtension, discoveryExtension, fromjson, isIndustrialEdgeDevice,
} from '../../models/gw'
import { atomOf, showIEAppIconsSetting } from '../../views/settings'

/**
 * Internal discovery result state; components use it only via useDiscovery(),
 * while the discovery sets it, as does the Storybook harness for stories.
 */
export const discoveryResultAtom = atom({
    networkNamespaces: {}
} as DiscoveryResult)

/**
 * The discovery extensions parsing their data in the discovery results, as
 * configured for the app.
 */
export const discoveryExtensionsAtom = atom<readonly DiscoveryExtension<unknown>[]>([])

/**
 * Internal discovery error state; internally used to post a notification via
 * the Discovery component. Each failed discovery sets a new error object, so
 * that the Discovery component notifies about each failure, even with the same
 * message as before.
 */
export const discoveryErrorAtom = atom<{ message: string } | null>(null)

/**
 * Internal discovery refresh status, without triggering a refresh when set,
 * unlike discoveryRefreshingAtom, such as for stories showing an ongoing
 * refresh.
 */
export const discoveryRefreshingStatusAtom = atom(false)

/** 
 * Discovery refresh status; setting the status to "true" triggers an ad-hoc
 * refresh, unless there is already a refresh ongoing. It is not possible to
 * reset an ongoing refresh.
 */
export const discoveryRefreshingAtom = atom(
    (get) => get(discoveryRefreshingStatusAtom),
    (get, set, arg) => {
        const refreshing = get(discoveryRefreshingStatusAtom)
        if (arg as boolean && !refreshing) {
            const discoverIEAppIcons = get(atomOf(showIEAppIconsSetting))
            set(discoveryRefreshingStatusAtom, true)
            fetchDiscoveryData(set, discoverIEAppIcons ? 'ieappicons' : '', get(discoveryExtensionsAtom))
        }
    }
)

/** 
 * Use the namespace discovery result in a react component; on purpose, there no
 * way to set it (it wouldn't make sense).
 */
export const useDiscovery = () => {
    const [discovery] = useAtom(discoveryResultAtom)
    return discovery
}

/**
 * Use the data of the specified discovery extension in a react component; it
 * always belongs to the same discovery result as returned by useDiscovery().
 * Returns undefined if the discovery API results didn't contain the
 * extension's data, the extension failed parsing it, the extension isn't
 * configured for the app, or there's no discovery result yet.
 */
export const useDiscoveryExtension = <T,>(extension: DiscoveryExtension<T>) =>
    discoveryExtension(useDiscovery(), extension)

/**
 * Returns true if the current discovery is of an Industrial Edge device, that
 * is, if it has the Industrial Edge runtime container.
 */
export const useIndustrialEdgeDevice = () => {
    const { networkNamespaces } = useDiscovery()
    return useMemo(() => isIndustrialEdgeDevice(networkNamespaces), [networkNamespaces])
}

// Fetch the namespace+process discovery data from the server, postprocess
// the JSON result, and finally update the discovery data state with the new
// information about all namespaces, adding information about the previous
// discovery state.
const fetchDiscoveryData = (set: Setter, query: string, extensions: readonly DiscoveryExtension<unknown>[]) => {
    fetch('json' + (query ? '?' + query : '')) // relies on base href!
        .then(httpresult => {
            // Nota bene: we keep the refreshing state still "on" while we're
            // processing the result and will only switch it to "off" after
            // we've converted the result into our internal representation and
            // just right before we set the result.

            // fetch() doesn't throw an error for non-2xx response status codes, so
            // we throw up here instead, so we can catch below later in the promise
            // chain.
            if (!httpresult.ok) {
                throw Error(httpresult.status + " " + httpresult.statusText)
            }
            return httpresult.json().catch((e: unknown) => {
                throw Error('malformed discovery API response', { cause: e })
            })
        })
        .then(jsondata => fromjson(jsondata, extensions))
        .then(discovery => {
            set(discoveryRefreshingStatusAtom, false)
            set(discoveryResultAtom, discovery)
        })
        .catch((error) => {
            // Don't forget to reset the refreshing indication and then set the
            // error result, so someone else can pick it up and send a toast.
            // Before 10pm. And only less than six toasts. Just for testing
            // eyesight.
            set(discoveryRefreshingStatusAtom, false)
            set(discoveryErrorAtom, {
                message: 'refreshing failed: ' + error.toString().replace(/^[Ee]rror: /, ''),
            })
            // a handled failure that the notification already tells users
            // about, so only a warning for diagnosis.
            console.warn(error)
        })
}
