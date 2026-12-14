// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { TransitionGroup } from 'react-transition-group'

import styled from '@emotion/styled'
import { IxIconButton, IxTooltip } from '@siemens/ix-react'
import { iconInfo } from '@siemens/ix-icons/icons'

import { type AddressFamilySet, emptyContainerNetns, type PrimitiveContainee, type NetworkInterface, type NetworkNamespace, orderNifByName, dualStack } from '../../models/gw'
import { Collapse } from '../collapse'
import { NifBadge } from '../nifbadge'
import { RelatedNif } from '../relatednif'
import { NifAddressList } from '../nifaddresslist'
import { VxlanProperties } from '../vxlanproperties'
import { NamespaceContainees } from '../namespacecontainees'
import { TunTapProperties } from '../tuntapproperties'
import { useNifInfoModal } from '../nifinfomodal'
import { useId } from '../../hooks/id'


// Indent of (1) nif properties, addresses, etc.; (2) sub-level nifs.
const nifPropsIndent = '2em'

// Hanging indentation used when rendering the related network interface and
// containee(s) of a particular network interface.
const nifHangingIndent = '4em'

const NifList = styled('div')(({ theme }) => ({
    '& .nif': {
        marginTop: theme.spacing(1),
    },
    '& .nif > .svgicon': {
        verticalAlign: 'middle',
        marginRight: '0.3em',
    },
    '& .nif + .nif': {
        marginTop: theme.spacing(1),
    },
    '& .nifandrels': {
        // display network interfaces with their optional related nif,
        // bridge and boxed entities as blocks with hanging indentation in
        // case the route information needs line breaks. Since CSS still has
        // made "hanging" not official -- probably for reasons beyond
        // technical, considering how the styling would read out loud -- we
        // emulate hanging indentation using padding, except for the first
        // line.
        display: 'block',
        paddingLeft: nifHangingIndent,
        textIndent: `-${nifHangingIndent}`,
        lineHeight: '210%',
    },
    '& .nifandrels > *': {
        textIndent: 'initial',
    }
}))

const SubNifs = styled('div')(({ theme }) => ({
    display: 'block',
    marginTop: theme.spacing(1),
    marginLeft: nifPropsIndent,
}))

const Addresses = styled(NifAddressList)(({ theme }) => ({
    marginTop: theme.spacing(1),
    marginLeft: nifPropsIndent,
}))

const TunTapInfo = styled(TunTapProperties)(({ theme }) => ({
    marginTop: theme.spacing(1),
    marginLeft: nifPropsIndent,
}))

const VxlanInfo = styled(VxlanProperties)(() => ({
    marginLeft: nifPropsIndent,
}))

const InfoButton = styled(IxIconButton)(() => ({
    marginLeft: '0.25em',
}))

/**
 * Renders a button opening the information modal of the specified network
 * interface. All info buttons of the same network interface tree have the
 * same class, so that a single tooltip serves them all: each iX tooltip
 * watches the whole document for changes, and there can be many network
 * interfaces.
 */
const NifInfoButton = ({ nif, tooltipClass }: { nif: NetworkInterface, tooltipClass: string }) => {
    const setNifInfo = useNifInfoModal()
    return <InfoButton
        className={tooltipClass}
        variant="subtle-tertiary"
        size="16"
        icon={iconInfo}
        aria-label="network interface information"
        onClick={(event) => {
            event.stopPropagation()
            setNifInfo?.(nif)
        }}
    />
}


interface SubordinateNifsProps {
    /** network interface object to render the subordinate interfaces for. */
    nif: NetworkInterface
    /** class of the info buttons, which share a single tooltip. */
    infoClass: string
    /** if `true`, then hides MAC layer addresses. */
    filterMAC?: boolean
    /** 
     * the IP address family/families to show (filter *through*, as opposed to
     * filtering *out*). If left undefined, then it defaults to showing both
     * IPv4 and IPv6.
     */
    families?: AddressFamilySet
    /** 
     * callback triggering when the user wants to navigate to this related
     * network interface.
     */
    onNavigation?: (nif: NetworkInterface) => void
    /**
     * callback triggering when the user wants to navigate to one of the
     * containees of the related network interface.
     */
    onContaineeNavigation?: (containee: PrimitiveContainee) => void
}

