// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { AddressFamily, type IpAddress, type NetworkInterface, nifContainerNetworkName, orderAddresses } from '../../models/gw'

/** Returns the type/kind description of a network interface. */
export const nifKind = (nif: NetworkInterface) => nif.kind
    ? `virtual ${nif.kind}`
    : nif.isLoopback ? 'loopback' : '(virtualized) hardware'

// The address families of network interfaces in the order shown, together with
// their property names.
const addressFamilies = [
    [AddressFamily.MAC, 'MAC address'],
    [AddressFamily.IPv4, 'IPv4 address'],
    [AddressFamily.IPv6, 'IPv6 address'],
] as const

/**
 * Returns the addresses of a network interface grouped into MAC, IPv4, and
 * IPv6 addresses, in this order, together with the property names of these
 * groups. The addresses of each group are sorted, and all-zero MAC addresses,
 * such as of loopback interfaces, are skipped.
 */
export const nifAddressGroups = (nif: NetworkInterface): { name: string, addresses: IpAddress[] }[] =>
    addressFamilies.map(([family, name]) => ({
        name,
        addresses: nif.addresses
            .filter(addr => addr.family === family && addr.address !== '00:00:00:00:00:00')
            .sort(orderAddresses),
    }))

/**
 * Returns the (driver) information about a network interface as plain text,
 * with a "key: value" line per property, such as for copying to the
 * clipboard.
 */
export const nifInfoText = (nif: NetworkInterface) => {
    let s = ''
    s = add(s, 'interface name', nif.name)
    nif.altnames?.forEach(altname => { s = add(s, 'alternate name', altname) })
    s = add(s, 'alias', nif.ifalias)
    s = add(s, 'container network', nifContainerNetworkName(nif))
    s = add(s, 'type/kind', nifKind(nif))
    s = add(s, 'driver', nif.driverinfo.driver)
    s = add(s, 'driver version', nif.driverinfo.version)
    s = add(s, 'firmware version', (nif.driverinfo.fwversion || '') !== 'N/A' ? nif.driverinfo.fwversion : '')
    s = add(s, 'ext ROM version', nif.driverinfo.eromversion)
    s = add(s, 'bus', nif.driverinfo.businfo)
    nifAddressGroups(nif).forEach(({ name, addresses }) => addresses.forEach(addr => {
        s = add(s, name, addr.family === AddressFamily.MAC ? addr.address : `${addr.address}/${addr.prefixlen}`)
    }))
    return s
}

const add = (s: string, key: string, value: string | undefined) => {
    if (!value) {
        return s
    }
    return s + key + ': ' + value + '\n'
}
