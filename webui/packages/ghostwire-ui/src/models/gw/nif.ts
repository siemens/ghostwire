// (c) Siemens AG 2023
//
// SPDX-License-Identifier: MIT

import type { IpAddress } from './address'
import { isContainer, ProjectFlavors } from './containee'
import { GHOSTWIRE_LABEL_ROOT } from './model'
import { firstContainee, type NetworkNamespace, netnsName } from './netns'
import type { PortUser } from './ports'

/**
 * The network interfaces of a network namespace are keyed by their so-called
 * "index" numbers, from 1 onwards.
 */
export type NetworkInterfaces = { [key: number]: NetworkInterface }

/**
 * Information about a particular network interface in some network namespace.
 */
export interface NetworkInterface {
    netns: NetworkNamespace /** network namespace we belong to. */
    name: string /** name of network interface. */
    /**
     * either the Linux kernel network interface alias or, overriding it, the
     * name of a container engine-managed network.
     *
     * @deprecated use ifalias for the Linux kernel network interface alias and
     * nifContainerNetworkName() for the container engine network name instead.
     */
    alias?: string
    ifalias?: string /** Linux kernel network interface alias, if any. */
    altnames?: string[] /** alternate names of this interface, if any. */
    index: number /** nif index within network namespace. */
    /**
     * kind of (virtual) network interface, or "" if this is a loopback
     * interface or a hardware interface. Check isPhysical to differentiate
     * loopback interfaces from hardware interfaces. For some historical
     * reason, Linux doesn't deem loopback interfaces to be virtual interface
     * and doesn't give it its own kind.
     */
    kind: string
    operstate: OperationalState /** operational state of network interface. */
    /** true if not a virtual interface, but has (maybe virtual) hardware attached. */
    isPhysical: boolean
    isLoopback: boolean /** true if IFF_LOOPBACK is set. */
    driverinfo: NifDriverInfo
    isPromiscuous: boolean /** true if in promiscuous mode. */
    sriovrole: SRIOVRole /** SR-IOV role PF or VF, if applicable. */

    /** nif labels, if any. */
    labels: { [key: string]: string }

    macvlans?: NetworkInterface[] /* attached macvlan interface(s) */
    ipvlans?: NetworkInterface[] /* attached ipvlan interface(s) */
    slaves?: NetworkInterface[]
    overlays?: NetworkInterface[]

    pf?: NetworkInterface /** if a VF where we found its PF */
    master?: NetworkInterface /** if enslaved, the bridge interface */
    macvlan?: NetworkInterface /** if macvlan this is our "master" interface */
    ipvlan?: NetworkInterface /** if ipvlan this is our "master" interface */
    peer?: NetworkInterface /** veth or netkit peer network interface */
    underlay?: NetworkInterface /** vxlan underlay network interface */

    addresses: IpAddress[] /** IP addresses assigned to this network interface */

    tuntapDetails?: TunTapDetails
    vxlanDetails?: VxlanDetails
    vlanDetails?: VlanDetails
    netkitDetails?: NetkitDetails
}

export interface NifDriverInfo {
    driver: string
    version?: string
    fwversion?: string
    businfo?: string
    eromversion?: string
}

/**
 * Type guard for `NetworkInterface` objects. Returns true only if the given
 * object is a network interface object, otherwise false.
 *
 * @param nif network interface object to be type-guarded.
 */
export const isNetworkInterface = (nif: unknown): nif is NetworkInterface => {
    return (nif as NetworkInterface)?.netns !== undefined
        && (nif as NetworkInterface)?.index !== undefined
}

export const TapTunMode = {
    TAP: 'tap',
    TUN: 'tun',
} as const

export type TapTunMode = (typeof TapTunMode)[keyof typeof TapTunMode]


export type TapTunProcessor = PortUser

export interface TunTapDetails {
    mode: TapTunMode /** "tap" or "tun" */
    processors: TapTunProcessor[] /** processes serving this TAP/TUN */
}

export interface VxlanDetails {
    vid: number
    arpProxy: boolean
    /** remote unicast or multicast group IP address, if any. */
    remote?: string
    /** destination UDP port. */
    remotePort: number
    /** local source IP address, if any. */
    source?: string
    /** source UDP port range; 0 when using the kernel's default range. */
    sourcePortLow: number
    sourcePortHigh: number
}

