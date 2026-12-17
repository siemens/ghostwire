// (c) Siemens AG 2023
//
// SPDX-License-Identifier: MIT

import React, { type JSX } from 'react'
import clsx from 'clsx'

import { type CSSObject } from '@emotion/react'
import styled from '@emotion/styled'
import type { Theme } from '@emotion/react'
import type { SvgIconProps } from '../svgicon'

import { DormantIcon, DownIcon, LowerLayerDownIcon, UpIcon } from '../../icons/operstates'
import { PromiscuousIcon } from '../../icons/Promiscuous'

import { AddressFamily, type AddressFamilySet, GHOSTWIRE_LABEL_ROOT, isProxyRedirectNif, type NetworkInterface, nifDisplayAlias, nifId, nifKindDescription, nifPeerDescription, orderAddresses, SRIOVRole, dualStack } from '../../models/gw'
import { OperationalState } from '../../models/gw'
import { useContextualId } from '../idcontext'
import { TooltipWrapper } from '../../utils/tooltipwrapper'
import { passiveRelationClassName, relationClassName } from '../../utils/relclassname'
import { TargetCapture } from '../targetcapture'
import { NifCheckbox } from '../nifcheckbox'
import { NifIcon } from '../nificon'

import { nifGlow } from './glow'


// The outer span holding together an optional "hardware" NIC icon as well
// as the network interface badge itself. In order to be able to stretch the
// badge to take up the available space, but without overflowing or pushing
// an optional hardware icon aside, we use an inline flex box. The badge
// flex child then is allowed to stretch if the corresponding component
// property "stretch" has been set.
const Badge = styled('span')(({ theme }) => ({
    display: 'inline-flex',
    flexDirection: 'row',
    alignItems: 'center',
    //whiteSpace: 'nowrap',
    // ...ensure that we DON'T inherit any hanging indentations! :(
    padding: '0',
    textIndent: '0',

    '& .nifcaptureicon + $nifbadge': {
        marginLeft: theme.spacing(0.5),
    },
    '& $nifbadge + .nifcaptureicon': {
        marginLeft: theme.spacing(0.5),
    },
}))

// (Optional) "hardware" NIC icon preceding the network interface badge,
// if a network interface has been marked as "physical". Whatever
// "physical" is worth in our virtualized world...
const HWNif = styled('span')(({ theme }) => ({
    display: 'inline-block',
    paddingRight: '0.2em',
    color: theme.palette.text.secondary,
    '& > .svgicon': {
        verticalAlign: 'middle',
    },
}))

const Promiscuous = styled('span')(({ theme }) => ({
    display: 'inline-block',
    paddingRight: '0.2em',
    color: theme.palette.text.secondary,
    '& > .svgicon': {
        verticalAlign: 'middle',
    }
}))

const Capture = styled(TargetCapture)(() => ({
    marginLeft: '0.2em',
    '&.alignright': {
        marginLeft: 0,
        marginRight: '0.2em',
    }
}))

const FinCheckbox = styled(NifCheckbox)(() => ({
    marginLeft: '0.2em',
    '&.alignright': {
        marginLeft: 0,
        marginRight: '0.2em',
    }
}))