/**
 * Component `SubordinateNifs`, given a bridge, macvlan, or ipvlan master network
 * interface, then renders a list of "subordinate" network interfaces. If the
 * specified network interface doesn't have subordinate interfaces, then this
 * component renders nothing.
 *
 * For each subordinate nif rendered, we also show a related nif, unless the
 * specific related nif has to be skipped (avoiding circles back to the
 * specific superordinate nif).
 */
const SubordinateNifs = ({
    nif,
    infoClass,
    filterMAC,
    families,
    onNavigation,
    onContaineeNavigation,
}: SubordinateNifsProps) => {
    const subnifs = (nif.slaves || [])
        .concat(nif.macvlans || [])
        .concat(nif.ipvlans || [])
        .concat(nif.overlays || [])
        .sort(orderNifByName)

    const handleNavigation = (nif: NetworkInterface) => {
        if (onNavigation) {
            onNavigation(nif)
        }
    }


    return (subnifs.length > 0 &&
        <SubNifs>
            <TransitionGroup className="subniflist">
                {subnifs.map(subnif => {
                    const brport = !!subnif.master && subnif.master.kind === 'bridge'
                    const othernif = subnif.macvlan || subnif.ipvlan || subnif.underlay || subnif.pf
                    return <Collapse
                        className="nif"
                        key={`${subnif.netns.netnsid}-${subnif.name}`}
                        in
                    >
                        <div className="nifandrels">
                            {othernif && <>&nbsp;·····&nbsp;</>}
                            <NifBadge
                                nif={subnif}
                                capture={!othernif}
                                button={othernif !== undefined}
                                onClick={() => handleNavigation(subnif)}
                                families={families}
                            />
                            <NifInfoButton nif={subnif} tooltipClass={infoClass} />
                            {subnif.master &&
                                <RelatedNif
                                    nif={subnif}
                                    unrelatedNif={nif}
                                    onNavigation={onNavigation}
                                    onContaineeNavigation={onContaineeNavigation}
                                    families={families}
                                />}
                            {othernif && subnif.netns !== othernif.netns &&
                                <NamespaceContainees
                                    netns={subnif.netns}
                                    key={subnif.netns.netnsid}
                                    onNavigation={onContaineeNavigation}
                                />}
                        </div>

                        {brport && <>
                            {/* optionally: TAP/TUN details */}
                            {subnif.tuntapDetails && <TunTapInfo nif={subnif} />}

                            {/* optionally: VXLAN details */}
                            {subnif.vxlanDetails && <VxlanInfo nif={subnif} />}
                        </>}

                        <Addresses
                            nif={subnif}
                            filterMAC={filterMAC}
                            families={families}
                        />
                    </Collapse>
                })}
            </TransitionGroup>
        </SubNifs>
    )
}

export interface NifTreeProps {
    /** network namespace object with interfaces. */
    netns: NetworkNamespace
    /** if `true`, then hides loopback interfaces. */
    filterLo?: boolean
    /** if `true`, then hides MAC layer addresses. */
    filterMAC?: boolean
    /** 
     * the IP address family/families to show (filter *through*, as opposed to
     * filtering *out*). If left undefined, then it defaults to showing both
     * IPv4 and IPv6.
     */
    families?: AddressFamilySet
    /** 
     * callback triggering when the user wants to navigate to this related
     * network interface.
     */
    onNavigation?: (nif: NetworkInterface) => void
    /**
     * callback triggering when the user wants to navigate to one of the
     * containees of the related network interface.
     */
    onContaineeNavigation?: (containee: PrimitiveContainee) => void
}

