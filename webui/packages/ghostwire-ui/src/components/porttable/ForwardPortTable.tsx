// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { useMemo } from 'react'

import { dualStack } from '../../models/gw'
import { SortableTable } from '../compacttable'
import { useIndustrialEdgeDevice } from '../discovery'

import { openPortColumns, openPortKey, portRowKey, portRows, type PortTableProps } from './columns'


// Orders by original port and address, then by the address forwarded to,
// protocol, and finally by the port forwarded to.
const defaultOrder = ['port', 'address', 'forwardedaddress', 'proto', 'forwardedport']

/**
 * Component `ForwardPortTable` renders a table with details about the
 * forwarded ports used in a specific network namespace.
 */
export const ForwardPortTable = ({ netns, families = dualStack, hideEmpty, industrialEdge }: PortTableProps) => {
    const onIED = useIndustrialEdgeDevice()
    const rows = useMemo(() => portRows(
        netns.forwardedPorts.filter(port => families.includes(port.address.family)),
        openPortKey,
        // still show forwarded ports where it is unknown who serves them.
        { keepUserless: true },
    ), [netns, families])

    return rows.length || !hideEmpty
        ? <SortableTable columns={openPortColumns(industrialEdge ?? onIED)} rows={rows} rowKey={portRowKey}
            defaultOrder={defaultOrder} />
        : null
}
