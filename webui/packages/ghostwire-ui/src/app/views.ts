// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { createContext, useContext } from 'react'

import { routeKeyedItemsProblem } from '../utils/routekeys'
import type { GhostwireView } from './config'
import { menuOrder, upstreamMenuKeys } from './menuorder'

// The first route segments of the upstream views and overlays.
const reservedKeys = new Set<string>([...upstreamMenuKeys, 'settings', 'about'])

const viewProblem = ({ key, label, icon, component }: GhostwireView) =>
    reservedKeys.has(key) ? 'is reserved'
        : typeof label !== 'string' ? 'lacks a label'
            : typeof icon !== 'string' ? 'lacks an icon'
                : typeof component !== 'function' && (typeof component !== 'object' || component === null)
                    ? 'lacks a component'
                    : undefined

/**
 * Returns the configured additional views, if any. Misconfigured views, such
 * as with duplicate, reserved, or not URL-safe keys, or with placements
 * relative to unknown views, get logged as a console error, falling back to
 * no additional views.
 */
export const resolveViews = (views?: readonly GhostwireView[]): readonly GhostwireView[] => {
    if (views === undefined || (Array.isArray(views) && views.length === 0)) {
        return []
    }
    let problem = routeKeyedItemsProblem(views, view => view.key, viewProblem)
    if (!problem) {
        try {
            menuOrder(views)
        } catch (error) {
            problem = (error as Error).message
        }
    }
    if (problem) {
        console.error(`invalid views configuration: ${problem}; showing no additional views instead`)
        return []
    }
    return views
}

const ViewsContext = createContext<readonly GhostwireView[]>([])
ViewsContext.displayName = 'Views'

/** Provides the additional views to the app's routes and menu. */
export const ViewsProvider = ViewsContext.Provider

/** Returns the additional views. */
export const useViews = () => useContext(ViewsContext)