// Styling common to passive network interface badges and to badges acting as
// buttons.
const nifBadgeStyles = (theme: Theme): CSSObject => ({
    // General+basis badge styling...
    display: 'inline-block',
    paddingTop: '0.1ex',
    paddingBottom: '0.1ex',
    paddingLeft: '0.3em',
    paddingRight: '0.3em',
    borderColor: theme.palette.outline,
    borderWidth: '1px',
    borderStyle: 'solid',

    // same alignment as buttons in case we render NifBadges as non-references
    // as well as references in the same block.
    verticalAlign: 'middle',

    lineHeight: '1.75',

    // Nothing more annoying than a bunch of veths with their proportional
    // font names not aligning, resulting in jittery UX.
    fontFamily: theme.typography.fontFamilyMono,

    // Style the nif name and alias differently for better
    // differentiation...
    '& .name': { fontWeight: 600 },
    '& .alias': { fontStyle: 'italic' },

    '&.stretch': {
        width: '100%',
    },
    '&.alignright': {
        textAlign: 'right',
    },

    [`&.${OperationalState.Unknown.toLowerCase()}`]: {
        borderColor: theme.palette.operstateoutline.unknown,
    },
    [`&.${OperationalState.Up.toLowerCase()}`]: {
        borderColor: theme.palette.operstateoutline.up,
    },
    [`&.${OperationalState.Down.toLowerCase()}`]: {
        borderColor: theme.palette.operstateoutline.down,
    },
    [`&.${OperationalState.LowerLayerDown.toLowerCase()}`]: {
        borderColor: theme.palette.operstateoutline.lowerlayerdown,
    },
    [`&.${OperationalState.Dormant.toLowerCase()}`]: {
        borderColor: theme.palette.operstateoutline.dormant,
    },

    // Reduce opacity of the type icons so that they become slightly a less
    // prominent size compared to the following text, but keep the operational
    // state indicators fully legible.
    '& .svgicon': {
        verticalAlign: 'middle',
        fillOpacity: '0.6',
    },
    '& .svgicon.operstate': {
        fillOpacity: 1,
    },
    '& .svgicon.hwnif': {
    },

    // network interfaces of the Industrial Edge "proxy-redirect" network glow
    // like their wires, keeping their operational state outlines.
    '&.glow': {
        boxShadow: nifGlow(theme.palette.wire.glow),
    },
})

const Nif = styled('span')(({ theme }) => nifBadgeStyles(theme))

// Badges of network interfaces with related interfaces act as buttons. Instead
// of Siemens iX buttons, these are plain buttons that keep the badge look, so
// that they align with passive badges, yet use the iX design tokens for their
// corner radius, hover and pressed backgrounds, as well as the keyboard focus
// ring, like iX buttons do.
const NifButton = styled('button')(({ theme }) => ({
    // Unlike other elements, buttons don't inherit the font and the letter and
    // word spacing.
    font: 'inherit',
    letterSpacing: 'inherit',
    wordSpacing: 'inherit',
    ...nifBadgeStyles(theme),
    margin: 0,
    borderRadius: 'var(--si-sys-sizing-border-radius-sm)',
    color: 'var(--si-sys-color-text-primary)',
    backgroundColor: 'transparent',
    cursor: 'pointer',
    userSelect: 'none',
    '&:hover': {
        backgroundColor: 'var(--si-sys-color-background-hover)',
    },
    '&:active': {
        backgroundColor: 'var(--si-sys-color-background-active)',
    },
    '&:focus-visible': {
        outline: 'var(--si-sys-sizing-focus-ring-width) solid var(--si-sys-color-effects-focus)',
        outlineOffset: 'var(--si-sys-sizing-focus-ring-offset)',
    },
}))

// The operational state indicator appears to either the right or left of
// a network interface badge and signals the operational state of the
// interface. Different states are signalled by different icons which we
// additionally color according to state to foster better understanding of
// the indicators.
const OperstateIndicator = styled('span')(({ theme }) => ({
    verticalAlign: 'middle',
    marginRight: '0.1em',
    [`&.${OperationalState.Unknown.toLowerCase()}`]: { color: theme.palette.operstate.unknown },
    [`&.${OperationalState.Up.toLowerCase()}`]: { color: theme.palette.operstate.up },
    [`&.${OperationalState.Down.toLowerCase()}`]: { color: theme.palette.operstate.down },
    [`&.${OperationalState.LowerLayerDown.toLowerCase()}`]: { color: theme.palette.operstate.lowerlayerdown },
    [`&.${OperationalState.Dormant.toLowerCase()}`]: { color: theme.palette.operstate.dormant },
}))

const operStateIcons: { [key: string]: (props: SvgIconProps) => JSX.Element } = {
    [OperationalState.Unknown]: UpIcon,
    [OperationalState.Dormant]: DormantIcon,
    [OperationalState.Down]: DownIcon,
    [OperationalState.LowerLayerDown]: LowerLayerDownIcon,
    [OperationalState.Up]: UpIcon,
}

