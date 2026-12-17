// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import clsx from 'clsx'
import React, { type JSX, type ReactElement, type RefObject, useEffect, useLayoutEffect, useMemo, useState } from 'react'

import styled from '@emotion/styled'

import { useContextualId } from '../idcontext'
import { type PointerTooltip, usePointerTooltip } from '../tooltip'
import { isRelationClassName, relationClassNameFromIds } from '../../utils/relclassname'


/**
 * High-level description of a (virtual) wire, either between two network
 * interfaces, or an outgoing wire from a single network interface to reality
 * (which must be somewhere outside here).
 */
export interface Wire {
    /** 
     * kind (type) of network interfaces, such as "veth", "macvlan", or "" for
     * wires going to the outside.
     */
    kind: string
    /** is the operational status of this wire down? */
    operStateDown: boolean
    /** First or outgoing network interface DOM identifier. */
    nif1Id: string
    /** 
     * Optionally second network interface DOM identifier, required for
     * point-to-point connections, including multipoint-to-point connection.
     */
    nif2Id?: string
    /** optional tooltip describing this wire, shown at the mouse pointer. */
    tooltip?: string
    /**
     * if true, the wire glows in order to stand out from the other wires, such
     * as the wires of the Industrial Edge "proxy-redirect" network.
     */
    glow?: boolean
}

/**
 * Layouted wire which has been assigned to a specific swim-lane and the start
 * and endpoints have been resolved.
 */
interface SwimlaneWire {
    /** DOM element representing a first network interface. */
    nif1Element: HTMLElement
    /** 
     * DOM element representing a second network interface, the plurality of
     * which ... *plonk* 
     */
    nif2Element: HTMLElement
    /** 
     * kind (type) of network interfaces, such as "veth", "macvlan", or "" for
     * wires going to the outside.
     */
    kind: string
    /** 
     * (vertical) length of wire, based on the layout of the network interface
     * DOM elements. 
     */
    len: number
    /** upper Y position of wire, where it starts. */
    from: number
    /** upper X inset of wire start. */
    fromInset: number
    /** lower Y position of wire, where it ends. */
    to: number
    /** lower Y inset of wire end. */
    toInset: number
    /** 
     * swim-lane number (starting from 0) where the vertical segment of the wire
     * should be placed into.
     */
    lane: number,
    /**
     * if true, the wire's direction is from nif2Element to nif1Element as
     * opposed to basic orientation running from nif1Element to nif2Element.
     * Setting reverse indicates that wire adornments that correspond with the
     * direction of the wire need to switch places between the first and second
     * network interface.
     */
    reverse: boolean
    /** optional tooltip describing this wire. */
    tooltip?: string
    /** 
     * when one or both network interfaces are down, the wire is considered to
     * be down, too.
     */
    operStateDown: boolean
    /** glowing wire? */
    glow?: boolean
}

/** Simple rectangle description. */
interface Rect {
    top: number
    left: number
    bottom: number
    right: number
}

/**
 * Calculate the bounding rect of one DOM Element relative to some other, outer,
 * element's rect position and extension.
 *
 * @param domEl the element those bound rect we want to know, relative to the
 * specified reference rectangle.
 * @param refRect some out element which represents the reference frame. 
 */
const nifBoundingRect = (domEl: HTMLElement, refRect: DOMRect): Rect => {
    const nifRect = domEl.getBoundingClientRect()
    return {
        top: nifRect.top - refRect.top,
        left: nifRect.left - refRect.left,
        bottom: nifRect.bottom - refRect.top,
        right: nifRect.right - refRect.left,
    } as Rect
}

/**
 * Returns the DOM element with the specified identifier inside the specified
 * container, if any. Network interfaces of the same network namespaces might
 * also show elsewhere on the same page, such as in another breadboard, so
 * wires must only connect network interfaces inside their own container.
 *
 * @param container DOM element containing the network interface badges.
 * @param id DOM element identifier of a network interface badge.
 */
const nifElement = (container: HTMLElement, id: string) =>
    container.querySelector<HTMLElement>(`#${CSS.escape(id)}`)

/**
 * Layout all (two-ended) wires into swim lanes.
 *
 * @param wires high-level wire information.
 * @param nifContainer DOM element containing the network interface badges.
 * 
 * @returns [layouted wires, number of swin-laned required]
 */
