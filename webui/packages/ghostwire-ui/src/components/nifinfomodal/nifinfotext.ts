// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { type NetworkInterface } from '../../models/gw'

/** Returns the type/kind description of a network interface. */
export const nifKind = (nif: NetworkInterface) => nif.kind
    ? `virtual ${nif.kind}`
    : nif.isLoopback ? 'loopback' : '(virtualized) hardware'

/**
 * Returns the (driver) information about a network interface as plain text,
 * with a "key: value" line per property, such as for copying to the
 * clipboard.
 */
export const nifInfoText = (nif: NetworkInterface) => {
    let s = ''
    s = add(s, 'interface name', nif.name)
    nif.altnames?.forEach(altname => { s = add(s, 'alternate name', altname) })
    s = add(s, 'type/kind', nifKind(nif))
    s = add(s, 'driver', nif.driverinfo.driver)
    s = add(s, 'firmware version', (nif.driverinfo.fwversion || '') !== 'N/A' ? nif.driverinfo.fwversion : '')
    s = add(s, 'ext ROM version', nif.driverinfo.eromversion)
    s = add(s, 'bus', nif.driverinfo.businfo)
    return s
}

const add = (s: string, key: string, value: string | undefined) => {
    if (!value) {
        return s
    }
    return s + key + ': ' + value + '\n'
}
