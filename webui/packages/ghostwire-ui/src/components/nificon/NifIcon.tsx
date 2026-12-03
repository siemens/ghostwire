// (c) Siemens AG 2024
//
// SPDX-License-Identifier: MIT

import { type SvgIconProps } from '@mui/material'

import { type NetworkInterface } from '../../models/gw/nif'
import { nifIcon } from './nificons'

export interface NifIconProps extends SvgIconProps {
    /** network interface object describing a network interface in detail. */
    nif: NetworkInterface
    /** show HW NIC icon instead of generic icon if nic is "physical". */
    considerPhysical?: boolean
}

/**
 * Renders the type icon of a network interface, such as bridge, veth, macvlan
 * or ipvlan (master), TAP/TUN, VXLAN overlay, or a generic NIC as the
 * fallback. Bridges marked as internal get their own icon, and hardware NICs
 * optionally get their SR-IOV-specific hardware icon. Renders nothing if no
 * network interface is specified.
 */
export const NifIcon = ({ nif, considerPhysical, ...props }: NifIconProps) => {
    if (!nif) {
        return <></>
    }
    const { Icon } = nifIcon(nif, considerPhysical)
    return <Icon {...props} />
}

export default NifIcon
