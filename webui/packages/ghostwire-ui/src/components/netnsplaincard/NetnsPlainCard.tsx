// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { memo, useState } from 'react'

import { Box, styled } from '@mui/material'
import { Tooltip } from '../tooltip'
import { Paper } from '@mui/material'
import { IxIconButton, IxIconToggleButton, IxTooltip } from '@siemens/ix-react'
import { iconFullScreen, iconRoute } from '@siemens/ix-icons/icons'
import FullScreenIcon from '../../icons/ix/FullScreen'

import { ContaineeBadge } from '../containeebadge'
import { type PrimitiveContainee, containeeKey, netnsId, type NetworkNamespace, orderNifByName, type NetworkInterface, type AddressFamilySet, containeesOfNetns, sortContaineesByName, type Containee, groupContainees } from '../../models/gw'
import { useContextualId } from '../idcontext'
import { NifBadge } from '../nifbadge'
import { NifNavigator } from '../nifnavigator'
import { CaptureMultiIconUrl } from '../../icons/CaptureMulti'
import { CaptureMultiOnIconUrl } from '../../icons/CaptureMultiOn'
import { TargetCapture } from '../targetcapture'
import { useDynVars } from '../dynvars'
import useId from '../../hooks/id/id'


// During development The (Capturing) Monolith can be enabled using
// VITE_APP_ENABLE_MONOLITH.
const forceMonolith = !!import.meta.env.VITE_APP_ENABLE_MONOLITH


const NetnsPaper = styled(Paper)(({ theme }) => ({
    // All information on a paper (card) for a network namespace gets the
    // usual inner padding between information and the paper edges.
    padding: theme.spacing(2),
    // when scrolled into view, keep some distance to the top edge.
    scrollMarginTop: theme.spacing(1),
}))

// Style the containees which are listed in form of badges along the top
// edge of any network namespace card.
const Containees = styled('div')(({ theme }) => ({
    position: 'relative',
    left: -theme.spacing(1),
    marginBottom: theme.spacing(2),
    display: 'flex',
    flexWrap: 'wrap',
    // Since CSS flex boxes don't offer "collapsible margins", we have to
    // emulate them by offsetting the margins by half the desired spacing
    // between the flex items (the containees). See also:
    // https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_Flexible_Box_Layout/Mastering_Wrapping_of_Flex_Items
    margin: -theme.spacing(1),
    // For correctly spacing the list of containees, we assume that the
    // BoxedBadge components are immediate children of the containees
    // "container"; thus, we don't care about the specific element type, but
    // simply apply to the immediate children.
    '& > *': {
        flex: '0 0 auto',
        margin: theme.spacing(1),
        marginBottom: 0,
    }
}))

// A two-column grid is used for rendering network interfaces: bridges end
// up in the "left column", while any other network interface ends up in the
// "right column". However, we actually use *three* columns, where the first
// column is used to consume any available surplus space, the second column
// takes the role of the "left column", and the third column is the "right
// column".
const Nifs = styled('div')(({ theme }) => ({
    width: '100%',
    // Turns out that grids are quite versatile without the overhead of
    // tables, when the specialities of tables and their cells are note
    // required (or even causing issues).
    display: 'grid',
    // We use an empty first column which despite being empty swallows any
    // available surplus horizontal space. This ensures that especially
    // the network interface grid children won't be stretched horizontally
    // beyond what really is necessary to fit all network interfaces into
    // the third column, yet the column will make enough room to
    // accommodate the network interface badges.
    gridAutoColumns: '1fr auto auto',
    gridAutoRows: 'auto',
    columnGap: 0, // ...must be zero to avoid visible background gap
    rowGap: theme.spacing(1),
}))

const RoutingEtc = styled('div')(({ theme }) => ({
    gridColumn: '1/2',
    justifySelf: 'end',
    alignSelf: 'stretch',

    display: 'flex',
    alignItems: 'center',

    marginRight: theme.spacing(1),
    borderWidth: `1px`,
    borderStyle: `dotted`,
    borderColor: theme.palette.divider,
    borderRightWidth: 0,
    borderTopLeftRadius: theme.spacing(1),
    borderBottomLeftRadius: theme.spacing(1),
}))