const layoutWires = (wires: Wire[], nifContainer: HTMLElement): [SwimlaneWire[], number] => {
    const refPosition = nifContainer.getBoundingClientRect()
    const refWidth = refPosition.right - refPosition.left
    // Determine the layout information for each individual wire.
    const wiresInLanes = wires.map(w => {
        const swr = {
            nif1Element: nifElement(nifContainer, w.nif1Id),
            nif2Element: nifElement(nifContainer, w.nif2Id!),
            kind: w.kind,
            operStateDown: w.operStateDown,
            tooltip: w.tooltip,
            glow: w.glow,
        } as SwimlaneWire
        if (!swr.nif1Element || !swr.nif2Element) {
            return null
        }
        // Get the bounding boxes of the network interface badges, relative to
        // some outer DOM container.
        const nif1Rect = nifBoundingRect(swr.nif1Element, refPosition)
        const nif2Rect = nifBoundingRect(swr.nif2Element, refPosition)
        // Determine the "length" of this particular wire and where it starts
        // and ends. For the following calculations we assume that the start is
        // always before then end, that is, the start is located above the end,
        // not below for a vertical swim-lane layout. However, some wires have a
        // natural orientation, such as MACVLAN going from master to MACVLAN
        // network interface. So, when normalizing the start and end we need to
        // remember in order to later to be able to correctly draw according to
        // the original orientation.
        swr.reverse = nif1Rect.top > nif2Rect.top
        const topWire = swr.reverse ? nif2Rect : nif1Rect
        const bottomWire = swr.reverse ? nif1Rect : nif2Rect
        swr.from = topWire.top + (topWire.bottom - topWire.top) / 2
        swr.to = bottomWire.top + (bottomWire.bottom - bottomWire.top) / 2
        swr.len = Math.round(swr.to - swr.from) // later simplifies sorting in case of a tie in length...
        // Also determine the horizontal inset of the network interface badges.
        const fromInset = refWidth - nif1Rect.right
        const toInset = refWidth - nif2Rect.right
        if (!swr.reverse) {
            swr.fromInset = fromInset
            swr.toInset = toInset
        } else {
            swr.fromInset = toInset
            swr.toInset = fromInset
        }
        return swr
    })
        // Remove any wires that we couldn't layout.
        .filter((w): w is SwimlaneWire => !!w) // https://stackoverflow.com/a/51577579
        // Sort the wire according to their length and then wires of the same
        // length according to their position.
        .sort((w1, w2) => (w1.len - w2.len) || (w1.from - w2.from))
    // No wires yet in any swim-lanes. So ..... let's play ... FROGGER! Well,
    // kind of.
    const lanes: (SwimlaneWire[])[] = []
    wiresInLanes.forEach((wire: SwimlaneWire) => {
        for (let lane = 0; ; lane++) {
            const wiresInThisLane = lanes[lane]
            if (!wiresInThisLane) {
                // we've found no suitable place in the existing lanes, so add a
                // new lane and place just our wire into it for the moment.
                wire!.lane = lane
                lanes[lane] = [wire]
                return // proceed with placing the nextt wire...
            }
            if (wiresInThisLane.find(placedWire => (placedWire.from <= wire.to) && (placedWire.to >= wire.from))) {
                continue
            }
            // no overlap, we can use this lane.
            wire.lane = lane
            lanes[lane].push(wire)
            return // proceed with placing the next wire...
        }
    })
    // Done, all wires have been placed in some lane. Someone else might now
    // create SVG elements representing the wires using our layout information.
    return [wiresInLanes as SwimlaneWire[], lanes.length]
}

/**
 * Layouted "external" wire which goes from a network interface to the
 * "outside".
 */
interface ExternalWire {
    /** DOM element representing the externally connected network interface. */
    nifElement: HTMLElement
    /** 
     * kind (type) of network interfaces, such as "veth", "macvlan", or "" for
     * wires going to the outside.
     */
    kind: string
    /** upper Y position of wire, where it starts. */
    from: number
    /** upper X inset of wire start. */
    fromInset: number
    /** optional tooltip describing this wire. */
    tooltip?: string
    /** outgoing network interface is down. */
    operStateDown: boolean
    /** glowing wire? */
    glow?: boolean
}

