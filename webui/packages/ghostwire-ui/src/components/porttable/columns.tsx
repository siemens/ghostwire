// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import styled from '@emotion/styled'

import {
    type AddressFamilySet, containeeDisplayName, type ForwardedPort, type IpAddress, isContainer,
    type NetworkNamespace, orderAddresses, type PortUser,
} from '../../models/gw'
import type { SortableColumn } from '../compacttable'
import { ProcessInfo } from '../processinfo'
import { command } from '../procdetails'

import { ServingContainees } from './ServingContainees'


export interface PortTableProps {
    /** network namespace with the ports to show. */
    netns: NetworkNamespace
    /**
     * the IP address family/families to show (filter *through*, as opposed to
     * filtering *out*). If left undefined, then it defaults to showing both
     * IPv4 and IPv6.
     */
    families?: AddressFamilySet
    /** hide table completely if empty (after filtering) */
    hideEmpty?: boolean
    /**
     * labels the groups as apps, as on Industrial Edge devices; defaults to
     * whether the current discovery is of an Industrial Edge device.
     */
    industrialEdge?: boolean
}

/**
 * A row of a port table shows a port together with one of its users, as
 * multiple users (processes) can share the same port.
 */
export interface PortRow<Port> {
    port: Port
    /** user of the port; undefined for ports without any known users. */
    user?: PortUser
    /** unique row key. */
    key: string
}

export type PortColumn<Port> = SortableColumn<PortRow<Port>>

export const portRowKey = (row: PortRow<unknown>) => row.key

/**
 * Returns the port table rows of the specified ports, with a row per port
 * user, keyed by the specified port key and the PIDs of the users. Ports
 * without any known users get a single row without a user if `keepUserless`
 * is set, and otherwise no rows.
 */
export const portRows = <Port extends { users: PortUser[] }>(
    ports: readonly Port[],
    portKey: (port: Port) => string,
    { keepUserless = false } = {},
): PortRow<Port>[] => {
    // The same process might use the same port multiple times, such as through
    // multiple sockets, so number any duplicate keys.
    const keyCounts = new Map<string, number>()
    return ports.flatMap(port => {
        const users = port.users.length || !keepUserless ? port.users : [undefined]
        return users.map(user => {
            const key = `${portKey(port)}-${user?.pid ?? 0}`
            const count = keyCounts.get(key) ?? 0
            keyCounts.set(key, count + 1)
            return { port, user, key: count ? `${key}-${count}` : key }
        })
    })
}

/**
 * An open port accepting traffic, which might get forwarded elsewhere; only
 * forwarded ports have forwarding details.
 */
export type OpenPort = Pick<ForwardedPort, 'protocol' | 'address' | 'port' | 'servicename' | 'netns' | 'users'>
    & Partial<Pick<ForwardedPort, 'forwardedAddress' | 'forwardedPort' | 'forwardedServicename'>>

/** Identifies an open port by its protocol, address, and port. */
export const openPortId = (protocol: string, address: IpAddress, port: number) =>
    `${protocol}-${address.address}-${port}`

export const openPortKey = (port: OpenPort) => openPortId(port.protocol, port.address, port.port)
    + (port.forwardedAddress ? `-${port.forwardedAddress.address}-${port.forwardedPort}` : '')

// Orders missing values first, and otherwise in the specified order.
const missingFirst = <T,>(order: (a: T, b: T) => number) => (a: T | undefined, b: T | undefined) =>
    a === undefined || b === undefined ? Number(a !== undefined) - Number(b !== undefined) : order(a, b)

const orderOptionalAddresses = missingFirst(orderAddresses)
const orderOptionalPorts = missingFirst((a: number, b: number) => a - b)
const orderOptionalStrings = missingFirst((a: string, b: string) => a.localeCompare(b))

const AddressCell = styled('td')(({ theme }) => ({
    fontFamily: theme.typography.fontFamilyMono,
}))

const PortCell = styled('td')(({ theme }) => ({
    textAlign: 'end',
    fontFamily: theme.typography.fontFamilyMono,
}))

