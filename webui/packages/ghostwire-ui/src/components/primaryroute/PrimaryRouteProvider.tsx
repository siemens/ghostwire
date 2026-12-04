// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { type ReactNode, useLayoutEffect, useMemo, useRef } from 'react'
import { type Location, useLocation, useNavigate } from 'react-router-dom'

import { type PrimaryRoute, PrimaryRouteContext, viewSegments } from './primaryroute'

export interface PrimaryRouteProviderProps {
    /**
     * location of the primary view, such as the location of the view below an
     * overlay; defaults to the router's current location.
     */
    location?: Location
    children: ReactNode
}

/**
 * Provides the access to the route of the primary view to the components
 * below, using `usePrimaryRoute`. While this provider re-renders upon location
 * changes, the access it provides stays the same, so that the components using
 * it don't re-render.
 */
export const PrimaryRouteProvider = ({ location, children }: PrimaryRouteProviderProps) => {
    const routerLocation = useLocation()
    const navigate = useNavigate()

    const latest = useRef({ location: location ?? routerLocation, navigate })
    useLayoutEffect(() => {
        latest.current = { location: location ?? routerLocation, navigate }
    })

    const route = useMemo<PrimaryRoute>(() => ({
        view: () => viewSegments(latest.current.location.pathname),
        navigate: (to: string) => { void latest.current.navigate(to) },
    }), [])

    return <PrimaryRouteContext.Provider value={route}>{children}</PrimaryRouteContext.Provider>
}
