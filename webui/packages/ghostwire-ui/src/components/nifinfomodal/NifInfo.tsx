// (c) Siemens AG 2024, 2026
//
// SPDX-License-Identifier: MIT

import styled from '@emotion/styled'

import { type NetworkInterface, nifContainerNetworkName } from '../../models/gw'
import { Address } from '../address'
import { Property, PropertyGrid } from '../propertygrid'
import { nifAddressGroups, nifKind } from './nifinfotext'

// nif details are a grid of property names and values, keeping the names on
// a single line.
const Details = styled(PropertyGrid)({
    '& > .property-name': {
        whiteSpace: 'nowrap',
    },
})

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

    return (
        <div className={className}>
            <Details>
                <Property name="interface name">{nif.name}</Property>
                {nif.altnames?.map(altname => <Property key={altname} name="alternate name">{altname}</Property>)}
                {nif.ifalias && <Property name="alias">{nif.ifalias}</Property>}
                {containerNetworkName && <Property name="container network">{containerNetworkName}</Property>}
                <Property name="type/kind">{kind}</Property>
                <Property name="driver">{nif.driverinfo.driver}</Property>
                <Property name="driver version">{nif.driverinfo.version}</Property>
                <Property name="firmware version">{nif.driverinfo.fwversion !== 'N/A' && nif.driverinfo.fwversion}</Property>
                <Property name="ext ROM version">{nif.driverinfo.eromversion}</Property>
                <Property name="bus">{nif.driverinfo.businfo}</Property>
                {nifAddressGroups(nif).map(({ name, addresses }) =>
                    <Property key={name} name={addresses.length > 1 ? `${name}es` : name}>
                        {addresses.length > 0 && addresses.map(addr =>
                            <div key={`${addr.address}/${addr.prefixlen}`}>
                                <Address address={addr} notooltip nofamilyicon />
                            </div>)}
                    </Property>)}
            </Details>
        </div>
    )
}

export default NifInfo
