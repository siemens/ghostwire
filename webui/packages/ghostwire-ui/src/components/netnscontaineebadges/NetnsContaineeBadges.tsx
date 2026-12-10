// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import styled from '@emotion/styled'

import { FullScreenIcon } from '../../icons/ix/FullScreen'
import {
    type Containee, containeeKey, containeesOfNetns, groupContainees, type NetworkNamespace,
    sortContaineesByName,
} from '../../models/gw'
import { ContaineeBadge } from '../containeebadge'

// Lays out the containee badges listed along the top edge of a network
// namespace card; as the badges are immediate children, their specific element
// type doesn't matter.
const Badges = styled('div')(({ theme }) => ({
    position: 'relative',
    marginBottom: theme.spacing(2),
    display: 'flex',
    flexWrap: 'wrap',
    '& > *': {
        flex: '0 0 auto',
        margin: theme.spacing(1),
        marginBottom: 0,
    },
}))

export interface NetnsContaineeBadgesProps {
    /** network namespace with the containees to render. */
    netns: NetworkNamespace
    /** renders the badges as buttons for zooming into their containees. */
    zoomable?: boolean
    /** called when users click on a zoomable badge. */
    onZoom?: (containee: Containee) => void
    /** hides the capture buttons of the badges. */
    hideCapture?: boolean
}

/**
 * Renders the containees of a network namespace as badges, with same-named
 * stand-alone processes as single badges.
 */
export const NetnsContaineeBadges = ({ netns, zoomable, onZoom, hideCapture }: NetnsContaineeBadgesProps) =>
    <Badges>
        {groupContainees(containeesOfNetns(netns).sort(sortContaineesByName))
            .map(members =>
                <ContaineeBadge
                    containee={members[0]}
                    members={members}
                    key={containeeKey(members[0])}
                    capture
                    hideCapture={hideCapture}
                    button={zoomable}
                    angled={zoomable}
                    endIcon={zoomable && <FullScreenIcon />}
                    onClick={zoomable ? onZoom : undefined}
                />)}
    </Badges>
