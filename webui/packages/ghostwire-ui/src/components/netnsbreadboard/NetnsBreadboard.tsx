// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { memo, useCallback, useMemo } from 'react'

import { styled } from '@mui/material'

import { type AddressFamilySet, type PrimitiveContainee, emptyNonContainerNetns, loFiNetns, type NetworkInterface, type NetworkNamespace, type NetworkNamespaces, nifId, isProject, sortedNetnsProjects, orderNetnsByContainees, netnsId } from '../../models/gw'
import { Breadboard } from '../breadboard/Breadboard'
import { CardTray } from '../cardtray'
import { NetnsPlainCard } from '../netnsplaincard'
import { useContextualId } from '../idcontext'
import { scrollIdIntoView } from '../../utils'
import { createMuiShadow } from '../../utils/shadow'
import ProjectCard from '../projectcard/ProjectCard'
import { usePrimaryRoute } from '../primaryroute'

const AccentableNetnsCard = styled(NetnsPlainCard)(({ theme }) => ({
    '&.normal': {
        border: `1px solid ${theme.palette.background.paper}`,
    },
    '&.highlight': {
        boxShadow: createMuiShadow(theme.palette.routing.selected.dark, 0, 1, 5, 0, 0, 2, 2, 0, 0, 3, 1, -2),
        border: `1px solid ${theme.palette.routing.selected.light}`,
    },
}))


export type NetworkNamespaceProp = NetworkNamespaces | NetworkNamespace[] | NetworkNamespace

export interface NetnsBreadboardProps {
    /** 
     * network namespaces for which to generate, layout and show the wiring.
     * The `Breadboard` component accepts not only the usualy discovery
     * network namespaces map, but also an array of network namespaces or even
     * a single network namespace.
     */
    netns?: NetworkNamespaceProp
    /** if `true`, then hides loopback interfaces. */
    filterLo?: boolean
    /** 
     * if `true`, then hides network namespaces with only loopback interfaces.
     */
    filterEmpty?: boolean
    /** 
     * the IP address family/families to show (filter *through*, as opposed to
     * filtering *out*). If left undefined, then it defaults to showing both
     * IPv4 and IPv6.
     */
    families?: AddressFamilySet
    /**
     * identifier of the network namespace to highlight, such as the one the
     * user navigated to.
     *
     * The view passes the highlighted network namespace in, instead of the
     * breadboard taking it from the hash of the current location itself: with
     * React Router's hooks, the whole breadboard would re-render upon every
     * location change, such as when opening an overlay, see `PrimaryRoute`.
     */
    highlight?: number
}

/**
 * `NetnsBreadboard` renders a the specified network namespaces with their
 * network interfaces and wiring. This surely is the trademark visual feature
 * of the Ghostwire UI.
 *
 * This breadboard implements navigation between related network interfaces,
 * so basically tracing the wires. User can click on network interface badges
 * which have related network interfaces: these appear as buttons with rounded
 * corners as opposed to plain badges with rectangular edges. Navigation
 * scrolls the user-selected related network interface into view.
 *
 * This breadboard also implements navigation ("zooming in") to a particular
 * network namespace or a specific containee.
 *
 * The breadboard is memoized, so that it re-renders only when its properties
 * change, but not whenever its view re-renders.
 */
export const NetnsBreadboard = memo(({ netns, filterLo, filterEmpty, families, highlight: netnsid }: NetnsBreadboardProps) => {
    // Reads the route only when navigating, see PrimaryRoute.
    const route = usePrimaryRoute()

    const domIdBase = useContextualId('')

    // The network namespaces, their project groups, the network namespaces
    // without loopback interfaces, and the handlers below stay the same as
    // long as the properties stay the same. Then, when only the highlighted
    // network namespace changes, only the cards whose highlighting changes
    // re-render, but not the whole breadboard with all its memoized cards.
    const { netnses, netnsesAndProjs, shownNetns } = useMemo(() => {
        // To start with, bring the specified network namespace(s) into our
        // canonical form of an array of network namespaces.
        let netnses: NetworkNamespace[] = []
        if (Array.isArray(netns)) {
            netnses = [...netns] // ...because we might modify the array lateron.
        } else if (netns && 'netnsid' in netns) {
            netnses = [netns]
        } else if (netns) {
            netnses = Object.values(netns)
        }
        // Drop all non-container namespaces with only a lonely loopback network
        // interface, to reduce noise. And yes, we even accept a network namespace
        // without a loopback network interface, but a different network interface.
        if (filterEmpty) {
            netnses = netnses.filter(netnsOrProj => isProject(netnsOrProj) || !emptyNonContainerNetns(netnsOrProj as NetworkNamespace))
        }
        const shownNetns = new Map(netnses.map(netns => [netns, loFiNetns(netns, filterLo || false)]))
        return { netnses, netnsesAndProjs: sortedNetnsProjects(netnses), shownNetns }
    }, [netns, filterEmpty, filterLo])

    // Navigate to another (related) network interface within the same
    // breadbord. Hmm, virtual world follows physical world, and we even have
    // different wire colors! :D
    const handleNavigation = useCallback((nif: NetworkInterface) => {
        scrollIdIntoView(domIdBase + nifId(nif))
    }, [domIdBase])

    const handleNetnsZoom = useCallback((netns: NetworkNamespace, fragment?: string) => {
        const { base } = route.view()
        if (!base) {
            return
        }
        let path = `/${base}/${netns.netnsid}`
        if (fragment) {
            path += `#${domIdBase}${netnsId(netns)}-${fragment}`
        }
        route.navigate(path)
    }, [route, domIdBase])

    // When the user clicks on the zoom button of a containee badge, we switch
    // to a detail view of exactly only the network namespace of this
    // containee, yet within the same URL base.
    const handleContaineeZoom = useCallback((containee: PrimitiveContainee) => {
        const { base } = route.view()
        if (!base) {
            return
        }
        route.navigate(`/${base}/${encodeURIComponent(containee.name)}`)
    }, [route])

    // With many things prepared before, it's now a piece of cake we can have
    // and also eat to render the breadboard with the network namespaces with
    // network interfaces and their wiring. Get Wiring Done!
    return (
        <Breadboard netns={netnses}>
            <CardTray animate>
                {netnsesAndProjs.map(netnsOrProj => {
                    if (isProject(netnsOrProj)) {
                        return <ProjectCard
                            key={netnsOrProj.name}
                            project={netnsOrProj}
                        >
                            {Object.values(netnsOrProj.netnses)
                                .sort(orderNetnsByContainees)
                                .map(netns =>
                                    <AccentableNetnsCard
                                        key={netns.netnsid}
                                        className={netns.netnsid === netnsid ? 'highlight' : 'normal'}
                                        netns={shownNetns.get(netns) ?? loFiNetns(netns, filterLo || false)}
                                        families={families}
                                        onNavigation={handleNavigation}
                                        onNetnsZoom={handleNetnsZoom}
                                        onContaineeZoom={handleContaineeZoom}
                                    />)
                            }
                        </ProjectCard>
                    } else {
                        return <AccentableNetnsCard
                            key={netnsOrProj.netnsid}
                            className={netnsOrProj.netnsid === netnsid ? 'highlight' : 'normal'}
                            netns={shownNetns.get(netnsOrProj) ?? loFiNetns(netnsOrProj, filterLo || false)}
                            families={families}
                            onNavigation={handleNavigation}
                            onNetnsZoom={handleNetnsZoom}
                            onContaineeZoom={handleContaineeZoom}
                        />
                    }
                })}
            </CardTray>
        </Breadboard>
    )
})
NetnsBreadboard.displayName = 'NetnsBreadboard'