// Either a single network interface or a "placeholder" for a list of bridge
// port network interfaces ("enslaved network interfaces").
const Nif = styled('div')(({ theme }) => ({
    gridColumn: '3/4',
    justifySelf: 'stretch',
    // Ensure that the "cell" in which the nif badge sits will correctly
    // stretch to fill the column height; this covers the situation where
    // there is only a single network interface controlled by a bridge and
    // the bridge badge needs multiple lines, such as due to an alias name
    // and not enough horizontal room to render the bridge badge on a single
    // line.
    alignSelf: 'stretch',
    '&.empty': {
        justifySelf: 'stretch',
        alignSelf: 'stretch',
        background: theme.palette.bridgepaper,
        borderTop: `1px solid ${theme.palette.divider}`,
        paddingTop: theme.spacing(1),
        borderBottom: `1px solid ${theme.palette.divider}`,
        paddingBottom: theme.spacing(1),
    },
    '&.bridged': {
        background: theme.palette.bridgepaper,
    },
}))

// Bridge network interfaces end up in the "left column", which actually is
// the second column, as the first column is solely for eating up surplus
// free horizontal space. 
const Bridge = styled(Nif)(({ theme }) => ({
    gridColumn: '2/3',
    justifySelf: 'stretch',
    alignSelf: 'stretch',
    borderTop: `1px solid ${theme.palette.divider}`,
    borderLeft: `1px solid ${theme.palette.divider}`,
    borderBottom: `1px solid ${theme.palette.divider}`,
    borderTopLeftRadius: theme.spacing(1),
    borderBottomLeftRadius: theme.spacing(1),
    paddingTop: theme.spacing(1),
    paddingLeft: theme.spacing(1),
    paddingBottom: theme.spacing(1),
    paddingRight: theme.spacing(2),
    background: theme.palette.bridgepaper,

    '& > span, & > span > span': {
        width: '100%',
    },

    '& .nifcaptureicon': {
        background: theme.palette.background.paper,
    },

    // Allow the nif badge itself to take on the paper background regardless of
    // whether the badge is inside a bridge "row" or not.
    '& > span > span, & > span > button': {
        background: theme.palette.background.paper,
    },
}))

const BridgePort = styled(Nif)(({ theme }) => ({
    //  Flex box containing a set of network interfaces enslaved to a bridge.
    //  This flex box is placed in the "right column" next to its bridge network
    //  interface.
    borderTop: `1px solid ${theme.palette.divider}`,
    paddingTop: theme.spacing(1),
    borderBottom: `1px solid ${theme.palette.divider}`,
    paddingBottom: theme.spacing(1),
    display: 'flex',
    flexDirection: 'column',
    flexWrap: 'nowrap',
    alignItems: 'stretch',
    background: theme.palette.bridgepaper,

    // place a "gutter" between adjacent port network interfaces of the same
    // bridge. As we're inside a column-oriented flex box, this can be done
    // easily using a top margin, no need for another grid. 
    '& > span + span': {
        marginTop: theme.spacing(1),
    },

    '& > span > button, & > span > span, & .nifcaptureicon': {
        background: theme.palette.background.paper,
    },
}))

const StretchedNif = styled(NifNavigator)(() => ({
    width: '100%',
}))

const CardButtonBox = styled(Box)(({ theme }) => ({
    float: 'right',
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--si-sys-sizing-spacing-x-20, 4px)',
    // Move the right-floated button partly back into the padding, as the
    // button has a "corona" and we thus get a more pleasing visual
    // alignment, especially with the tentant (boxed entity) badges along
    // the top of the network namespace card.
    position: 'relative',
    top: theme.spacing(-0.5),
    right: theme.spacing(-0.5),
}))

// The button for capturing from the selected network interfaces fades in when
// starting to select network interfaces, and fades out again when done. While
// hidden, users can neither click nor focus it.
const CaptureSelected = styled('span')(() => ({
    opacity: 0,
    visibility: 'hidden',
    transition: 'opacity 500ms cubic-bezier(0.4, 0, 0.2, 1), visibility 500ms',
    '&.shown': {
        opacity: 1,
        visibility: 'visible',
    },
}))

