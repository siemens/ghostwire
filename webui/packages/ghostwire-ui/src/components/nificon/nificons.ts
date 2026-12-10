// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { type NetworkInterface } from '../../models/gw/nif'
import { BridgeIcon, BridgeIconUrl } from '../../icons/nifs/Bridge'
import { BridgeInternalIcon, BridgeInternalIconUrl } from '../../icons/nifs/BridgeInternal'
import { DummyIcon, DummyIconUrl } from '../../icons/nifs/Dummy'
import { LoopbackIcon, LoopbackIconUrl } from '../../icons/nifs/Loopback'
import { MacvlanIcon, MacvlanIconUrl } from '../../icons/nifs/Macvlan'
import { MacvlanMasterIcon, MacvlanMasterIconUrl } from '../../icons/nifs/MacvlanMaster'
import { NetkitIcon, NetkitIconUrl } from '../../icons/nifs/Netkit'
import { NetkitSingleIcon, NetkitSingleIconUrl } from '../../icons/nifs/NetkitSingle'
import { NicIcon, NicIconUrl } from '../../icons/nifs/Nic'
import { OverlayIcon, OverlayIconUrl } from '../../icons/nifs/Overlay'
import { TapIcon, TapIconUrl } from '../../icons/nifs/Tap'
import { TunIcon, TunIconUrl } from '../../icons/nifs/Tun'
import { VethIcon, VethIconUrl } from '../../icons/nifs/Veth'
import { GHOSTWIRE_LABEL_ROOT } from '../../models/gw/model'
import { nifHWIcon, type NifTypeIcon } from '../nifhwicon/nifhwicons'

const icon = (Icon: NifTypeIcon['Icon'], url: string): NifTypeIcon => ({ Icon, url })

const nifTypeIcons: { [key: string]: NifTypeIcon } = {
    'bridge': icon(BridgeIcon, BridgeIconUrl),
    'dummy': icon(DummyIcon, DummyIconUrl),
    'ipvlan': icon(MacvlanIcon, MacvlanIconUrl),
    'macvlan': icon(MacvlanIcon, MacvlanIconUrl),
    'netkit': icon(NetkitIcon, NetkitIconUrl),
    'tap': icon(TapIcon, TapIconUrl),
    'tun': icon(TunIcon, TunIconUrl),
    'veth': icon(VethIcon, VethIconUrl),
    'vxlan': icon(OverlayIcon, OverlayIconUrl),
}

/**
 * Returns the type icon of a network interface, such as bridge, veth, macvlan
 * or ipvlan (master), TAP/TUN, VXLAN overlay, or a generic NIC as the
 * fallback. Bridges marked as internal get their own icon, and hardware NICs
 * optionally get their SR-IOV-specific hardware icon.
 */
export const nifIcon = (nif: NetworkInterface, considerPhysical?: boolean): NifTypeIcon => {
    if (considerPhysical && nif.isPhysical) {
        return nifHWIcon(nif)
    }
    if (nif.labels && GHOSTWIRE_LABEL_ROOT + 'bridge/internal' in nif.labels) {
        return icon(BridgeInternalIcon, BridgeInternalIconUrl)
    }
    return (nif.tuntapDetails && nifTypeIcons[nif.tuntapDetails.mode]) ||
        (nif.netkitDetails?.single && icon(NetkitSingleIcon, NetkitSingleIconUrl)) ||
        ((nif.macvlans || nif.ipvlans) && icon(MacvlanMasterIcon, MacvlanMasterIconUrl)) ||
        nifTypeIcons[nif.kind] ||
        (nif.name === 'lo' && icon(LoopbackIcon, LoopbackIconUrl)) ||
        icon(NicIcon, NicIconUrl)
}
