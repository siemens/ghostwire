// (c) Siemens AG 2023
//
// SPDX-License-Identifier: MIT

import React, { useState } from 'react'
import { createPortal, flushSync } from 'react-dom'

import { styled } from '@mui/material'
import { IxDropdown, IxDropdownItem } from '@siemens/ix-react'

import { type AddressFamilySet, firstContainee, type NetworkInterface, nifDisplayAlias, nifId, orderNifByNameAndContainee } from '../../models/gw'
import { NifBadge } from '../nifbadge'
import { ContaineeBadge } from '../containeebadge'
import useId from '../../hooks/id/id'


const AliasName = styled('span')(() => ({
    fontStyle: 'italic',
}))

/**
 * Returns a description of a related network interface, consisting of the
 * interface name as well as its containee (badge). In case of multiple
 * containees, only the lexicographically first will be used (the only
 * exception to the rule being the initial network namespace containee
 * initwhatever).
 * 
 * @param nif network interface object
 */
const relatedItem = (nif: NetworkInterface) => {
    const containee = firstContainee(nif.netns)
    let nifname = nif.name
    let alias: string
    // Do we want to show an alias or a container engine network name instead of
    // some incomprehensible interface name?
    if (nif.master && nif.master.kind === 'bridge') {
        nifname = ''
        alias = nifDisplayAlias(nif.master) || nif.master.name
    } else {
        alias = nifDisplayAlias(nif) || ''
    }

    return <>
        {nifname}{alias
            ? (nifname
                ? <> (~<AliasName>{alias}</AliasName>)</>
                : <> ~<AliasName>{alias}</AliasName></>)
            : ''
        }
        {containee && (<>&nbsp;<ContaineeBadge containee={containee} /></>)}
    </>
}

export interface NifNavigatorProps {
    /** network interface object describing a network interface in detail. */
    nif: NetworkInterface
    /** optionally show a network interface capture button? */
    capture?: boolean
    /** optionally show a nif capture checkbox */
    nifCheck?: boolean
    checked?: boolean
    /** put an ID to this badge in any case (for placing the wiring). */
    anchor?: boolean
    /** 
     * if true, stretch the network interface badge to fill available
     * horizontal space. 
     */
    stretch?: boolean
    /** right align button contents when stretched. */
    alignRight?: boolean
    /** 
     * callback triggering when the user chooses to navigate to a particular
     * related network interface.
     */
    onNavigation?: (nif: NetworkInterface) => void
    /**
     * optional callback handler: when set, the callback will fire with the new
     * checked state when the user checks or unchecks the capture checkbox of
     * the network interface; see also `NifBadge`.
     */
    onChange?: (checked: boolean, nif: NetworkInterface) => void
    /** 
     * the IP address family/families to show (filter *through*, as opposed to
     * filtering *out*). If left undefined, then it defaults to showing both
     * IPv4 and IPv6.
     */
    families?: AddressFamilySet
    /** CSS class name(s). */
    className?: string
    /** CSS properties, for instance, to allow grid placement. */
    style?: React.CSSProperties
}

/**
 * A `NifNavigator` is a network interface (button) badge that can be clicked
 * and then shows a Siemens iX dropdown with options to navigate to related
 * network interfaces (VETH peers, MACVLAN/IPVLAN masters, MACVLANs, IPVLANs,
 * et cetera).
 *
 * The dropdown list of related network interfaces is sorted first by related
 * network interface name, and only then by the names of the containees of the
 * network namespaces where the interfaces belong to. Only the
 * lexicographically first containee name is shown and used for sorting. In
 * case of the initial network namespace the name of the initial containee
 * (initsomething) is used.
 *
 * This component basically wraps and supplies a `NifBadge` component with a
 * dropdown, filled with information about the related network interfaces.
 * As views can show lots of network interfaces, the dropdown only renders its
 * items while it is open.
 */
export const NifNavigator = ({
    nif,
    capture,
    nifCheck,
    anchor,
    stretch,
    alignRight,
    onNavigation,
    onChange,
    checked,
    families,
    className,
    style
}: NifNavigatorProps) => {

    const triggerId = useId('nifnavigator-')
    const [open, setOpen] = useState(false)

    // Gather the related network interfaces, as we want to later populate the
    // dropdown with their names and containees.
    const relatedNifs = []
    if (nif.pf) {
        relatedNifs.push(nif.pf)
    }
    if (nif.macvlan) {
        relatedNifs.push(nif.macvlan)
    }
    if (nif.macvlans) {
        relatedNifs.push(...nif.macvlans)
    }
    if (nif.ipvlan) {
        relatedNifs.push(nif.ipvlan)
    }
    if (nif.ipvlans) {
        relatedNifs.push(...nif.ipvlans)
    }
    if (nif.peer) {
        relatedNifs.push(nif.peer)
    }
    if (nif.overlays) {
        relatedNifs.push(...nif.overlays)
    }
    if (nif.underlay) {
        relatedNifs.push(nif.underlay)
    }
    if (nif.slaves) {
        relatedNifs.push(...nif.slaves)
    }

    // Bubble up a navigation event where the user clicks on a network
    // interface button badge and selects a related network interface.
    const handleNavigationClick = (nif: NetworkInterface) => {
        if (onNavigation) {
            onNavigation(nif)
        }
    }

    return (<>
        <NifBadge
            nif={nif}
            capture={capture}
            nifCheck={nifCheck}
            checked={checked}
            anchor={anchor}
            families={families}
            button={relatedNifs.length > 0}
            buttonProps={{ id: triggerId, 'aria-haspopup': 'menu', 'aria-expanded': open }}
            stretch={stretch}
            alignRight={alignRight}
            onChange={onChange}
            className={className}
            style={style}
        />
        {/* Only render the related network interface dropdown if actually
            there some. The dropdown goes to the end of the document, so that
            it neither separates sibling badges, breaking their spacing, nor
            takes up space in the network namespace card; and so that the
            wiring and other cards cannot cover it, but without the top layer:
            as of iX 6.0.0, the dropdown host then keeps its padding in the
            layout while open, as with the iX select (siemens/ix#3037). */}
        {relatedNifs.length > 0 && createPortal(
            <IxDropdown
                trigger={triggerId}
                // When opening by keyboard, the dropdown focuses its first item
                // in the next animation frame, so the items need to be rendered
                // by then.
                onShowChange={(event) => event.detail
                    ? flushSync(() => setOpen(true))
                    : setOpen(false)}
            >
                {open &&
                    relatedNifs
                        .sort(orderNifByNameAndContainee)
                        .map(relnif =>
                            <IxDropdownItem
                                key={nifId(relnif)}
                                onClick={() => handleNavigationClick(relnif)}
                            >
                                {relatedItem(relnif)}
                            </IxDropdownItem>
                        )
                }
            </IxDropdown>,
            document.body)
        }
    </>)
}
