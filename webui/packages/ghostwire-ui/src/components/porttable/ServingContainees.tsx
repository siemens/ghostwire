// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { type Containee, isPod, netnsId, type NetworkNamespace } from '../../models/gw'
import { scrollIdIntoView } from '../../utils'
import { ContaineeBadge } from '../containeebadge'
import { useContextualId } from '../idcontext'
import { usePrimaryRoute } from '../primaryroute'

/**
 * Renders the clickable containees of the network namespace serving a port
 * without any known users.
 */
export const ServingContainees = ({ netns }: { netns?: NetworkNamespace }) => {
    // Reads the route only when navigating, so that the table doesn't
    // re-render upon each location change, see PrimaryRoute.
    const route = usePrimaryRoute()
    const domIdBase = useContextualId('')

    // Navigating from one detail view to another changes the route, while
    // navigating within the full view scrolls to the network namespace.
    const navigate = (containee: Containee) => {
        const { base, detail } = route.view()
        if (!base) {
            return
        }
        if (detail) {
            route.navigate(`/${base}/${encodeURIComponent(containee.name)}`)
        }
        scrollIdIntoView(domIdBase + netnsId(
            isPod(containee) ? containee.containers[0].netns
                : containee.netns))
    }

    return netns?.containers.map(containee =>
        <ContaineeBadge
            key={`${containee.turtleNamespace}-${containee.name}`}
            button
            containee={containee}
            onClick={navigate}
        />)
}
