// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import type { NetworkNamespace } from '../../models/gw'
import { ContaineeBadge } from '../containeebadge'
import { useContaineeNavigation } from '../primaryroute'

/**
 * Renders the clickable containees of the network namespace serving a port
 * without any known users.
 */
export const ServingContainees = ({ netns }: { netns?: NetworkNamespace }) => {
    const navigate = useContaineeNavigation()

    return netns?.containers.map(containee =>
        <ContaineeBadge
            key={`${containee.turtleNamespace}-${containee.name}`}
            button
            containee={containee}
            onClick={navigate}
        />)
}