/**
 * Component `NifTree` renders the network interfaces belonging to a specific
 * network namespace in a tree-like hierarchy. Here, top-level network
 * interfaces are all interfaces which are not "enslaved"(\*) into a bridge.
 * The network interfaces are sorted (on all levels) according to their names.
 *
 * > As a technical(!) side note, Linux doesn't allow macvlan masters to be
 * > enslaved.
 *
 * Network interface addresses are rendered for all interfaces on the top
 * level, as well as "bridge port" network interfaces on the next sub-level.
 *
 * In particular...
 *
 * - **bridge** interfaces open a sub-hierarchy, consisting of the network
 *   interfaces acting as bridge ports. The "bridge port" network interfaces
 *   are not shown on the top level, but instead only beneath bridge
 *   interfaces; in consequence, their network addresses also shown in the
 *   sub-hierarchy.
 *
 * - **macvlan master** and **ipvlan master** interfaces also open a
 *   sub-hierarchy, consisting of the macvlan or ipvlan interfaces attached to
 *   them. However, this sub-hierarchy consists only of references, so
 *   interface addresses are **not shown** for such references.
 *
 * (\*) Please note that "*enslaved*" is official Linux kernel terminology
 * with regard to network interfaces and their use as "(software) bridge
 * ports". This official terminology is also reflected in RTNETLINK API field
 * names, as well as network tools, such as the set "ip" (sub)commands.
 *
 * The info buttons of network interfaces open the app's network interface
 * information modal, which the app provides to all views.
 */
export const NifTree = ({ netns, filterLo, filterMAC, families: fam, onNavigation, onContaineeNavigation }: NifTreeProps) => {
    const infoClass = useId('nifinfo-')

    const families = fam || dualStack

    // List all network interfaces not acting as bridge ports.
    const toplevelnifs = Object.values(netns.nifs)
        .filter(nif => !nif.master)
        .sort(orderNifByName)
    const hideLo = filterLo && !emptyContainerNetns(netns)

    return (
        <NifList>
            {toplevelnifs.filter(nif => !hideLo || nif.name !== 'lo')
                .map(nif => (
                    <TransitionGroup key={nif.name} component={null}>
                        <Collapse
                            className="nif"
                            key={nif.name}
                            in
                        >
                            {/* 
                              * show the network interface, if it's not enslaved;
                              * users are allowed to capture from these interfaces,
                              * as they're nifs inside this network namespace. 
                              */}
                            <div className="nifandrels">
                                <NifBadge
                                    nif={nif}
                                    families={families}
                                    capture
                                />
                                <NifInfoButton nif={nif} tooltipClass={infoClass} />
                                <RelatedNif
                                    nif={nif}
                                    onNavigation={onNavigation}
                                    onContaineeNavigation={onContaineeNavigation}
                                    families={families}
                                />
                            </div>

                            {/* optionally: TAP/TUN details */}
                            {nif.tuntapDetails && <TunTapInfo nif={nif} />}

                            {/* optionally: VXLAN details */}
                            {nif.vxlanDetails && <VxlanInfo nif={nif} />}

                            {/* configured MAC/IP addresses of the network interfaces */}
                            <Addresses
                                nif={nif}
                                filterMAC={filterMAC}
                                families={families}
                            />

                            {/* 
                              * show enslaved bridge network interfaces,
                              * MACVLANs, IPVLANs, overlay VXLANs, et cetera only
                              * after the address list of the current 
                              * network interface.
                              */}
                            <SubordinateNifs
                                nif={nif}
                                infoClass={infoClass}
                                filterMAC={filterMAC}
                                families={families}
                                onNavigation={onNavigation}
                                onContaineeNavigation={onContaineeNavigation}
                            />
                        </Collapse>
                    </TransitionGroup>
                ))}
            <IxTooltip for={`.${infoClass}`}>network interface information</IxTooltip>
        </NifList>
    )
}