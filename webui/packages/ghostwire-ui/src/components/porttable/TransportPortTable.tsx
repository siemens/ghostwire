// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { useMemo } from 'react'

import { ListeningIcon } from '../../icons/Listening'
import { ConnectedIcon } from '../../icons/portstates/Connected'
import { dualStack, orderByState, type TransportPort } from '../../models/gw'
import { SortableTable } from '../compacttable'
import { useIndustrialEdgeDevice } from '../discovery'

import {
    addressColumn, portColumn, portColumnVariants, portRowKey, portRows, type PortTableProps,
    protocolColumn, serviceColumn, userColumn,
} from './columns'


const columns = portColumnVariants<TransportPort>(industrialEdge => [
    {
        id: 'state',
        label: 'St',
        compare: (rowA, rowB) => orderByState(rowA.port, rowB.port),
        render: row => row.port.macroState === 'connected'
            ? <ConnectedIcon fontSize="inherit" />
            : <ListeningIcon fontSize="inherit" />,
    },
    protocolColumn(),
    {
        id: 'socket',
        label: 'Socket',
        compare: (rowA, rowB) => Number(!!rowA.port.v4mapped) - Number(!!rowB.port.v4mapped),
        render: row => row.port.v4mapped ? 'IPv6' : '',
    },
    addressColumn('localaddress', 'Address', port => port.localAddress),
    portColumn('localport', 'Port', port => port.localPort),
    serviceColumn('localservice', 'Service', port => port.localServicename),
    // listening and unconnected ports have no remote endpoints to show.
    addressColumn('remoteaddress', 'Remote', port => port.remoteAddress, port => !!port.remotePort),
    portColumn('remoteport', 'Port', port => port.remotePort || undefined),
    serviceColumn('remoteservice', 'Service', port => port.remoteServicename),
    userColumn(undefined, industrialEdge),
])

// Orders by local port, protocol, and state, showing listening ports before
// connected ports, then by local address, remote address, and remote port.
const defaultOrder = ['localport', 'proto', 'state', 'localaddress', 'remoteaddress', 'remoteport']

const transportPortKey = (port: TransportPort) =>
    `${port.protocol}-${port.macroState}-${port.localAddress.address}-${port.localPort}`
    + `-${port.remoteAddress.address}-${port.remotePort}`

/**
 * Component `TransportPortTable` renders a table with details about the
 * transport-layer ports used in a specific network namespace.
 *
 * This component's name on purpose stutters to such an extreme extend that it
 * will end the Go-phers' world domination by making them cry endlessly.
 */
export const TransportPortTable = ({ netns, families = dualStack, hideEmpty, industrialEdge }: PortTableProps) => {
    const onIED = useIndustrialEdgeDevice()
    const rows = useMemo(() => portRows(
        netns.transportPorts.filter(port => families.includes(port.localAddress.family)),
        transportPortKey,
    ), [netns, families])

    return rows.length || !hideEmpty
        ? <SortableTable columns={columns(industrialEdge ?? onIED)} rows={rows} rowKey={portRowKey}
            defaultOrder={defaultOrder} />
        : null
}