export interface VlanDetails {
    vid: number
    vlanProtocol: number,
}

export interface NetkitDetails {
    mode: string /** "L2" or "L3" */
    policy: string /** "forward" or "blackhole" */
    peerPolicy?: string /** not present in single-device mode */
    primary: boolean
    single: boolean /** single-device mode without any peer */
}

/**
 * The SR-IOV roles apply only to PCI network interfaces with SR-IOV
 * functionality enabled. To ease handling, None represents both non-SR-IOV
 * network interfaces as well as network interfaces on which SR-IOV is disabled.
 */
export const SRIOVRole = {
    None: 0,
    PF: 1,
    VF: 2,
} as const

export type SRIOVRole = (typeof SRIOVRole)[keyof typeof SRIOVRole]

/**
 * The operational states of network interfaces as reported via RTNETLINK and
 * passed on by Ghostwire. Please note that some operational states are not used
 * by Linux kernels, such as Dormant, Testing, and NotPresent.
 */
export const OperationalState = {
    Unknown: 'UNKNOWN', /** unknown is considered to be "running", like "up". */
    NotPresent: 'NOTPRESENT',
    Down: 'DOWN',
    Up: 'UP', /** considered to be "running", like "unknown". */
    LowerLayerDown: 'LOWERLAYERDOWN',
    Dormant: 'DORMANT',
    Testing: 'TESTING'
} as const

export type OperationalState = (typeof OperationalState)[keyof typeof OperationalState]

/**
 * Returns true, if the specified network interface is operational in some
 * sense: that is, beyond being up, it might be in an unknown state which is
 * also considered to be operational.
 *
 * @param nif network interface object
 */
export const isOperational = (nif: NetworkInterface) => (
    !([
        OperationalState.Down,
        OperationalState.NotPresent,
        OperationalState.Testing
    ] as OperationalState[]).includes(nif.operstate)
)

/**
 * Sort order function for sorting network interfaces by name, with the
 * exception of "lo" loopback interfaces always getting sorted first.
 *
 * @param nifA first network interface object.
 * @param nifB second network interface object.
 *
 * @returns -1 if nifA comes before nifB, 1 if nifA comes after nifB, and 0 if
 * nifA and nifB have equal names.
 */
export const orderNifByName = (nifA: NetworkInterface, nifB: NetworkInterface) => (
    (nifA.name === 'lo' && -1) ||
    (nifB.name === 'lo' && 1) ||
    nifA.name.localeCompare(nifB.name)
)

/**
 * Sort order function for sorting network interfaces not only by their names,
 * but then also by the containee names housing the interfaces. In case of
 * multiple containees for a network interface only the lexicographically
 * first will be used (with the exception of the initial namespace containee
 * initwhatever being always first).
 *
 * Please note that this sort order function does not handle the 'lo' loopback
 * interfaces differently from any other network interface name, opposed to
 * what `orderNifByName` does.
 *
 * @param nifA first network interface object.
 * @param nifB second network interface object.
 */
export const orderNifByNameAndContainee = (nifA: NetworkInterface, nifB: NetworkInterface) => {
    const d = nifA.name.localeCompare(nifB.name)
    if (d !== 0) {
        return d
    }
    const containeeA = firstContainee(nifA.netns)
    const containeeB = firstContainee(nifB.netns)
    return containeeA.name.localeCompare(containeeB.name)
}

/**
 * Returns a stable (DOM element) identifier for a given network interface. This
 * function is forgiving in view of incomplete or null network interface objects
 * in that it still returns an identifier under such conditions, albeit that
 * identifier might not be too useful.
 *
 * @param nif network interface object.
 */
export const nifId = (nif: NetworkInterface) =>
    `nif-${nif && nif.netns && nif.netns.netnsid}-${nif && nif.name}`

/**
 * Returns the name of the container engine-managed network (such as a Docker,
 * nerdctl, or podman network) a network interface belongs to, as labelled by
 * Ghostwire's network decorators; otherwise, returns undefined.
 *
 * @param nif network interface object.
 */