/**
 * Layout the external facing wires.
 * 
 * @param wires external wires high-level description.
 * @param nifContainer DOM element containing the network interface badges.
 *
 * @returns layouted external facing wires.
 */
const layoutExternals = (wires: Wire[], nifContainer: HTMLElement): ExternalWire[] => {
    const refPosition = nifContainer.getBoundingClientRect()
    const refWidth = refPosition.right - refPosition.left
    return wires.map(w => {
        const wr = {
            nifElement: nifElement(nifContainer, w.nif1Id),
            kind: w.kind,
            operStateDown: w.operStateDown,
            tooltip: w.tooltip,
            glow: w.glow,
        } as ExternalWire
        if (!wr.nifElement) {
            return null
        }
        // Get the bounding boxes of the network interface badges, relative to
        // some outer DOM container.
        const nifRect = nifBoundingRect(wr.nifElement, refPosition)
        wr.from = (nifRect.top + nifRect.bottom) / 2
        wr.fromInset = refWidth - nifRect.right
        return wr
    }).filter(w => w) as ExternalWire[]
}

// Ensures that the "hot" wire SVG elements gets sorted to the end in order to
// be drawn on top of earlier SVG elements.
const sortHotJSXElements = (els: JSX.Element[], hotWires: string[], domIdBase: string) => (
    // We need a stable sort and we want to sort "hot" elements near the end,
    // but keep the order stable in between hot elements. So we first need to
    // gather the needed additional properties and only then sort.
    els.map((el, idx) => [
        idx,
        hotWires.includes((el.props.className as string).split(" ")
            .find((cls) => isRelationClassName(domIdBase, cls))!),
        el,
    ] as [number, boolean, JSX.Element])
        .sort(([idxA, hotA,]: [number, boolean, JSX.Element], [idxB, hotB,]: [number, boolean, JSX.Element]) => {
            if (hotA !== hotB) return hotA ? 1 : -1
            return idxA - idxB
        })
        .map(([, , el]) => el)
)

// The "namespace" used for <marker> SVG elements inside the current DOM
// element ID context, to separate them from other element IDs.
const markerSpace = 'marker-'

const netkitStripes = 'netkit-stripes'

// Returns the mouse event handlers showing the tooltip of a wire, if any, at
// the mouse pointer.
const tooltipHandlers = (tooltip: string | undefined, pointerTooltip: PointerTooltip) => tooltip
    ? {
        onMouseEnter: (event: React.MouseEvent) => pointerTooltip.show(tooltip, event),
        onMouseMove: (event: React.MouseEvent) => pointerTooltip.move(event),
        onMouseLeave: () => pointerTooltip.hide(),
    }
    : {}

/**
 * Renders the SVG path of a (virtual) wire connecting two network interfaces.
 *
 * @param slw layout information for wire.
 * @param laneWidth width of a single lane.
 * @param pointerTooltip shows the tooltip of the wire, if any.
 */