export interface NetnsPlainCardProps {
    /** 
     * network namespace object (with tons of information thanks to the
     * Ghostwire discovery engine), but only the information about the boxed
     * entities (containers, et cetera) and the network interfaces is used
     * and rendered.
     */
    netns: NetworkNamespace
    /**
     * callback triggering when the user clicks on the zoom button for this
     * network namespace card. The zoom button only gets shown when the onZoom
     * callback is set, otherwise it won't be rendered at all.
     */
    onNetnsZoom?: (netns: NetworkNamespace, fragment?: string) => void
    /**
     * callback triggering when the user clicks on the zoom button of one of
     * the containee cards.
     */
    onContaineeZoom?: (containee: PrimitiveContainee) => void
    /** 
     * callback triggering when the user chooses to navigate from one network
     * interface to another related network interface, such as a VETH peer,
     * MACVLAN (slave), MACVLAN master, et cetera.
     */
    onNavigation?: (nif: NetworkInterface) => void
    /** 
     * the IP address family/families to show (filter *through*, as opposed to
     * filtering *out*). If left undefined, then it defaults to showing both
     * IPv4 and IPv6.
     */
    families?: AddressFamilySet
    /** CSS class name(s). */
    className?: string
}

/**
 * Component `NetnsPlainCard` renders the network interfaces of a network
 * interface on a card (a piece of paper), for use in the wiring view. It
 * shows the following details:
 * - contained entities, such as containers and stand-alone processes.
 * - (hierarchical) list of network interfaces: plain network interfaces, but
 *   without any details, such as addresses. Enslaved bridge network
 *   interfaces are shown as "under the bridge" ;)
 *
 * When compared to a `NetnsDetailCard`, this component doesn't render
 * additional details, such as routes, interface addresses, transport ports,
 * et cetera.
 *
 * This component does neither do zooming in nor navigation, but leaves that
 * up to its parent. Use the callbacks, Luke!
 *
 * The card is memoized, so that it re-renders only when its properties
 * change, but not whenever its breadboard re-renders, such as when the
 * breadboard highlights a different card.
 */
