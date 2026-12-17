// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { useMemo } from 'react'

import { type AddressFamilySet, dualStack, type NetworkNamespace } from '../../models/gw'
import { SortableTable } from '../compacttable'
import { useIndustrialEdgeDevice } from '../discovery'

import {
    type OpenPort, openPortColumns, openPortId, openPortKey, portRowKey, portRows, type PortTableProps,
} from './columns'


// Orders by port, address, and finally protocol.
const defaultOrder = ['port', 'address', 'proto']

/**
 * Returns the forwarded ports as well as the listening TCP and open UDP ports
 * of the specified network namespace, where any not forwarded transport ports
 * with the same protocol, address, and port make up a single open port.
 */
const openPorts = (netns: NetworkNamespace, families: AddressFamilySet) => {
    const forwardedPorts = netns.forwardedPorts.filter(port => families.includes(port.address.family))
    const forwardedIds = new Set(forwardedPorts.map(port => openPortId(port.protocol, port.address, port.port)))
    const unforwarded = new Map<string, OpenPort>()
    netns.transportPorts
        .filter(port => families.includes(port.localAddress.family)
            && (port.protocol === 'udp' || port.macroState === 'listening'))
        .forEach(port => {
            const id = openPortId(port.protocol, port.localAddress, port.localPort)
            if (forwardedIds.has(id)) {
                return
            }
            const openPort = unforwarded.get(id) ?? {
                protocol: port.protocol,
                address: port.localAddress,
                port: port.localPort,
                servicename: port.localServicename,
                netns,
                users: [],
            }
            openPort.users.push(...port.users.filter(user => !openPort.users.some(known => known.pid === user.pid)))
            unforwarded.set(id, openPort)
        })
    return [...forwardedPorts, ...[...unforwarded.values()].filter(port => port.users.length)]
}

/**
 * Component `OpenPortTable` renders a table with details about the forwarded
 * and "open" (listening TCP respectively open UDP) ports used in a specific
 * network namespace.
 */
export const OpenPortTable = ({ netns, families = dualStack, hideEmpty, industrialEdge }: PortTableProps) => {
    const onIED = useIndustrialEdgeDevice()
    const rows = useMemo(() => portRows(
        openPorts(netns, families),
        openPortKey,
        // still show forwarded ports where it is unknown who serves them.
        { keepUserless: true },
    ), [netns, families])

    return rows.length || !hideEmpty
        ? <SortableTable columns={openPortColumns(industrialEdge ?? onIED)} rows={rows} rowKey={portRowKey}
            defaultOrder={defaultOrder} />
        : null
}
