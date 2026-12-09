// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useState } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { CompactTable, SortLabel, TableScroller } from './CompactTable'

const ports = [
    { proto: 'TCP', port: 5000, service: '' },
    { proto: 'UDP', port: 53, service: 'domain' },
    { proto: 'TCP', port: 22, service: 'ssh' },
]

type Column = keyof typeof ports[number]

const Example = () => {
    const [orderBy, setOrderBy] = useState<Column>()
    const [order, setOrder] = useState<'asc' | 'desc'>('asc')
    const sort = (column: Column) => {
        setOrder(column === orderBy && order === 'asc' ? 'desc' : 'asc')
        setOrderBy(column)
    }
    const rows = orderBy
        ? ports.toSorted((a, b) => (order === 'asc' ? 1 : -1) * String(a[orderBy]).localeCompare(String(b[orderBy]), undefined, { numeric: true }))
        : ports
    return <TableScroller>
        <CompactTable>
            <thead>
                <tr>
                    {(['proto', 'port', 'service'] as Column[]).map(column =>
                        <th key={column} scope="col"
                            aria-sort={column === orderBy ? (order === 'asc' ? 'ascending' : 'descending') : undefined}>
                            <SortLabel
                                active={column === orderBy}
                                direction={column === orderBy ? order : 'asc'}
                                onClick={() => sort(column)}
                            >{column}</SortLabel>
                        </th>)}
                </tr>
            </thead>
            <tbody>
                {rows.map(row =>
                    <tr key={`${row.proto}${row.port}`}>
                        <td>{row.proto}</td>
                        <td>:{row.port}</td>
                        <td>{row.service}</td>
                    </tr>)}
            </tbody>
        </CompactTable>
    </TableScroller>
}

const meta: Meta<typeof CompactTable> = {
    title: 'Universal/CompactTable',
    component: CompactTable,
    render: () => <Example />,
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof CompactTable>

/**
 * A Siemens iX HTML table with compact cells. Clicking on a column header label
 * sorts the rows by this column, and clicking again reverses the order.
 */
export const Sortable: Story = {}