export const NetnsPlainCard = memo(({ netns, onNavigation, onNetnsZoom, onContaineeZoom, families, className }: NetnsPlainCardProps) => {

    const netnsid = useContextualId(netnsId(netns))
    const routingId = useId('netnsrouting-')
    const zoomId = useId('netnszoom-')
    const selectId = useId('netnsselect-')

    // Is capturing enabled in the UI?
    const { enableMonolith } = useDynVars()

    const [selectNifs, setSelectNifs] = useState(false)
    const [selectedNifs, setSelectedNifs] = useState<string[]>([])

    const nifsWithoutBridgePorts = Object.values(netns.nifs)
        .filter(nif => !nif.master || nif.master.kind !== 'bridge')
        .sort(orderNifByName)

    const handleRouting = () => {
        onNetnsZoom?.(netns, 'routes')
    }

    // keep an up-to-date list of selected network interfaces in this network
    // namespace.
    const handleNifChange = (checked: boolean, nif: NetworkInterface) => {
        const idx = selectedNifs.indexOf(nif.name)
        if (checked) {
            if (idx >= 0) {
                return
            }
            setSelectedNifs([...selectedNifs, nif.name])
            return
        }
        if (idx < 0) {
            return
        }
        const dup = [...selectedNifs]
        dup.splice(idx, 1)
        setSelectedNifs(dup)
    }

    // Render the individual network interfaces, with bridge network
    // interfaces "bridging" their port ("enslaved") network interfaces.
    const renderNifs = () => {
        let row: number = 0
        const nifs = nifsWithoutBridgePorts.map(nif => {
            row++
            if (nif.kind !== 'bridge') {
                // a "stand-alone" network interface which isn't a port of a
                // bridge...
                return <Nif
                    key={nif.name}
                    style={{ gridRow: `${row}/${row + 1}` }}
                >
                    <StretchedNif
                        nif={nif}
                        capture={!selectNifs}
                        nifCheck={selectNifs}
                        checked={selectedNifs.includes(nif.name)}
                        anchor
                        stretch
                        alignRight
                        onNavigation={onNavigation}
                        onChange={handleNifChange}
                        families={families}
                    />
                </Nif>
            }
            const slaves = nif.slaves || []
            // Note that a bridge nif badge won't ever be navigateable...
            const bridge = [<Bridge
                key={nif.name}
                style={{ gridRow: `${row}/${row + 1}` }}
            >
                <NifBadge
                    nif={nif}
                    capture={!selectNifs}
                    nifCheck={selectNifs}
                    checked={selectedNifs.includes(nif.name)}
                    anchor
                    families={families}
                    onChange={handleNifChange}
                />
            </Bridge>]
            // If the bridge has ports, then render them and place them into the
            // right column; make sure to classify the first and last port
            // network interface, so we can add some visual separation from
            // other network interfaces not belonging to the same bridge as we
            // do.
            if (slaves.length) {
                // to quote Curious Marc: "big ouchie" ... do sort the bridge
                // ports (slaves), so they don't swap places between refreshes;
                // above, we only sorted the overall list of network interfaces,
                // but not the individual relationship sets.
                const ports = [...slaves].sort(orderNifByName)
                return bridge.concat([
                    <BridgePort
                        key={`port/${nif.name}`}
                        className={"bridged"}
                        style={{ gridRow: `${row}/${row + 1}` }}
                    >
                        {ports.map(nif =>
                            <NifNavigator
                                key={nif.name}
                                nif={nif}
                                capture={!selectNifs}
                                nifCheck={selectNifs}
                                checked={selectedNifs.includes(nif.name)}
                                anchor
                                families={families}
                                stretch
                                alignRight
                                onNavigation={onNavigation}
                                onChange={handleNifChange}
                            />

                        )}
                    </BridgePort>])
            }
            // In case there are currently no bridge port, still render an
            // "empty" element, so we get the visual separation properly
            // applied.
            return bridge.concat([<Nif
                key={`noport/${nif.name}`}
                className="empty"
                style={{ gridRow: `${row}/${row + 1}` }}
            />])
        }).flat()
        nifs.push(
            <RoutingEtc key="routing" style={{ gridRow: `1/${row + 1}` }}>
                <IxIconButton
                    id={routingId}
                    variant="subtle-tertiary"
                    icon={iconRoute}
                    aria-label="show routing"
                    onClick={handleRouting}
                />
                <IxTooltip for={`#${routingId}`}>show routing</IxTooltip>
            </RoutingEtc>)
        return nifs
    }

    // bubble up the zoom navigation, adding the network namespace object to
    // zoom into.
    const handleZoom = () => {
        onNetnsZoom?.(netns)
    }

    return (
        <NetnsPaper id={netnsid} className={className}>
            <Box sx={{ position: 'relative' }}>
                <CardButtonBox>
                    <Box sx={{ display: (enableMonolith || forceMonolith) ? 'flex' : 'none', alignItems: 'center' }}>
                        <CaptureSelected className={selectNifs ? 'shown' : undefined}>
                            <Tooltip title="start capture from selected network interfaces">
                                <span>
                                    <TargetCapture
                                        target={netns}
                                        targetNifs={selectedNifs}
                                        disabled={!selectNifs || !selectedNifs.length}
                                    />
                                </span>
                            </Tooltip>
                        </CaptureSelected>
                        <IxIconToggleButton
                            id={selectId}
                            variant="subtle-tertiary"
                            icon={selectNifs ? CaptureMultiOnIconUrl : CaptureMultiIconUrl}
                            aria-label="select network interfaces for capture"
                            pressed={selectNifs}
                            onPressedChange={(event) => setSelectNifs(event.detail)}
                        />
                        <IxTooltip for={`#${selectId}`}>
                            {!selectNifs
                                ? "select network interfaces for capture"
                                : "exit selecting network interfaces for capture"}
                        </IxTooltip>
                    </Box>
                    {/* only render the zoom button when there's a callback for it ;) */}
                    {onNetnsZoom && <>
                        <IxIconButton
                            id={zoomId}
                            variant="subtle-tertiary"
                            icon={iconFullScreen}
                            aria-label="show only this network namespace"
                            onClick={handleZoom}
                        />
                        <IxTooltip for={`#${zoomId}`}>show only this network namespace</IxTooltip>
                    </>}
                </CardButtonBox>

                {/* render the containees of this network namespace, with
                    same-named stand-alone processes as single badges. */}
                <Containees>
                    {groupContainees(containeesOfNetns(netns).sort(sortContaineesByName))
                        .map(members =>
                            <ContaineeBadge
                                containee={members[0]}
                                members={members}
                                key={containeeKey(members[0])}
                                angled
                                button
                                capture
                                hideCapture={selectNifs}
                                endIcon={<FullScreenIcon />}
                                onClick={onContaineeZoom as (_: Containee) => void}
                            />)}
                </Containees>

                {/* and finally render all the network interfaces in this namespace */}
                <Nifs>{renderNifs()}</Nifs>
            </Box>
        </NetnsPaper >
    );
})
NetnsPlainCard.displayName = 'NetnsPlainCard'

export default NetnsPlainCard
