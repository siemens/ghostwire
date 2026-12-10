// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { useCallback } from 'react'

import { type Containee, isPod, netnsId } from '../../models/gw'
import { scrollIdIntoView } from '../../utils'
import { useContextualId } from '../idcontext'
import { usePrimaryRoute } from './primaryroute'

/**
 * Returns a handler for navigating to a containee, such as when users click on
 * a containee badge: in a detail view, the handler switches to the detail view
 * of the containee; in any view, it scrolls to the network namespace of the
 * containee.
 *
 * As the handler reads the route only when navigating, the components using
 * this hook don't re-render upon each location change, see PrimaryRoute.
 */
export const useContaineeNavigation = () => {
    const route = usePrimaryRoute()
    const domIdBase = useContextualId('')
    return useCallback((containee: Containee) => {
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
    }, [route, domIdBase])
}
