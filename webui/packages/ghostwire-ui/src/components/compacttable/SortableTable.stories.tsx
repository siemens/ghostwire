// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import { type SortableColumn, SortableTable } from './SortableTable'

interface Port {
    proto: string
    port: number
    service: string
}

const ports: Port[] = [
    { proto: 'TCP', port: 5000, service: '' },
    { proto: 'UDP', port: 53, service: 'domain' },
    { proto: 'TCP', port: 53, service: 'domain' },
    { proto: 'TCP', port: 22, service: 'ssh' },
]

const columns: SortableColumn<Port>[] = [
    {
        id: 'proto',
        label: 'Proto',
        compare: (a, b) => a.proto.localeCompare(b.proto),
        render: row => row.proto,
    }, {
        id: 'port',
        label: 'Port',
        compare: (a, b) => a.port - b.port,
        render: row => `:${row.port}`,
    }, {
        id: 'service',
        label: 'Service',
        compare: (a, b) => a.service.localeCompare(b.service),
        render: row => row.service,
    },
]

const meta: Meta<typeof SortableTable<Port>> = {
    title: 'Universal/SortableTable',
    component: SortableTable,
    args: {
        columns,
        rows: ports,
        rowKey: row => `${row.proto}${row.port}`,
        defaultOrder: ['port', 'proto'],
    },
    argTypes: {
        columns: { control: false },
        rows: { control: false },
        rowKey: { control: false },
    },
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof meta>

/**
 * Initially ordered by port and protocol. Clicking on a column header label
 * sorts the rows by this column, and clicking again reverses the order.
 * Sorting by another column keeps the previous order for ties.
 */
export const Standard: Story = {}
