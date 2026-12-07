import JSBI from 'jsbi'
import { AddressFamily, type Busybox, type Container, ContainerState, type DNSSettings, type HostAddressBinding, type IpAddress, type IpRoute, type NetworkInterface, type NetworkNamespace, OperationalState, type Pod, type PortUser, type Process, RouteType, type Sandbox, SRIOVRole, type TransportPort } from '../../models/gw'
import type { ForwardedPort } from '../../models/gw/forwardedports'

// Mock data needed here solely for illustrational purposes, to explain
// Ghostwire's display to unsuspecting users.
export const standaloneBox: Busybox = {
    name: 'init (1)',
    turtleNamespace: '',
    netns: null as unknown as NetworkNamespace, // set below
    ealdorman: {} as Process,
    leaders: [],
    dns: null as unknown as DNSSettings,
}

export const containerBoxProcess: Process = {
    cmdline: ['/bin/fool', '--worlddomination'],
    name: 'fool',
    pid: 12345,
    pidnsid: 40961234,
    capbnd: JSBI.BigInt(0),
    affinity: null,
    policy: null,
    priority: null,
    nice: null,
}

export const containerBox: Container = {
    name: 'Morbid_Moby_1',
    turtleNamespace: '',
    netns: null as unknown as NetworkNamespace, // set below
    ealdorman: containerBoxProcess,
    leaders: [containerBoxProcess],
    flavor: 'docker',
    engineType: 'docker',
    id: '1234567890',
    state: ContainerState.Running,
    attrs: {},
    labels: {
        foo: 'bar',
        bar: 'baz',
    },
    dns: {
        etcDomainname: 'edge.venture',
        etcHostname: 'morbidmoby',
        utsHostname: 'morbidmoby',
        etcHosts: [
            {name: 'moby', address: {
                family: AddressFamily.IPv4,
                address: '198.51.100.5',
                prefixlen: 32,
            }} as HostAddressBinding,
        ],
        nameservers: [{
            family: AddressFamily.IPv4,
            address: '8.8.8.8',
            prefixlen: 32,
        } as IpAddress, {
            family: AddressFamily.IPv6,
            address: '2001:db8:f00d:cafe::b10c:e',
            prefixlen: 128,
        } as IpAddress],
        searchlist: ['here.org', 'there.com'],
    },
}

export const boundBox: Sandbox = {
    name: '1234567890',
    turtleNamespace: '',
    netns: null as unknown as NetworkNamespace,
}

export const initNetns: NetworkNamespace = {
    containers: [standaloneBox],
    isInitial: true,
    netnsid: 42,
    nifs: {},
    routes: [],
    transportPorts: [],
    forwardedPorts: [],
    pods: [],
}

standaloneBox.netns = initNetns

// Returns a stand-alone process containee attached to a non-initial network
// namespace, with its name in the "comm(PID)" format of the discovery service.
const standaloneProcess = (comm: string, pid: number, cmdline: string): Busybox => {
    const proc: Process = {
        ...containerBoxProcess,
        name: `${comm}(${pid})`,
        pid,
        cmdline: cmdline.split(' '),
    }
    return { ...standaloneBox, name: proc.name, netns: processNetns, ealdorman: proc, leaders: [proc] }
}

/** network namespace with stand-alone processes, see below. */
export const processNetns: NetworkNamespace = {
    ...initNetns,
    containers: [],
    isInitial: false,
    netnsid: 4711,
}

/** same-named stand-alone processes, such as the shells in a devcontainer. */
export const shellBoxes: Busybox[] = [
    standaloneProcess('bash', 2203, '/bin/bash --init-file /vscode/shellIntegration-bash.sh'),
    standaloneProcess('bash', 2711, '-bash'),
    standaloneProcess('bash', 2735, '/bin/bash'),
]

/** a stand-alone process whose command name differs from its program name. */
export const nodeBox = standaloneProcess('MainThread', 1395, '/vscode/vscode-server/bin/node /vscode/out/server-main.js')

processNetns.containers = [...shellBoxes, nodeBox]

export const morbidNetns: NetworkNamespace = {
    containers: [containerBox],
    isInitial: true,
    netnsid: 12345678,
    nifs: {},
    routes: [],
    transportPorts: [
        /*
        {
            state: 'listening',
        } as TransportPort,
        */
    ],
    forwardedPorts: [],
    pods: [],
}

containerBox.netns = morbidNetns

