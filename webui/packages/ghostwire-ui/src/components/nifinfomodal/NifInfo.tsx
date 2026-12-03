// (c) Siemens AG 2024, 2026
//
// SPDX-License-Identifier: MIT

import { type ReactNode } from 'react'

import { styled } from '@mui/material'
import ClearIcon from '../../icons/ix/Clear'

import { type NetworkInterface, nifContainerNetworkName } from '../../models/gw'
import { Address } from '../address'
import { nifAddressGroups, nifKind } from './nifinfotext'

// nif details are a grid (table) of key-value pairs; even if some values are
// arrays consisting of multiple values themselves, but we won't notice at this
// level.
const Details = styled('div')(({ theme }) => ({
    display: 'grid',
    gridTemplateColumns: 'minmax(auto, max-content) minmax(50%, auto)', // https://stackoverflow.com/a/62163763
    columnGap: theme.spacing(2),
    rowGap: theme.spacing(0),
}))

const Property = styled('div')(({ theme }) => ({
    gridColumn: '1 / 2',
    color: theme.palette.text.secondary,
    minHeight: '24px', // ensures consistent height when no icon in value.
    alignSelf: 'baseline',
    whiteSpace: 'nowrap',
}))

const Value = styled('div')(() => ({
    gridColumn: '2 / 3',
    minHeight: '24px', // ensures consistent height when no icon in value.
    alignSelf: 'baseline',
    overflowWrap: 'break-word',

    '& > .MuiSvgIcon-root': { verticalAlign: 'middle' },
}))

export interface NifInfoProps {
    /** network interface to show information about. */
    nif: NetworkInterface
    /** optional CSS class name(s). */
    className?: string
}

/**
 * Renders information about a network interface as a property grid, such as
 * its names, kind, driver details, and MAC, IPv4, and IPv6 addresses.
 */
export const NifInfo = ({ nif, className }: NifInfoProps) => {
    const kind = nifKind(nif)
    const containerNetworkName = nifContainerNetworkName(nif)

    // Render a single property with value row in the property grid.
    let row = 0
    const prop = (name: string, value: ReactNode) => {
        if (!value) {
            value = <ClearIcon fontSize="inherit" color="disabled" />
        }
        row++
        return [
            <Property key={`k${row}`} style={{ gridRow: `${row}/${row + 1}` }}>
                {name}
            </Property>,
            <Value key={`v${row}`} style={{ gridRow: `${row}/${row + 1}` }}>
                {value}
            </Value>
        ]
    }

    return (
        <div className={className}>
            <Details>
                {prop('interface name', nif.name)}
                {nif.altnames?.flatMap(altname => prop('alternate name', altname))}
                {nif.ifalias && prop('alias', nif.ifalias)}
                {containerNetworkName && prop('container network', containerNetworkName)}
                {prop('type/kind', kind)}
                {prop('driver', nif.driverinfo.driver)}
                {prop('driver version', nif.driverinfo.version)}
                {prop('firmware version', nif.driverinfo.fwversion !== 'N/A' && nif.driverinfo.fwversion)}
                {prop('ext ROM version', nif.driverinfo.eromversion)}
                {prop('bus', nif.driverinfo.businfo)}
                {nifAddressGroups(nif).flatMap(({ name, addresses }) =>
                    prop(addresses.length > 1 ? `${name}es` : name, addresses.length > 0 && addresses.map(addr =>
                        <div key={`${addr.address}/${addr.prefixlen}`}>
                            <Address address={addr} notooltip nofamilyicon />
                        </div>)))}
            </Details>
        </div>
    )
}

export default NifInfo
