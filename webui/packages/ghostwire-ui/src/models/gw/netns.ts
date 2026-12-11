// (c) Siemens AG 2023
//
// SPDX-License-Identifier: MIT

import { containeeFullName, ContainerFlavors, devContainerName, isBusybox, isContainer, type Pod, type PrimitiveContainee, processContaineeName, type Project, sortContaineesByName } from './containee'
import type { ForwardedPort } from './forwardedports'
import type { NetworkInterfaces } from './nif'
import type { TransportPort } from './ports'
import type { IpRoute } from './route'

export type NetworkNamespaces = { [key: number]: NetworkNamespace }

/**
 * Describes the properties of a single network namespace.
 */
export interface NetworkNamespace {
    /** namespace identifier, in form of an inode number (only). */
    netnsid: number
    /** is this the initial network namespace? */
    isInitial: boolean
    /** 
     * list of containers (and standalone processes, ...) attached to this
     * network namespace.
     */
    containers: PrimitiveContainee[]
    /** list of network interfaces in this network namespace. */
    nifs: NetworkInterfaces
    /** list of routes in this network namespace. */
    routes: IpRoute[]
    /** list of open transport-layer ports (~TSAPs). */
    transportPorts: TransportPort[]
    /** list of forwarded ports */
    forwardedPorts: ForwardedPort[]
    /** list of pods (=tightly grouped containers). */
    pods: Pod[]
    /** 
     * associated composer project if there is exactly one project associated
     * with this network namespace and all containers belong to that project,
     * but no other "surplus" containers.
     */
    project?: Project
}

/**
 * Type guard for `NetworkNamespace` objects. Returns true only if the given
 * object actually is a network namespace object, otherwise false.
 *
 * @param netns the network namespace object to be type-guarded.
 */
export const isNetworkNamespace = (netns: unknown): netns is NetworkNamespace => {
    return !!netns 
        && (netns as NetworkNamespace).netnsid !== undefined 
        && (netns as NetworkNamespace).nifs !== undefined
}

/**
 * Returns the lexicographically first containee for a given network
 * namespace. The only exception is the initial namespace, where its initial
 * process will always take containee precedence.
 *
 * @param netns network namespace object.
 */
export const firstContainee = (netns: NetworkNamespace) => {
    const containee = [...netns.containers].sort(sortContaineesByName)[0]
    return (isContainer(containee) && containee.pod) || containee
}

/**
 * Returns a name for a network namespace, as used in tooltips: "the initial
 * network namespace", otherwise the full name of its (lexicographically) first
 * containee, as in navigation menus, or "network namespace" with its ID in
 * case it has no containees.
 *
 * @param netns network namespace object.
 */
export const netnsName = (netns: NetworkNamespace) => {
    if (netns.isInitial) {
        return 'the initial network namespace'
    }
    const containee = firstContainee(netns)
    return containee ? containeeFullName(containee) : `network namespace ${netns.netnsid}`
}

/**
 * Returns a stable (DOM element) identifier for a given network namespace. This
 * function is forgiving in view of incomplete or null network interface objects
 * in that it still returns an identifier under such conditions, albeit that
 * identifier might not be too useful.
 *
 * @param nif network namespace object.
 */
export const netnsId = (netns: NetworkNamespace) =>
    `netns-${netns && netns.netnsid}`

/**
 * Returns true, if the given network namespace only has a single and lonely
 * loopback "lo" network interface, but no other network interface.
 */
export const emptyNetns = (netns: NetworkNamespace) => {
    const nifs = Object.values(netns.nifs)
    return nifs.length === 1 && nifs[0].name === 'lo'
}

/**
 * Returns true, if the given network namespace only has a single and lonely
 * loopback "lo" network interface and isn't used by any (OCI) container.
 */
export const emptyNonContainerNetns = (netns: NetworkNamespace) =>
    emptyNetns(netns) && !netns.containers.some(isContainer)

/**
 * Returns true if the given network namespace matches the specified containee
 * name filter predicate. This predicate is the single source of truth for the
 * containee filter semantics shared by the wiring view, the details view, and
 * the containee navigator.
 *
 * A network namespace matches if, and only if, at least one of the following
 * names matches the filter predicate:
 *
 * - the name of an attached stand-alone container or process,
 * - the process name of an attached stand-alone process, such as
 *   "node: MainThread" (see `processContaineeName`),
 * - the name of an attached devcontainer or GitHub codespace (see
 *   `devContainerName`),
 * - the name of an attached pod'ed container,
 * - the name of an attached pod,
 * - the name of the composer project this network namespace belongs to; this
 *   way, filtering by project name reveals the complete composer project, even
 *   where individual container names do not contain the project name (such as
 *   with explicitly set container names).
 *
 * Consumers must not re-filter the member network namespaces of the project
 * groups returned by `sortedNetnsProjects`, as these are already restricted to
 * the (filtered) network namespaces passed in.
 *
 * @param netns network namespace object.
 * @param matchfn name matching predicate, such as returned by `getFilterFn`.
 */
export const netnsMatchesFilter = (netns: NetworkNamespace, matchfn: (name: string) => boolean) =>
    netns.containers.some(cntee => matchfn(cntee.name)
        || (isBusybox(cntee) && matchfn(processContaineeName(cntee)))
        || devContainerMatches(cntee, matchfn))
    || netns.pods.some(pod => matchfn(pod.name))
    || (!!netns.project && matchfn(netns.project.name))

const devContainerMatches = (containee: PrimitiveContainee, matchfn: (name: string) => boolean) => {
    const name = devContainerName(containee)
    return !!name && matchfn(name)
}

/**
 * Returns true if the given network namespaces have the Industrial Edge
 * runtime container attached, that is, if the discovery is of an Industrial
 * Edge device.
 */
export const isIndustrialEdgeDevice = (netnses: NetworkNamespaces) =>
    Object.values(netnses).some(netns => netns.containers.some(containee =>
        isContainer(containee) && containee.flavor === ContainerFlavors.IERUNTIME))

/**
 * Returns true, if the given network namespace only has a single and lonely
 * loopback "lo" network interface and is used by at least one (OCI) container.
 */
export const emptyContainerNetns = (netns: NetworkNamespace) =>
    emptyNetns(netns) && netns.containers.some(isContainer)

/**
 * Returns a network namespace with the lo interface filtered out, if told so.
 * Otherwise returns the original network namespace. Lo-only container network
 * namespaces always keep their lo interface.
 */
export const loFiNetns = (netns: NetworkNamespace, noLo: boolean): NetworkNamespace =>
    !noLo || emptyContainerNetns(netns)
        ? netns
        : {
            ...netns,
            nifs: Object.fromEntries(
                Object.entries(netns.nifs).filter(([, nif]) => nif.name !== 'lo')),
        }
