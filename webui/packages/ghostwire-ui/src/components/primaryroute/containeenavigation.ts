// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { createContext, useCallback, useContext } from 'react'

import { type Containee, isPod, netnsId } from '../../models/gw'
import { scrollIdIntoView } from '../../utils'
import { useContextualId } from '../idcontext'
import { usePrimaryRoute } from './primaryroute'

/** The views showing the details or the wiring of a containee. */
export type ContaineeView = 'n' | 'w'

/**
 * Returns the route of the detail view (default) or the wiring view of the
 * specified containee, such as `/n/foo`, for instance for links.
 */
export const containeeRoute = (containee: Containee, view: ContaineeView = 'n') =>
    `/${view}/${encodeURIComponent(containee.name)}`

/**
 * Tells the containee navigation of the components inside it to switch to
 * the detail views of containees, instead of scrolling to their network
 * namespaces in the current view, such as in the additional views of
 * downstream builds.
 */
export const DetailsNavigationContext = createContext(false)
DetailsNavigationContext.displayName = 'DetailsNavigation'

/**
 * Returns a handler for navigating to a containee, such as when users click on
 * a containee badge: in a detail view, the handler switches to the detail view
 * of the containee; in any view, it scrolls to the network namespace of the
 * containee. Inside a {@link DetailsNavigationContext}, it switches to the
 * detail view of the containee instead.
 *
 * As the handler reads the route only when navigating, the components using
 * this hook don't re-render upon each location change, see PrimaryRoute.
 */
export const useContaineeNavigation = () => {
    const route = usePrimaryRoute()
    const domIdBase = useContextualId('')
    const toDetails = useContext(DetailsNavigationContext)
    return useCallback((containee: Containee) => {
        if (toDetails) {
            route.navigate(containeeRoute(containee))
            return
        }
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
    }, [route, domIdBase, toDetails])
}

/**
 * Returns a handler for showing the detail view (default) or the wiring view
 * of a containee from any view, such as the `onClick` handler of a containee
 * badge acting as a button.
 */
export const useShowContainee = () => {
    const route = usePrimaryRoute()
    return useCallback(
        (containee: Containee, view: ContaineeView = 'n') => route.navigate(containeeRoute(containee, view)),
        [route])
}