export const nifContainerNetworkName = (nif: NetworkInterface): string | undefined =>
    nif.labels?.[GHOSTWIRE_LABEL_ROOT + 'network/name'] || undefined

/**
 * Returns the alias name to display for a network interface: the name of its
 * container engine-managed network, if any, otherwise its Linux kernel network
 * interface alias, if any; otherwise, returns undefined.
 *
 * @param nif network interface object.
 */
export const nifDisplayAlias = (nif: NetworkInterface): string | undefined =>
    nifContainerNetworkName(nif) || nif.ifalias || undefined

/**
 * name of the Industrial Edge container network connecting the apps with the
 * reverse proxy of the Industrial Edge runtime.
 */
export const PROXY_REDIRECT_NETWORK = 'proxy-redirect'

/**
 * Returns true if the network interface belongs to the Industrial Edge
 * "proxy-redirect" network: either it is the network's bridge, a port of this
 * bridge, or the peer of such a port, such as the network interface of an app
 * container connected to the "proxy-redirect" network.
 *
 * @param nif network interface object.
 */
export const isProxyRedirectNif = (nif: NetworkInterface) =>
    [nif, nif.master, nif.peer?.master].some(
        n => !!n && nifContainerNetworkName(n) === PROXY_REDIRECT_NETWORK)

const aliasSuffix = (nif: NetworkInterface) => {
    const alias = nifDisplayAlias(nif)
    return alias ? ` (~${alias})` : ''
}

/**
 * Returns a description of the other end of a veth or netkit network
 * interface, that is, its peer network interface: the peer's name and alias,
 * the bridge it is a port of, the network namespace it is in, and the composer
 * project or Industrial Edge app of the container in this network namespace,
 * such as "eth0 in mock_bar_1 of compose project mock". Returns undefined if
 * the network interface has no peer.
 *
 * @param nif network interface object.
 */
export const nifPeerDescription = (nif: NetworkInterface) => {
    const peer = nif.peer
    if (!peer) {
        return undefined
    }
    let description = peer.name + aliasSuffix(peer)
    if (peer.operstate === OperationalState.Down) {
        description += ' (down)'
    }
    if (peer.master?.kind === 'bridge') {
        description += ` on bridge ${peer.master.name}${aliasSuffix(peer.master)}`
    }
    if (peer.netns === nif.netns) {
        return description + ' in the same network namespace'
    }
    description += ` in ${netnsName(peer.netns)}`
    const containee = firstContainee(peer.netns)
    const project = isContainer(containee) ? containee.project : undefined
    if (project) {
        const title = project.containers[0]?.labels[GHOSTWIRE_LABEL_ROOT + 'ieapp/title']
        description += project.flavor === ProjectFlavors.IEAPP
            ? ` of app ${project.name}${title ? ` (${title})` : ''}`
            : ` of compose project ${project.name}`
    }
    return description
}

const nifKindDescriptions: { [key: string]: string } = {
    'hw': '(virtual) hardware',
    'pf': 'SR-IOV PF hardware',
    'vf': 'SR-IOV VF hardware',

    'lo': 'loopback',

    'bridge': 'virtual bridge',
    'dummy': 'all packets swallowing dummy',
    'ipvlan': 'IPVLAN',
    'macvlan': 'MACVLAN',
    'netkit': 'BPF-programmable netkit',
    'tap': 'layer 2 TAP',
    'tun': 'layer 3 TUNnel',
    'veth': 'virtual peer-to-peer Ethernet',
    'vlan': 'virtual LAN',
    'vxlan': 'VXLAN overlay',
}

/**
 * Returns a short description of the kind of a network interface, such as
 * "virtual peer-to-peer Ethernet" for a veth network interface, or an empty
 * string for kinds without a description.
 *
 * @param nif network interface object.
 */
export const nifKindDescription = (nif: NetworkInterface) => nifKindDescriptions[
    (nif.kind === 'tuntap' && nif.tuntapDetails?.mode)
    || nif.kind
    || (nif.sriovrole === SRIOVRole.PF && 'pf')
    || (nif.sriovrole === SRIOVRole.VF && 'vf')
    || (nif.isPhysical && 'hw')
    || (nif.name === 'lo' && 'lo')
    || ''
] ?? ''
