// (c) Siemens AG 2024
//
// SPDX-License-Identifier: MIT


import { type SvgIconProps } from '@mui/material'

import { type NetworkInterface } from '../../models/gw/nif'
import { nifHWIcon } from './nifhwicons'

/**
 * Properties of the `NifHWIcon` component; additionally accepts all `SvgIcon`
 * properties, which are passed on to the rendered icon.
 */
export interface NifHWIconProps extends SvgIconProps {
    /** network interface object describing a network interface in detail. */
    nif: NetworkInterface
}

/**
 * Renders the hardware icon of a (physical) network interface, depending on
 * its SR-IOV role: a plain hardware NIC, an SR-IOV physical function (PF), or
 * an SR-IOV virtual function (VF).
 */
export const NifHWIcon = ({ nif, ...props }: NifHWIconProps) => {
    const { Icon } = nifHWIcon(nif)
    return <Icon {...props} />
}

export default NifHWIcon
