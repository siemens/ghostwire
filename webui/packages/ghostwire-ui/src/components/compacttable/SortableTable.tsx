// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { type ComponentType, type ReactNode, useMemo, useState } from 'react'

import styled from '@emotion/styled'

import { CompactTable, SortLabel, TableScroller } from './CompactTable'


/** Describes a column of a `SortableTable`. */
export interface SortableColumn<Row> {
    /** table-unique column ID; this is not a DOM element id. */
    id: string
    /** column header label. */
    label: string
    /** compares two rows by their values in this column. */
    compare: (rowA: Row, rowB: Row) => number
    /** renders the contents of the cell of this column in the specified row. */
    render: (row: Row) => ReactNode
    /** component rendering the cells of this column; defaults to a plain td. */
    Cell?: ComponentType<{ children?: ReactNode }>
}

type Direction = 'asc' | 'desc'

/** A column to sort the rows by, in a particular direction. */
interface SortKey {
    id: string
    direction: Direction
}

const noDefaultOrder: readonly string[] = []

/**
 * Returns the rows sorted by the specified sort keys in order of precedence,
 * that is, each sort key only breaks the ties of its preceding sort keys. Any
 * remaining ties keep their order, as sorting is stable.
 */
const sortRows = <Row,>(rows: readonly Row[], columns: readonly SortableColumn<Row>[], keys: readonly SortKey[]) => {
    const compares = keys.flatMap(({ id, direction }) => {
        const compare = columns.find(column => column.id === id)?.compare
        if (!compare) {
            return []
        }
        return direction === 'asc' ? [compare] : [(rowA: Row, rowB: Row) => compare(rowB, rowA)]
    })
    if (!compares.length) {
        return rows
    }
    return rows.toSorted((rowA, rowB) => {
        for (const compare of compares) {
            const order = compare(rowA, rowB)
            if (order) {
                return order
            }
        }
        return 0
    })
}

const Header = styled('thead')({
    whiteSpace: 'nowrap',
})

export interface SortableTableProps<Row> {
    /** the table columns. */
    columns: readonly SortableColumn<Row>[]
    /** the table rows, in no particular order. */
    rows: readonly Row[]
    /** returns the unique key of the specified row. */
    rowKey: (row: Row) => string
    /**
     * IDs of the columns to sort the rows by in ascending order, in order of
     * precedence, as long as users don't sort the rows themselves. These
     * columns also break the ties of the columns users sort by.
     */
    defaultOrder?: readonly string[]
}

/**
 * `SortableTable` renders a compact table that users can sort by a column by
 * clicking on its header, and reverse the order by clicking again. Sorting by
 * another column keeps the previous order for ties, so users can sort by
 * multiple columns. The rows stay sorted when they get updated.
 */
export const SortableTable = <Row,>({ columns, rows, rowKey, defaultOrder = noDefaultOrder }: SortableTableProps<Row>) => {
    // The columns users sorted by, most recently sorted first.
    const [sortKeys, setSortKeys] = useState<SortKey[]>([])

    const sortedRows = useMemo(() => sortRows(rows, columns, [
        ...sortKeys,
        ...defaultOrder.map(id => ({ id, direction: 'asc' as const })),
    ]), [rows, columns, sortKeys, defaultOrder])

    const current = sortKeys.at(0)

    // Sorts by a different column in ascending order, and reverses the order
    // when sorting by the same column again.
    const sortBy = (id: string) => setSortKeys(keys => [
        { id, direction: keys[0]?.id === id && keys[0].direction === 'asc' ? 'desc' : 'asc' },
        ...keys.filter(key => key.id !== id),
    ])

    return (
        <TableScroller>
            <CompactTable>
                <Header>
                    <tr>
                        {columns.map(column => {
                            const direction = current?.id === column.id ? current.direction : undefined
                            return (
                                <th
                                    key={column.id}
                                    scope="col"
                                    aria-sort={direction && (direction === 'asc' ? 'ascending' : 'descending')}
                                >
                                    <SortLabel
                                        active={!!direction}
                                        direction={direction ?? 'asc'}
                                        onClick={() => sortBy(column.id)}
                                    >
                                        {column.label}
                                    </SortLabel>
                                </th>
                            )
                        })}
                    </tr>
                </Header>
                <tbody>
                    {sortedRows.map(row =>
                        <tr key={rowKey(row)}>
                            {columns.map(column => column.Cell
                                ? <column.Cell key={column.id}>{column.render(row)}</column.Cell>
                                : <td key={column.id}>{column.render(row)}</td>)}
                        </tr>
                    )}
                </tbody>
            </CompactTable>
        </TableScroller>
    )
}
