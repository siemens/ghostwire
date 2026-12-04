// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { createContext, useContext } from 'react'
import { matchPath } from 'react-router-dom'

/**
 * The path segments of the route of a view, such as "n" and "mock_bar_1" for
 * "/n/mock_bar_1", or only the base segment "n" for "/n".
 */
export interface ViewSegments {
    /** first path segment, identifying the view, such as "n" or "w". */
    base?: string
    /** optional second path segment, such as a containee name. */
    detail?: string
}

/** Returns the view segments of the specified route pathname. */
export const viewSegments = (pathname: string): ViewSegments => {
    const detailed = matchPath('/:base/:detail', pathname)
    if (detailed) {
        return { base: detailed.params.base, detail: detailed.params.detail }
    }
    return { base: matchPath('/:base', pathname)?.params.base }
}

/**
 * Access to the route of the primary view, that is, the view below any
 * overlay of the application menu, for use in event handlers.
 *
 * React Router re-renders all components using its hooks, such as `useMatch`
 * and `useNavigate`, upon every change of the browser location, also when
 * only opening an overlay or navigating to a hash. In busy views, such as the
 * details of all network namespaces with their many tables, these re-renders
 * took seconds on slow systems, delaying the overlays and the scrolling. Thus,
 * the components of the views read the route only when handling user events,
 * using this access, which stays the same and thus doesn't cause re-renders.
 * Anything the components need from the route for rendering, they get from
 * their views as properties instead.
 */
export interface PrimaryRoute {
    /** returns the view segments of the current route of the primary view. */
    view: () => ViewSegments
    /** navigates to the specified path, like the function from `useNavigate`. */
    navigate: (to: string) => void
}

export const PrimaryRouteContext = createContext<PrimaryRoute | null>(null)

/**
 * Returns the access to the route of the primary view, which needs a
 * `PrimaryRouteProvider` further up.
 */
export const usePrimaryRoute = (): PrimaryRoute => {
    const route = useContext(PrimaryRouteContext)
    if (!route) {
        throw new Error('usePrimaryRoute must be used within a PrimaryRouteProvider')
    }
    return route
}