const TwoEndedWire = (
    slw: SwimlaneWire, laneWidth: number, domIdBase: string,
    wireClass: string, ghostwireClass: string, pointerTooltip: PointerTooltip,
) => {
    const width = (slw.lane + 0.5) * laneWidth
    const radius = laneWidth / 2
    let path: string
    switch (slw.kind) {
        case 'macvlan':
        case 'ipvlan':
        case 'vlan':
        case 'vxlan':
            if (slw.reverse) {
                // The master interface is located above the MACVLAN slave
                // interface on the breadboard. So, the "bump in the wire" is at
                // the top where the master interface is.
                path = `
M ${-slw.fromInset + radius} ${slw.from}
a ${radius} ${radius} 0 0 0 ${radius} ${radius}
l ${slw.fromInset + width - 3 * radius} 0
a ${radius} ${radius} 0 0 1 ${radius} ${radius}
l 0 ${slw.len - laneWidth - radius}
a ${radius} ${radius} 0 0 1 ${-radius} ${radius}
l ${-(slw.toInset + width - radius)} 0`
            } else {
                // The master interface is located below the MACVLAN slave
                // interface on the breadboard. So, the "bump in the wire" is at
                // the bottom where the master interface is.
                path = `
M ${-slw.fromInset} ${slw.from}
l ${slw.fromInset + width - radius} 0
a ${radius} ${radius} 0 0 1 ${radius} ${radius}
l 0 ${slw.len - laneWidth - radius}
a ${radius} ${radius} 0 0 1 ${-radius} ${radius}
l ${-(slw.toInset + width - 3 * radius)} 0
a ${radius} ${radius} 0 0 0 ${-radius} ${radius}`
            }
            break
        default:
            // Default is a wire with rounded corners.
            path = `
M ${-slw.fromInset} ${slw.from}
l ${slw.fromInset + width - radius} 0
a ${radius} ${radius} 0 0 1 ${radius} ${radius}
l 0 ${slw.len - laneWidth}
a ${radius} ${radius} 0 0 1 ${-radius} ${radius}
l ${-(slw.toInset + width - radius)} 0`
    }
    const down = slw.operStateDown ? 'down' : ''

    const relation = relationClassNameFromIds(domIdBase, slw.nif1Element.id, slw.nif2Element.id)
    const marker = `url(#${domIdBase}${markerSpace}${slw.kind}${down})`

    return [
        <path
            key={`ghostwire-${slw.nif1Element.id}-${slw.nif2Element.id}`}
            className={clsx(ghostwireClass, relation)}
            d={path}
            {...tooltipHandlers(slw.tooltip, pointerTooltip)}
        />,
        <path
            key={`${slw.nif1Element.id}-${slw.nif2Element.id}`}
            className={clsx(wireClass, slw.kind, relation, down, slw.glow && 'glow')}
            style={slw.kind === 'netkit'
                ? { '--netkit-stripes': `url(#${domIdBase}${netkitStripes}${down})` } as React.CSSProperties
                : undefined}
            markerStart={slw.reverse ? marker : undefined}
            markerEnd={slw.reverse ? undefined : marker}
            d={path}
        />
    ]
}

/**
 * Returns the (array with) SVG elements for rendering an externally-facing
 * wire.
 *
 * @param ew data object describing an externally-facing wire.
 * @param lanes the number of lanes having been allocated; this tells us how
 * wide the wiring gutter is, in order to make the externally-facing wires
 * properly horizontally stretch beyond the gutter. @param laneWidth width of a
 * single "lane". @param domIdBase DOM element ID base string (=prefix),
 * required to correctly reference the correct marker ID. @param wireClass one
 * or more CSS class names to assign to the wire SVG element. @param
 * pointerTooltip shows the tooltip of the wire, if any.
 */
const ExternallyFacingWire = (
    ew: ExternalWire, lanes: number, laneWidth: number,
    domIdBase: string,
    wireClass: string, ghostwireClass: string, pointerTooltip: PointerTooltip,
) => {

    const width = (lanes + 0.5) * laneWidth
    const path = `M ${-ew.fromInset} ${ew.from} l ${width + ew.fromInset} 0`
    const down = ew.operStateDown ? 'down' : ''

    const relation = relationClassNameFromIds(domIdBase, ew.nifElement.id)
    
    const kind = ew.kind || 'external'

    return [
        <path
            key={`ghostwire-${ew.nifElement.id}-ext`}
            className={clsx(ghostwireClass, relation)}
            d={path}
            {...tooltipHandlers(ew.tooltip, pointerTooltip)}
        />,
        <path
            key={`${ew.nifElement.id}-ext`}
            className={clsx(wireClass, 'external', relation, down, ew.glow && 'glow')}
            markerEnd={`url(#${domIdBase}${markerSpace}${kind}${down})`}
            d={path}
        />
    ]
}