export const protocolColumn = <Port extends { protocol: string }>(): PortColumn<Port> => ({
    id: 'proto',
    label: 'Proto',
    compare: (rowA, rowB) => rowA.port.protocol.localeCompare(rowB.port.protocol),
    render: row => row.port.protocol.toUpperCase(),
})

/**
 * Returns a column with the specified addresses of the ports, optionally
 * showing them only for some ports, yet still sorting by them.
 */
export const addressColumn = <Port,>(
    id: string,
    label: string,
    address: (port: Port) => IpAddress | undefined,
    shown: (port: Port) => boolean = () => true,
): PortColumn<Port> => ({
    id,
    label,
    compare: (rowA, rowB) => orderOptionalAddresses(address(rowA.port), address(rowB.port)),
    render: row => shown(row.port) ? address(row.port)?.address : '',
    Cell: AddressCell,
})

export const portColumn = <Port,>(
    id: string,
    label: string,
    portNumber: (port: Port) => number | undefined,
): PortColumn<Port> => ({
    id,
    label,
    compare: (rowA, rowB) => orderOptionalPorts(portNumber(rowA.port), portNumber(rowB.port)),
    render: row => {
        const value = portNumber(row.port)
        return value === undefined ? '' : `:${value}`
    },
    Cell: PortCell,
})

export const serviceColumn = <Port,>(
    id: string,
    label: string,
    service: (port: Port) => string | undefined,
): PortColumn<Port> => ({
    id,
    label,
    compare: (rowA, rowB) => orderOptionalStrings(service(rowA.port) || undefined, service(rowB.port) || undefined),
    render: row => service(row.port),
})

// Returns the name of a port user consisting of the pod, containee, command,
// and PID, for sorting; ports without known users have an empty user name.
const userName = (user?: PortUser) => {
    if (!user) {
        return ''
    }
    const components = []
    const containee = user.containee
    if (containee) {
        if (isContainer(containee) && containee.pod) {
            components.push(containee.pod.name)
        }
        components.push(containeeDisplayName(containee))
    }
    components.push(command(user.cmdline), user.pid.toString())
    return components.join('/')
}

/**
 * Returns the column with the users of the ports, that is, their processes
 * with their groups and containers. For ports without any known users, the
 * column shows the containees of the network namespace serving the port
 * instead, if known. With `industrialEdge` set, the column labels the groups
 * as apps, as on Industrial Edge devices the composer projects are the apps.
 */
export const userColumn = <Port,>(
    servingNetns: (port: Port) => NetworkNamespace | undefined = () => undefined,
    industrialEdge = false,
): PortColumn<Port> => ({
    id: 'user',
    label: `${industrialEdge ? 'App' : 'Group'} · Container · Process`,
    compare: (rowA, rowB) => userName(rowA.user).localeCompare(userName(rowB.user)),
    render: row => row.user
        ? <ProcessInfo cmdline={row.user.cmdline} containee={row.user.containee} pid={row.user.pid} />
        : <ServingContainees netns={servingNetns(row.port)} />,
})

/**
 * Returns a function returning the port table columns built by the specified
 * function, either labelling the groups as apps, as on Industrial Edge
 * devices, or not. It builds both variants only once, so that tables don't
 * get new column objects upon each render.
 */
export const portColumnVariants = <Port,>(columns: (industrialEdge: boolean) => PortColumn<Port>[]) => {
    const groupColumns = columns(false)
    const appColumns = columns(true)
    return (industrialEdge: boolean) => industrialEdge ? appColumns : groupColumns
}

/**
 * Returns the columns of tables with open ports that might get forwarded,
 * labelling the groups as apps if `industrialEdge` is set.
 */
export const openPortColumns = portColumnVariants<OpenPort>(industrialEdge => [
    protocolColumn(),
    addressColumn('address', 'Address', port => port.address),
    portColumn('port', 'Port', port => port.port),
    serviceColumn('service', 'Service', port => port.servicename),
    addressColumn('forwardedaddress', 'Forwarded to', port => port.forwardedAddress),
    portColumn('forwardedport', 'Port', port => port.forwardedPort),
    serviceColumn('forwardedservice', 'Service', port => port.forwardedServicename),
    userColumn(port => port.netns, industrialEdge),
])