export const veth1Nif: NetworkInterface = {
    name: 'veth123456',
    netns: initNetns,
    index: 1,
    kind: 'veth',
    operstate: OperationalState.Up,
    isPhysical: false,
    isLoopback: false,
    isPromiscuous: false,
    sriovrole: SRIOVRole.None,
    addresses: [{
        family: AddressFamily.IPv4,
        address: '203.0.113.4',
        prefixlen: 32,
    } as IpAddress],
    peer: undefined,
    labels: {},
    driverinfo: { driver: 'veth' },
}

initNetns.nifs['1'] = veth1Nif

export const veth2Nif: NetworkInterface = {
    name: 'eth0',
    netns: morbidNetns,
    index: 1,
    kind: 'veth',
    operstate: OperationalState.Up,
    isPhysical: false,
    isLoopback: false,
    isPromiscuous: false,
    sriovrole: SRIOVRole.None,
    addresses: [{
        family: AddressFamily.IPv4,
        address: '198.51.100.5',
        prefixlen: 32,
    } as IpAddress],
    peer: veth1Nif,
    labels: {},
    driverinfo: { driver: 'veth' },
}

veth1Nif.peer = veth2Nif
morbidNetns.nifs['1'] = veth2Nif

export const podBox: Container = {
    ...containerBox,
    name: 'k8s_zordid_moby_mm_1',
}

export const pod: Pod = {
    name: 'zordid/moby',
    flavor: 'pod',
    containers: [podBox],
}

podBox.pod = pod

export const eth0: NetworkInterface = {
    name: 'eth0',
    netns: initNetns,
    index: 666,
    kind: '',
    operstate: OperationalState.Up,
    isPhysical: true,
    isLoopback: false,
    isPromiscuous: false,
    sriovrole: SRIOVRole.None,
    addresses: [{
        family: AddressFamily.IPv4,
        address: '203.0.113.4',
        prefixlen: 32,
    } as IpAddress],
    labels: {},
    driverinfo: { driver: 'e1000' },
}

// Returns an IP address object for the specified IPv4 or IPv6 address.
const ip = (address: string) => {
    const family = address.includes(':') ? AddressFamily.IPv6 : AddressFamily.IPv4
    return { address, family, prefixlen: family === AddressFamily.IPv6 ? 128 : 32 } as IpAddress
}

const sshd: PortUser = { pid: 812, cmdline: ['/usr/sbin/sshd', '-D'], containee: standaloneBox }
const resolved: PortUser = { pid: 527, cmdline: ['/lib/systemd/systemd-resolved'], containee: standaloneBox }
const fool: PortUser = { pid: containerBoxProcess.pid, cmdline: containerBoxProcess.cmdline, containee: containerBox }

// Returns a listening (or open UDP) transport port of a host process.
const listening = (protocol: string, address: string, port: number, servicename: string, user: PortUser): TransportPort => ({
    state: protocol === 'udp' ? 'unconnected' : 'listening',
    macroState: protocol === 'udp' ? 'unconnected' : 'listening',
    protocol,
    localAddress: ip(address),
    localPort: port,
    localServicename: servicename,
    remoteAddress: ip(address.includes(':') ? '::' : '0.0.0.0'),
    remotePort: 0,
    v4mapped: false,
    users: [user],
})

// Returns a port forwarded from the host into the container of morbidNetns.
const forwarded = (address: string, port: number): ForwardedPort => ({
    protocol: 'tcp',
    address: ip(address),
    port,
    forwardedAddress: ip('172.17.0.2'),
    forwardedPort: 80,
    forwardedServicename: 'http',
    netns: morbidNetns,
    users: [fool],
})

/**
 * The host's network namespace with open and forwarding ports: SSH and DNS
 * served by host processes, and an HTTP port forwarded into a container.
 */
export const hostPortsNetns: NetworkNamespace = {
    ...initNetns,
    transportPorts: [
        listening('tcp', '0.0.0.0', 22, 'ssh', sshd),
        listening('tcp', '::', 22, 'ssh', sshd),
        listening('udp', '127.0.0.53', 53, 'domain', resolved),
    ],
    forwardedPorts: [
        forwarded('0.0.0.0', 8080),
        forwarded('::', 8080),
    ],
}

const gostwireProcess: Process = {
    ...containerBoxProcess,
    name: 'gostwire',
    pid: 2903,
    cmdline: ['/gostwire', '--http', '[::]:5000'],
}

