// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { JSX } from 'react'

import { type SvgIconProps } from '@mui/material'

import HardwareNicIcon, { HardwareNicIconUrl } from '../../icons/nifs/HardwareNic'
import HardwareNicPFIcon, { HardwareNicPFIconUrl } from '../../icons/nifs/HardwareNicPF'
import HardwareNicVFIcon, { HardwareNicVFIconUrl } from '../../icons/nifs/HardwareNicVF'
import { type NetworkInterface, SRIOVRole } from '../../models/gw/nif'

/**
 * A network interface icon, both as an `SvgIcon` component and as an SVG data
 * URL for use in Siemens iX components.
 */
export interface NifTypeIcon {
    /** icon component. */
    Icon: (props: SvgIconProps) => JSX.Element
    /** SVG data URL of the icon. */
    url: string
}

const nifSRIOVIcons: Record<SRIOVRole, NifTypeIcon> = {
    [SRIOVRole.None]: { Icon: HardwareNicIcon, url: HardwareNicIconUrl },
    [SRIOVRole.PF]: { Icon: HardwareNicPFIcon, url: HardwareNicPFIconUrl },
    [SRIOVRole.VF]: { Icon: HardwareNicVFIcon, url: HardwareNicVFIconUrl },
}

/**
 * Returns the hardware icon of a (physical) network interface, depending on
 * its SR-IOV role: a plain hardware NIC, an SR-IOV physical function (PF), or
 * an SR-IOV virtual function (VF).
 */
export const nifHWIcon = (nif: NetworkInterface): NifTypeIcon =>
    nifSRIOVIcons[nif.sriovrole || SRIOVRole.None]