const WireArea = styled('svg')(({ theme }) => ({
    // A "ghost wire" (sic!) in this context is a transparent wire set
    // immediately below the "real virtual" wire, the latter being visible to
    // the user. The reason for an additional transparent wire is that it
    // receives stroke pointer events even if being invisible. In contrast, a
    // dashed wire would receive pointer events only for the dashes, but not in
    // between the dashes. So we need more transparency. Who doesn't, except for
    // shady scrum?
    '& .ghostwire': {
        fill: 'none',
        // a stroke of "transparent" will still receive "stroke" pointer events,
        // as opposed to using a "none" stroke. Now I finally see reason for the
        // differentiation between "none" and "transparent", it didn't took a
        // whole lifetime. Phew.
        stroke: 'transparent !important',
        strokeDasharray: 'none !important',
        strokeDashoffset: '0 !important',
        strokeWidth: '5px',
    },

    '& .wire': {
        // And now for the "real" wires, the ones that are going to be visible to
        // users. These always lay on top of their ghost pendants.
        pointerEvents: 'none',
        fill: 'none',
        stroke: theme.palette.wire.default,
        strokeWidth: '5px',
        strokeLinecap: 'butt',
    },
    '& .wire.down:not(external)': {
        stroke: `${theme.palette.wire.down}`,
    },
    '& .wire.external': {
        stroke: theme.palette.wire.external,
        strokeDasharray: '1.5ex 1ex',
    },
    '& .wire.external.down': {
        strokeOpacity: 1,
    },
    '& .wire.pfvf': {
        stroke: theme.palette.wire.pfvf,
        strokeDasharray: '1.5ex 0.5ex 0.5ex 0.5ex',
    },
    '& .wire.veth': {
        stroke: theme.palette.wire.veth,
    },
    // Glowing wires take on the glow color, unless down, and get a halo in
    // their color. CSS filter functions, unlike SVG filter elements, size their
    // filter region automatically to fit the halo, even of long and narrow
    // wires. Netkit wires keep their stripes, as well as the kinds of wires
    // following here keep their own colors.
    '& .wire.glow': {
        color: theme.palette.wire.glow,
        stroke: 'currentColor',
        filter: 'drop-shadow(0 0 1.5px currentColor) drop-shadow(0 0 3px currentColor)',
    },
    '& .wire.glow.down': {
        filter: 'none',
    },
    '& .wire.netkit, & .wire.netkit.down': {
        // the pattern id is per wiring instance, so it's passed in per wire.
        stroke: 'var(--netkit-stripes)',
    },
    '& .netkit-stripe': {
        fill: theme.palette.wire.netkit,
    },
    '& .netkit-stripe-down': {
        fill: theme.palette.wire.down,
    },
    '& .netkit-band': {
        fill: theme.palette.wire.netkitband,
    },
    '& .wire.macvlan': {
        stroke: theme.palette.wire.maclvan,
        strokeDasharray: '2.5ex 0.5ex 1ex 0.5ex',
    },
    '& .wire.ipvlan': {
        stroke: theme.palette.wire.ipvlan,
        strokeDasharray: '2.5ex 0.5ex 1ex 0.5ex',
    },
    '& .wire.vlan': {
        stroke: theme.palette.wire.vlan,
        strokeDasharray: '2ex 0.5ex 0.5ex 0.5ex 0.5ex 0.5ex',
    },
    '& .wire.vxlan': {
        stroke: theme.palette.wire.vxlan,
        strokeDasharray: '1ex 0.5ex',
    },

    '& .ext-marker': {
        fill: theme.palette.wire.external,
    },
    '& .ext-marker-down': {
        fill: `${theme.palette.wire.down} !important`,
    },

    '& .dummy-marker': {
        fill: theme.palette.wire.external,
    },
    '& .dummy-marker-down': {
        fill: `${theme.palette.wire.down} !important`,
    },

    '& .macvlan-marker': {
        fill: theme.palette.wire.maclvan,
    },
    '& .macvlan-marker-down': {
        fill: `${theme.palette.wire.down} !important`,
    },

    '& .ipvlan-marker': {
        fill: theme.palette.wire.ipvlan,
    },
    '& .ipvlan-marker-down': {
        fill: `${theme.palette.wire.down} !important`,
    },

    '& .vlan-marker': {
        fill: theme.palette.wire.vlan,
    },
    '& .vlan-marker-down': {
        fill: `${theme.palette.wire.down} !important`,
    },

    '& .vxlan-marker': {
        fill: theme.palette.wire.vxlan,
    },
    '& .vxlan-marker-down': {
        fill: `${theme.palette.wire.down} !important`,
    },
}))