/** the container of a Ghostwire service, attached to a custom Docker network. */
export const ghostwireBox: Container = {
    ...containerBox,
    name: 'ghostwire-gostwire-1',
    id: '5c0ffee5ca7',
    ealdorman: gostwireProcess,
    leaders: [gostwireProcess],
    labels: {},
    netns: null as unknown as NetworkNamespace, // set below
}

const gostwire: PortUser = { pid: gostwireProcess.pid, cmdline: gostwireProcess.cmdline, containee: ghostwireBox }

// Docker's embedded DNS server, which is part of the Docker daemon process
// running in the host, opens its ports in the IP stacks of containers attached
// to custom Docker networks.
const dockerd: PortUser = {
    pid: 1480,
    cmdline: ['/usr/bin/dockerd', '-H', 'fd://', '--containerd=/run/containerd/containerd.sock'],
    containee: standaloneBox,
}
const dnsTCPPort = 44155
const dnsUDPPort = 35147

// Returns a transport port in the specified (macro) state, local and remote
// address and port, used by the specified process.
const transportPort = (
    protocol: string, state: string,
    [localAddress, localPort]: [string, number], [remoteAddress, remotePort]: [string, number],
    user: PortUser, v4mapped = false,
): TransportPort => ({
    state,
    macroState: state,
    protocol,
    localAddress: ip(localAddress),
    localPort,
    remoteAddress: ip(remoteAddress),
    remotePort,
    v4mapped,
    users: [user],
})

/**
 * The IP stack of a Ghostwire service container: the service listens on its
 * IPv6 socket, which also handles IPv4, serving a browser connection, and the
 * Docker daemon serves DNS to the container, forwarding DNS port 53 to its own
 * ports. The container is attached to a custom Docker network, with the usual
 * routes.
 */
export const ghostwireNetns: NetworkNamespace = {
    ...initNetns,
    containers: [ghostwireBox],
    isInitial: false,
    netnsid: 4026532990,
    nifs: {}, // set below
    transportPorts: [
        transportPort('tcp', 'listening', ['::', 5000], ['::', 0], gostwire),
        transportPort('tcp', 'listening', ['0.0.0.0', 5000], ['0.0.0.0', 0], gostwire, true),
        transportPort('tcp', 'connected', ['172.18.0.2', 5000], ['172.18.0.1', 52642], gostwire, true),
        transportPort('tcp', 'listening', ['127.0.0.11', dnsTCPPort], ['0.0.0.0', 0], dockerd),
        transportPort('udp', 'listening', ['127.0.0.11', dnsUDPPort], ['0.0.0.0', 0], dockerd),
    ],
}

// Returns Docker's forwarding of DNS port 53 in the Ghostwire service container
// to the specified port of Docker's embedded DNS server.
const dnsForwarded = (protocol: string, port: number): ForwardedPort => ({
    protocol,
    address: ip('127.0.0.11'),
    port: 53,
    servicename: 'domain',
    forwardedAddress: ip('127.0.0.11'),
    forwardedPort: port,
    netns: ghostwireNetns,
    users: [dockerd],
})

ghostwireNetns.forwardedPorts = [
    dnsForwarded('tcp', dnsTCPPort),
    dnsForwarded('udp', dnsUDPPort),
]
ghostwireBox.netns = ghostwireNetns

// The container end of the veth pair connecting the Ghostwire service container
// to its custom Docker network.
const ghostwireEth0: NetworkInterface = {
    name: 'eth0',
    netns: ghostwireNetns,
    index: 2,
    kind: 'veth',
    operstate: OperationalState.Up,
    isPhysical: false,
    isLoopback: false,
    isPromiscuous: false,
    sriovrole: SRIOVRole.None,
    addresses: [{ ...ip('172.18.0.2'), prefixlen: 16 }],
    labels: {},
    driverinfo: { driver: 'veth' },
}

ghostwireNetns.nifs[ghostwireEth0.index] = ghostwireEth0

// Returns an IPv4 route of the Ghostwire service container, going out via its
// eth0 network interface, optionally via the specified next hop (gateway).
const ghostwireRoute = (destination: string, prefixlen: number, nexthop?: string): IpRoute => ({
    type: RouteType.Unicast,
    family: AddressFamily.IPv4,
    destination,
    prefixlen,
    index: ghostwireEth0.index,
    nif: ghostwireEth0,
    ...(nexthop && { nexthop }),
    preference: '00',
    priority: 0,
    table: 254, // main
})

ghostwireNetns.routes = [
    ghostwireRoute('0.0.0.0', 0, '172.18.0.1'),
    ghostwireRoute('172.18.0.0', 16),
]
