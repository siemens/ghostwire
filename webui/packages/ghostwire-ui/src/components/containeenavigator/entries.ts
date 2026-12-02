// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { type Containee, containeesOfNetns, type Container, emptyNonContainerNetns, groupContainees, isBusybox, isContainer, isPod, netnsMatchesFilter, type NetworkNamespace, type NetworkNamespaces, orderNetnsByContainees, type Pod, PodFlavors, sortContaineesByName } from '../../models/gw'
import { type FilterPattern, getFilterFn } from '../filterinput'

// The entries of navigator sections are either individual containees (or
// same-named stand-alone processes) or groups of containees, namely (composer)
// projects and Kubernetes namespaces of pods.
export interface ContaineeEntry {
    kind: 'containee'
    /**
     * either a single containee, or the same-named stand-alone processes
     * attached to the same network namespace, as returned by
     * `groupContainees`.
     */
    members: Containee[]
}

export interface GroupEntry {
    kind: 'project' | 'podnamespace'
    /** unique key of the group. */
    key: string
    /** group name to show. */
    name: string
    /** project flavor, only for projects. */
    flavor?: string
    /**
     * the members of this group, in the order the navigator lists them below
     * the group header. Each member entry is either a single containee, or
     * the same-named stand-alone processes of a network namespace, so that
     * such processes are also grouped inside projects.
     */
    entries: ContaineeEntry[]
}

export type ContaineeNavigatorEntry = ContaineeEntry | GroupEntry

// Returns a map of container turtle namespaces mapping to their corresponding
// KinD cluster names.
const kindClusterMap = (containees: Containee[]) => {
    // Build a map that is keyed by kind cluster containers' names and maps them
    // onto their kind cluster names.
    const kindTurtleNamespaceMap: { [key: string]: string } = {}
    containees
        .filter(containee =>
            isContainer(containee)
            && !!containee.labels['io.x-k8s.kind.cluster'])
        .forEach((container) => {
            kindTurtleNamespaceMap[container.name] = (container as Container).labels['io.x-k8s.kind.cluster']
        })
    return kindTurtleNamespaceMap
}

// Returns the namespace of a pod (if defined) and pod name sans namespace, or
// just the pod name.
export const podNamespaceAndName = (pod: Pod, withoutTurtleNamespace: boolean = false): [string, string] => {
    const turtleNamespace = withoutTurtleNamespace ? '' : pod.containers[0].turtleNamespace
    const prefix = turtleNamespace ? `[${turtleNamespace}]:` : ''
    switch (pod.flavor) {
        case PodFlavors.K8SPOD: {
            const parts = pod.name.split('/')
            return parts.length ? [parts[0], prefix + parts.slice(1).join('/')]
                : ['', prefix + parts[0]]
        }
        default:
            return ['', prefix + pod.name]
    }
}

/** the kinds of containee sections, in the order the navigator shows them. */
export const navigatorSectionKinds = ['host', 'projects', 'pods', 'containers', 'processes', 'bindmounts'] as const

export type NavigatorSectionKind = typeof navigatorSectionKinds[number]

/** a section of the navigator with the containees of the same kind. */
export interface NavigatorSection {
    kind: NavigatorSectionKind
    /** the containees and groups of containees of this section. */
    entries: ContaineeNavigatorEntry[]
    /** number of containees in this section. */
    count: number
}

const sectionKindOf = (netns: NetworkNamespace, containee: Containee): NavigatorSectionKind =>
    netns.project ? 'projects'
        : isPod(containee) ? 'pods'
            : isContainer(containee) ? 'containers'
                : isBusybox(containee) ? (netns.isInitial ? 'host' : 'processes')
                    : 'bindmounts'

/**
 * Returns the navigator sections with the containees of the specified network
 * namespaces, sectioned by their kinds: the initial process of the host,
 * containees of (composer) projects grouped by project, Kubernetes pods
 * grouped by their (KinD cluster and) namespaces, stand-alone containers,
 * stand-alone processes, and finally bind-mounted network namespaces. Only
 * sections with containees are returned.
 *
 * Inside a section, the containees and groups are in the same order as the
 * wiring and details views show the network namespaces and their projects: a
 * group appears in place of its first member. Same-named stand-alone processes
 * attached to the same network namespace form a single entry.
 *
 * Only if a filter pattern is specified, only the containees of matching
 * network namespaces are returned, using the same matching rules as the wiring
 * and details views.
 */
export const containeeNavigatorSections = (
    allnetns: NetworkNamespaces,
    filterEmpty?: boolean,
    filter?: FilterPattern,
): NavigatorSection[] => {
    const filterfn = filter?.pattern ? getFilterFn(filter) : undefined
    const netnses = Object.values(allnetns)
        .filter(netns => !filterEmpty || !emptyNonContainerNetns(netns))
        .filter(netns => !filterfn || netnsMatchesFilter(netns, filterfn))
        .sort(orderNetnsByContainees)
    const kindClusters = kindClusterMap(netnses.map(netns => netns.containers).flat())

    const sections = new Map<NavigatorSectionKind, NavigatorSection>()
    const section = (kind: NavigatorSectionKind) => {
        let entry = sections.get(kind)
        if (!entry) {
            entry = { kind, entries: [], count: 0 }
            sections.set(kind, entry)
        }
        return entry
    }
    const groups = new Map<string, GroupEntry>()
    const group = (sec: NavigatorSection, kind: GroupEntry['kind'], name: string, flavor?: string) => {
        const key = `${kind}:${flavor ?? ''}:${name}`
        let entry = groups.get(key)
        if (!entry) {
            entry = { kind, key, name, flavor, entries: [] }
            groups.set(key, entry)
            sec.entries.push(entry)
        }
        return entry
    }
    netnses.forEach(netns => {
        groupContainees(containeesOfNetns(netns).sort(sortContaineesByName))
            .forEach(members => {
                const containee = members[0]
                const sec = section(sectionKindOf(netns, containee))
                sec.count += members.length
                const entry: ContaineeEntry = { kind: 'containee', members }
                if (netns.project) {
                    group(sec, 'project', netns.project.name, netns.project.flavor).entries.push(entry)
                    return
                }
                if (isPod(containee) && containee.flavor === PodFlavors.K8SPOD) {
                    const [namespace] = podNamespaceAndName(containee)
                    const kindCluster = kindClusters[containee.containers[0].turtleNamespace]
                    group(sec, 'podnamespace', (kindCluster && `${kindCluster}: ${namespace}`) || namespace)
                        .entries.push(entry)
                    return
                }
                sec.entries.push(entry)
            })
    })
    groups.forEach(entry => {
        if (entry.kind === 'podnamespace') {
            entry.entries.sort((entryA, entryB) => sortContaineesByName(entryA.members[0], entryB.members[0]))
        }
    })
    return navigatorSectionKinds
        .map(kind => sections.get(kind))
        .filter(sec => sec !== undefined)
}

/** Returns the number of containees in the specified navigator sections. */
export const countNavigatorContainees = (sections: NavigatorSection[]) =>
    sections.reduce((count, sec) => count + sec.count, 0)