export interface NifBadgeProps {
    /** network interface object describing a network interface in detail. */
    nif: NetworkInterface
    /** CSS class name(s). */
    className?: string
    /** CSS properties, for instance, to allow grid placement. */
    style?: React.CSSProperties
    /** put an ID to this badge in any case (for placing the wiring). */
    anchor?: boolean
    /** 
     * render the badge as a clickable button, instead of just a passive
     * badge.
     */
    button?: boolean
    /**
     * optional additional properties of the badge button, such as an ID for
     * attaching a dropdown to it, and the corresponding ARIA attributes.
     */
    buttonProps?: React.ButtonHTMLAttributes<HTMLButtonElement>
    /** if true, disable the tooltip of this network interface badge. */
    notooltip?: boolean
    /** optionally show a capture button? */
    capture?: boolean
    /** optionally show a nif capture checkbox */
    nifCheck?: boolean
    checked?: boolean
    /** 
     * the IP address family/families to show (filter *through*, as opposed to
     * filtering *out*) as part of the tooltip. If left undefined, then it
     * defaults to showing both IPv4 and IPv6.
     */
    families?: AddressFamilySet
    /** 
     * if true, stretch the network interface badge to fill available
     * horizontal space. 
     */
    stretch?: boolean
    /** right align button contents when stretched. */
    alignRight?: boolean
    /** 
     * An element to place to the right of the badge contents; can be used to
     * show a navigation icon, et cetera. 
     */
    endIcon?: React.ReactNode
    /** 
     * optional callback handler: when set, the callback will fire when the user
     * clicks on the badge.
     */
    onClick?: (event: React.MouseEvent<HTMLElement>, nif: NetworkInterface) => void
    /**
     * optional callback handler: when set, the callback will fire with the new
     * checked state when the user checks or unchecks the capture checkbox of
     * the network interface. As this checkbox is a Siemens iX toggle button
     * that emits its new pressed state instead of a React change event, the
     * callback gets passed the checked state only.
     */
    onChange?: (checked: boolean, nif: NetworkInterface) => void
}

/**
 * The `NifBadge` component renders a single network interface "badge",
 * including the operational status of the interface, as well as an
 * interface-type specific icon.
 *
 * A "hardware" NIC icon is shown for "physical" network interfaces. Of
 * course, in our modern world, "physical" hardware might be as virtual as a
 * VETH interface. Thus, "hardware" refers to an interface having an
 * associated "hardware" driver, as opposed to the other kinds of virtual
 * network interfaces, such as bridges and VETHs.
 *
 * When a network interface operates in promiscuous mode, then an ears icon
 * gets shown.
 *
 * Supported kinds of network interfaces:
 * - **generic**: that is, `kind===""`, results in a generic
 *   "Ethernet" plug icon being shown.
 *   - **`lo`**: the plug's cable loops back into the plug itself.
 *   - **hardware**: an additionally "NIC" (network interface card) is
 *     rendered next to the interface badge.
 *   - **`macvlan`** or **`ipvlan`** master: the interface type icon changes from the generic
 *       "Ethernet" plug type with a single cable to one with two cables.
 * - **`veth`** peers: the interface type icon shows a pair of plugs.
 * - **`netkit`** peers: the interface type icon shows a pair of plugs with a
 *   (simplified) eBPF bee; a single-device netkit shows only a single plug.
 * - **`macvlan`** and **`ipvlan`**: the type icon shows a down-pointing plug.
 *
 * `NifBadge`s automatically get (additional) CSS class names reflecting their
 * relationships with other network interfaces (making use of the
 * `relationClassName()` utility function). Simply put, these interface
 * relation CSS classes are generated from the network namespace IDs and
 * interface names related. To ensure predictability, the lexicographically
 * earlier combination of namespace ID and interface name will always be put
 * first in the generated class name. Relation class names are generated only
 * in these situations:
 * - "physical" network interface (which has a relation to the external
 *   "world"), and SR-IOV VF with its PF.
 * - veth or netkit pair.
 * - MACVLAN network interface and its MACVLAN master.
 * - IPVLAN network interface and its IPVLAN master.
 * - VXLAN overlay and its underlay.
 * - VLAN and its master, where hovering the master doesn't light up its VLANs.
 * - dummy network interface (with its wire leading nowhere).
 *
 * TAP/TUN network interfaces don't get relation class names, as the wiring
 * doesn't show the processes serving them.
 *
 * The tooltip of a network interface badge describes the kind of network
 * interface and lists its IP addresses, followed by the other end of a veth or
 * netkit pair.
 *
 * The network interfaces of the Industrial Edge "proxy-redirect" network, that
 * is, the network's bridge, its ports, and their peers, glow like their wires.
 */