/**
 * Takes a marker SVG element and creates two copies of it, one for the marker
 * as-is, another one for the marker variant in operstate "down". The returned
 * markers have their CSS class set to the specified marker class name (for all
 * operstates execpt "down") and for the operstate down, respectively.
 *
 * @param id unique DOM element id to be assigned to the returned marker
 * elements, once exactly as is, and the second marker element for the operstate
 * "down" version of the marker.
 * @param cname CSS class name for marker in operstates other than "down".
 * @param cnamedown CSS class name for marker in operstate "down".
 * @param m marker SVG element acting as template.
 */
const marker = (id: string, cname: string, cnamedown: string, m: ReactElement<React.SVGProps<SVGMarkerElement>>) =>
    [
        React.cloneElement(m, { id: id, className: cname, key: id }),
        React.cloneElement(m, { id: `${id}down`, className: cnamedown, key: `${id}down` }),
    ]

const externalMarker = <marker
    stroke="none"
    markerWidth="3" markerHeight="3"
    refX="0" refY="1.5">
    <path d="M 0 3 L 3 1.5 L 0 0 Z" />
</marker>

const culdesacMarker = <marker
    stroke="none"
    markerWidth="3" markerHeight="3"
    refX="0" refY="1.5">
    <path d="M 0 0 L 0 3 L 1.5 3 L 1.5 0 Z" />
</marker>

const macvlanMarker = <marker
    stroke="none"
    markerWidth="2" markerHeight="2"
    refX="1" refY="1">
    <path d="M 1 2 a 1 1 0 0 0 0 -2 a 1 1 0 0 0 0 2" /> {/* correct, that's a circle */}
</marker>


export interface WiringProps {
    /** wires to render between network interfaces. */
    wires: Wire[]
    /** class name(s) of "hot" wire(s), that is, selected wire(s) */
    hotWires: string[]
    /** CSS class(es). */
    className?: string
    /** 
     * changing the "layout token" triggers (re-) layouting the wires, even if
     * the wire configuration hasn't changed, yet the placement of the network
     * interface badge DOM elements might have changed. Any number here
     * suffices, as long as it changes whenever a re-layout is needed.
     */
    layoutToken: unknown
    /**
     * the (content) element containing the network interface badges to wire;
     * the wires get laid out relative to this element, and connect only
     * network interfaces inside it.
     */
    container: RefObject<HTMLElement | null>
}

// The wire lanes are as wide as the iX spacing x-60, so they follow the iX
// density, falling back to the spacing in the default iX density.
const laneSpacing = '--si-sys-sizing-spacing-x-60'
const defaultLaneWidth = 16

/** The measured layout of the wires. */
interface WiringLayout {
    /** wires between two network interfaces, placed into swim lanes. */
    p2pWires: SwimlaneWire[]
    /** wires going to the outside. */
    externalWires: ExternalWire[]
    /** number of swim lanes. */
    lanes: number
    /** width of a single swim lane. */
    laneWidth: number
}

/**
 * `Wiring` renders a wire "pane" as well as the wiring on top of it. The
 * wiring is described using `Wire` objects; basically, the wire objects
 * describe two (one) network interface DOM element to wire with each other,
 * as well as the "kind" of wire (such as "veth", "macvlan", et cetera.)
 *
 * The wire pane will automatically resize its width in order to accommodate
 * the wires, this is determined when the component layouts the wires.
 *
 * The wires connect only network interface DOM elements inside the `container`
 * element, which is the "content" component rendering the breadboard content,
 * and get laid out relative to it. This keeps the wires of several breadboards
 * on the same page apart, even if they show the same network interfaces.
 *
 * The `Wiring` needs to be triggered for re-layouting the wires by changing
 * its `layoutToken` property whenever the (separate) "content" component
 * rendering the breadboard content including the network interfaces changes
 * in its dimensions. Thus, the `Breadboard` component automatically takes
 * care of correctly triggering its `Wiring` child component.
 *
 * Please note that the wires on the wire pane will overflow to the left of
 * the pane in order to properly connect with the outlines of the network
 * interface DOM elements.
 */
