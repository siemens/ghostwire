// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useMemo } from 'react'

import {
    type Containee, ContaineeBadge, isBusybox, isContainer, NifAddressList, type NetworkNamespace, ProcessInfo,
    type SortableColumn, SortableTable, useDisplaySettings, useSettingValue, useShowContainee,
} from 'ghostwire-ui'

import { showZoneProcessesSetting, zoneName, zoneNameCaseSetting } from './settings'

/** A zoned network namespace with its first containee. */
export interface ZoneRow {
    netns: NetworkNamespace
    containee: Containee
    zone: string
    name: string
}

const rowKey = (row: ZoneRow) => row.netns.netnsid.toString()

const defaultOrder = ['containee']

// Returns the containee if it has processes, such as a container.
const withProcesses = (containee: Containee) =>
    isBusybox(containee) || isContainer(containee) ? containee : undefined

const pid = ({ containee }: ZoneRow) => withProcesses(containee)?.ealdorman.pid ?? 0

// The network interfaces of a zoned network namespace, except for "lo".
const nifs = ({ netns }: ZoneRow) => Object.values(netns.nifs)
    .filter(nif => nif.name !== 'lo')
    .sort((a, b) => a.name.localeCompare(b.name))

const firstAddress = (row: ZoneRow) => nifs(row).flatMap(nif => nif.addresses).at(0)?.address ?? ''

/**
 * Shows the zoned network namespaces in a table sortable by its columns, with
 * the zone names and processes according to the example settings, and the
 * addresses according to the upstream display settings, such as showing only
 * IPv4 addresses.
 */
export const ZoneTable = ({ rows }: { rows: readonly ZoneRow[] }) => {
    const showContainee = useShowContainee()
    const nameCase = useSettingValue(zoneNameCaseSetting)
    const showProcesses = useSettingValue(showZoneProcessesSetting)
    const { showIpFamilies, showMAC } = useDisplaySettings()

    const columns = useMemo((): SortableColumn<ZoneRow>[] => [
        {
            id: 'containee',
            label: 'Containee',
            compare: (a, b) => a.name.localeCompare(b.name),
            render: ({ containee }) => <ContaineeBadge containee={containee} button onClick={showContainee} />,
        },
        {
            id: 'zone',
            label: 'Zone',
            compare: (a, b) => a.zone.localeCompare(b.zone),
            render: ({ zone }) => zoneName(zone, nameCase),
        },
        {
            id: 'addresses',
            label: 'Addresses',
            compare: (a, b) => firstAddress(a).localeCompare(firstAddress(b), undefined, { numeric: true }),
            render: row => nifs(row).map(nif =>
                <NifAddressList key={nif.name} nif={nif} families={showIpFamilies} filterMAC={!showMAC} />),
        },
        ...(showProcesses ? [{
            id: 'process',
            label: 'Process',
            compare: (a: ZoneRow, b: ZoneRow) => pid(a) - pid(b),
            render: ({ containee }: ZoneRow) => {
                const busy = withProcesses(containee)
                return busy && <ProcessInfo cmdline={busy.ealdorman.cmdline} containee={busy} pid={busy.ealdorman.pid} />
            },
        }] : []),
    ], [showContainee, nameCase, showProcesses, showIpFamilies, showMAC])

    return <section aria-label="zone table">
        <SortableTable columns={columns} rows={rows} rowKey={rowKey} defaultOrder={defaultOrder} />
    </section>
}