export const NifBadge = ({
    nif,
    button,
    buttonProps,
    anchor,
    className,
    style,
    notooltip,
    capture,
    nifCheck,
    checked,
    families: fam,
    stretch,
    alignRight,
    endIcon,
    onClick,
    onChange
}: NifBadgeProps) => {
    // We might later need the contextual base DOM element ID for constructing
    // the DOM element identifiers of related network interfaces in order to
    // be able to scroll them into view.
    const domIdBase = useContextualId('')
    const nifDomId = domIdBase + nifId(nif)

    const name = <span className="name">{nif.name}</span>
    const displayAlias = nifDisplayAlias(nif)
    const alias = displayAlias && <> (~<span className="alias">{displayAlias}</span>)</>
    const vid = (nif.vlanDetails) && <> VID&nbsp;{nif.vlanDetails.vid}</>

    const OperstateIcon = operStateIcons[nif.operstate]

    const content = <>
        <NifIcon nif={nif} />
        <OperstateIndicator
            as={OperstateIcon}
            className={clsx('operstate', nif.operstate.toLowerCase())}
        />
        {name}{alias}{vid}
    </>

    const families = fam || dualStack

    const tooltipBase = nifKindDescription(nif)
    const tooltipInternalNetwork = (nif.labels[GHOSTWIRE_LABEL_ROOT + 'bridge/internal'] === 'True') ? 'internal ' : ''
    const withMacvlans = (tooltipBase && nif.macvlans && ' with additional MACVLAN interface(s)') || ''
    const withIpvlans = (tooltipBase && nif.ipvlans && ' with additional IPVLAN interface(s)') || ''
    const withOverlays = (tooltipBase && nif.overlays && ' with VXLAN overlay(s)') || ''
    const vxlanDetails = (nif.vxlanDetails && ` ID ${nif.vxlanDetails.vid}`) || ''
    const netkitDetails = (nif.netkitDetails &&
        ` (${nif.netkitDetails.mode} mode${nif.netkitDetails.single ? ', single device'
            : nif.netkitDetails.primary ? ', primary' : ''})`) || ''
    const nifAddrs = nif.addresses
        .filter(addr => addr.family !== AddressFamily.MAC)
        .filter(addr => families.includes(addr.family))
        .sort(orderAddresses)
        .map(addr => <span key={addr.address}>{addr.address}<br /></span>)
    const peerDescription = nifPeerDescription(nif)
    const tooltip = <>
        {(tooltipBase ? tooltipInternalNetwork + tooltipBase + ' network interface' : '')}{vxlanDetails}{netkitDetails}{[withOverlays, withMacvlans, withIpvlans].filter(s => s).join(' and')}<br />
        {nifAddrs}
        {peerDescription && <>⟷ {peerDescription}</>}
    </>

    const stretchBadgeClass = stretch ? 'stretch' : ''
    const alignRightClass = alignRight ? 'alignright' : ''
    const aliasClass = displayAlias ? `nif-alias-${displayAlias}` : ''
    const glowClass = isProxyRedirectNif(nif) ? 'glow' : ''

    // In order to support the hover functionality in wiring views, where the
    // use can hover over any part of a wire and connected network interfaces
    // and all connected parts will light up, we tack on one or more CSS
    // classes based on the particular relations our interface is part of.
    const relationClasses: string[] = []
    if (nif.macvlan) { // ...we're one of the MACVLANs.
        relationClasses.push(relationClassName(domIdBase, nif, nif.macvlan))
    }
    if (nif.macvlans) { // ...we're the master of some MACVLANs.
        relationClasses.push(...nif.macvlans.map(macvlan => relationClassName(domIdBase, nif, macvlan)))
    }
    if (nif.ipvlan) { // ...we're one of the IPVLANs.
        relationClasses.push(relationClassName(domIdBase, nif, nif.ipvlan))
    }
    if (nif.ipvlans) { // ...we're the master of some IPVLANs.
        relationClasses.push(...nif.ipvlans.map(ipvlan => relationClassName(domIdBase, nif, ipvlan)))
    }
    if (nif.overlays) { // ...and have some overlays.
        relationClasses.push(...nif.overlays.map(vxlan => relationClassName(domIdBase, nif, vxlan)))
    }
    if (nif.peer) { // ...peer-to-peer virtual Ethernet cable or netkit relationship.
        relationClasses.push(relationClassName(domIdBase, nif, nif.peer))
    }
    if (nif.underlay) { // ...we're the VXLAN overlay, because we have an underlay :)
        relationClasses.push(relationClassName(domIdBase, nif, nif.underlay))
    }
    // Hovering over a VLAN master doesn't light up its VLANs.
    if (nif.kind === 'vlan' && nif.master) {
        relationClasses.push(relationClassName(domIdBase, nif, nif.master))
    }
    if (nif.slaves) {
        relationClasses.push(...nif.slaves
            .filter(vlan => vlan.kind === 'vlan' && vlan.master === nif)
            .map(vlan => passiveRelationClassName(relationClassName(domIdBase, nif, vlan))))
    }
    if (nif.isPhysical) { // ..."external" relation.
        switch (nif.sriovrole) {
            case SRIOVRole.PF:
                if (nif.slaves) {
                    relationClasses.push(...nif.slaves.filter(slave => slave.pf === nif)
                        .map(vf => relationClassName(domIdBase, nif, vf)))
                }
                relationClasses.push(relationClassName(domIdBase, nif))
                break
            case SRIOVRole.VF:
                relationClasses.push(relationClassName(domIdBase, nif, nif.pf))
                break
            default:
                relationClasses.push(relationClassName(domIdBase, nif))
                break;
        }
    }
    if (nif.kind === 'dummy') { // ...wire leading nowhere.
        relationClasses.push(relationClassName(domIdBase, nif))
    }

    const handleBadgeClick = (event: React.MouseEvent<HTMLElement, MouseEvent>) => {
        if (onClick) {
            onClick(event, nif)
        }
    }

    const HandleNifChange = (checked: boolean) => {
        if (onChange) {
            onChange(checked, nif)
        }
    }

    // With lots of information prepared we can finally render the badge,
    // optionally wrapped into a tooltip with some detail information about
    // the network interface.
    return TooltipWrapper(
        <Badge
            className={clsx(className, relationClasses, aliasClass)}
            style={style}
            id={anchor || !button ? nifDomId : ''}
        >
            {(capture || nifCheck) && alignRight &&
                (nifCheck
                    ? <FinCheckbox className="alignright" checked={checked} nif={nif} onChange={HandleNifChange} />
                    : <Capture className="nifcaptureicon alignright" target={nif} />)}
            {nif.isPhysical &&
                <HWNif className="nifbagdeicon">
                    <NifIcon nif={nif} considerPhysical />
                </HWNif>
            }
            {nif.isPromiscuous &&
                <Promiscuous className="nifbagdeicon">
                    <PromiscuousIcon />
                </Promiscuous>
            }
            {(button &&
                <NifButton
                    type="button"
                    {...buttonProps}
                    className={clsx('reference', stretchBadgeClass, alignRightClass, glowClass)}
                    onClick={handleBadgeClick}
                >{content}{endIcon}</NifButton>
            ) ||
                <Nif
                    className={clsx(nif.operstate.toLowerCase(), stretchBadgeClass, alignRightClass, glowClass)}
                >{content}{endIcon}</Nif>
            }
            {(capture || nifCheck) && !alignRight &&
                (nifCheck
                    ? <FinCheckbox checked={checked} nif={nif} onChange={HandleNifChange} />
                    : <Capture className="nifcaptureicon" target={nif} />)}
        </Badge>
        , tooltip, !notooltip)
}