export const Wiring = ({ wires, hotWires, className, layoutToken, container }: WiringProps) => {

    const domIdBase = useContextualId('')

    const [layout, setLayout] = useState<WiringLayout>()

    // Hides the tooltip of a wire when unmounting, as the wire then won't
    // tell anymore that the mouse pointer has left it.
    const pointerTooltip = usePointerTooltip()
    useEffect(() => () => pointerTooltip.hide(), [pointerTooltip])

    // Lays out the wires according to where the network interfaces have been
    // rendered, whenever the wires change or the network interfaces might have
    // moved, as signalled by a changed layout token.
    useLayoutEffect(() => {
        const nifContainer = container.current
        if (!nifContainer) {
            return
        }
        const laneWidth = parseFloat(getComputedStyle(nifContainer).getPropertyValue(laneSpacing))
            || defaultLaneWidth
        // Point-to-point wires need swim-lane layouting, while outgoing wires
        // are just going off the grid...
        const [p2pWires, lanes] = layoutWires(wires.filter(w => w.nif2Id), nifContainer)
        const externalWires = layoutExternals(wires.filter(w => !w.nif2Id), nifContainer)
        // Layout depends on measuring the rendered DOM, so state must be set here.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setLayout({ p2pWires, externalWires, lanes, laneWidth })
    }, [wires, layoutToken, container])

    // Renders the laid out wires, with the hot wires last, so that they get
    // drawn on top of all other wires; this doesn't need any new layout.
    const svgWires = useMemo(() => layout
        ? sortHotJSXElements([
            ...layout.externalWires.flatMap(ew =>
                ExternallyFacingWire(ew, layout.lanes, layout.laneWidth, domIdBase, 'wire', 'ghostwire', pointerTooltip)),
            ...layout.p2pWires.flatMap(w =>
                TwoEndedWire(w, layout.laneWidth, domIdBase, 'wire', 'ghostwire', pointerTooltip)),
        ], hotWires, domIdBase)
        : [], [layout, hotWires, domIdBase, pointerTooltip])

    // Leaves room for one extra lane for the externally facing wires.
    const width = layout ? (layout.lanes + 2) * layout.laneWidth : defaultLaneWidth

    // Render the rendered SVG wires. This additionally needs (start/end)
    // marker definitions to be also present. Now, SVG 1.x has a major design
    // deficit when it comes to styling markers using CSS in that markers need
    // to be referenced by element identifier, so the classes applied to the
    // path referencing the marker element do not carry over; one of several
    // SVG SNAFUs. We have to work around this by creating multiple versions
    // of the same marker, one for down operstate, and another one for the
    // other operstates.
    return (
        <WireArea className={className} width={width}>
            <defs>
                <pattern
                    id={`${domIdBase}${netkitStripes}`}
                    patternUnits="userSpaceOnUse"
                    width="16" height="16"
                    patternTransform="rotate(45)"
                >
                    <rect className="netkit-stripe" width="8" height="16" />
                    <rect className="netkit-band" x="8" width="8" height="16" />
                </pattern>
                <pattern
                    id={`${domIdBase}${netkitStripes}down`}
                    patternUnits="userSpaceOnUse"
                    width="16" height="16"
                    patternTransform="rotate(45)"
                >
                    <rect className="netkit-stripe-down" width="8" height="16" />
                </pattern>
                {marker(
                    `${domIdBase}${markerSpace}external`,
                    'ext-marker', 'ext-marker-down',
                    externalMarker
                )}
                {marker(
                    `${domIdBase}${markerSpace}dummy`,
                    'dummy-marker', 'dummy-marker-down',
                    culdesacMarker
                )}
                {marker(
                    `${domIdBase}${markerSpace}macvlan`,
                    'macvlan-marker', 'macvlan-marker-down',
                    macvlanMarker
                )}
                {marker(
                    `${domIdBase}${markerSpace}ipvlan`,
                    'ipvlan-marker', 'ipvlan-marker-down',
                    macvlanMarker
                )}
                {marker(
                    `${domIdBase}${markerSpace}vlan`,
                    'vlan-marker', 'vlan-marker-down',
                    macvlanMarker
                )}
                {marker(
                    `${domIdBase}${markerSpace}vxlan`,
                    'vxlan-marker', 'vxlan-marker-down',
                    macvlanMarker
                )}
            </defs>
            <g>
                {svgWires}
            </g>
        </WireArea>
    )
}
