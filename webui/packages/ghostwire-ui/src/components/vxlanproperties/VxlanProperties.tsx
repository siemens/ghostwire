// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT


import { AddressFamily, ipFamilyOf, type NetworkInterface } from '../../models/gw'
import styled from '@emotion/styled'


const Key = styled('span')(({ theme }) => ({
    color: theme.palette.text.secondary,
}))


export interface VxlanPropertiesProps {
    /** (VXLAN) network interface object. */
    nif: NetworkInterface
    /** CSS class name(s) */
    className?: string
}

// Returns the IP address together with the port, enclosing IPv6 addresses in
// brackets.
const addressAndPort = (address: string, port: number) =>
    ipFamilyOf(address) === AddressFamily.IPv6 ? `[${address}]:${port}` : `${address}:${port}`

/**
 * Renders additional properties of a VXLAN network interface, such as the
 * assigned VXLAN ID, as well as the remote and local addresses and ports, as
 * far as they are known.
 */
export const VxlanProperties = ({ nif, className }: VxlanPropertiesProps) => {
    const vxlan = nif.vxlanDetails

    if (!vxlan) {
        return null
    }
    return (<div className={className || ''}>
        <div><Key>VXLAN ID:</Key> {vxlan.vid}</div>
        <div><Key>VXLAN arp proxy:</Key> {vxlan.arpProxy ? 'enabled' : 'disabled'}</div>
        {vxlan.remote
            ? <div><Key>VXLAN remote:</Key> {vxlan.remotePort
                ? addressAndPort(vxlan.remote, vxlan.remotePort) : vxlan.remote}</div>
            : vxlan.remotePort > 0 && <div><Key>VXLAN remote port:</Key> {vxlan.remotePort}</div>}
        {vxlan.source && <div><Key>VXLAN local:</Key> {vxlan.source}</div>}
        {vxlan.sourcePortLow > 0 &&
            <div><Key>VXLAN source ports:</Key> {vxlan.sourcePortLow}–{vxlan.sourcePortHigh}</div>}
    </div>)
}
