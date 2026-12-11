// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React, { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { createStore, Provider } from 'jotai'

import { Brand } from '../../components/brand'
import { BrandIcon } from '../../components/brandicon'
import { HelpViewer } from '../../components/helpviewer'

import { containeesCutoffAtom, filterCaseSensitiveAtom, filterPatternAtom, filterRegexpAtom, navigatorCollapsedSectionsAtom, nifsCutoffAtom, persistSettingsAtom, portsCutoffAtom, routesCutoffAtom, showEmptyNetnsAtom, showIpv4Atom, showIpv6Atom, showLoopbackAtom, showMACAtom, showNamespaceIdsAtom, showSandboxesAtom } from '../settings'
import { helpBaseroute } from './chapters'
import { useHelpChapters, useHelpLandingRoute } from './helpchapters'
import { useHelpState } from './helpstate'
import { Example, FakeAppBar } from './shortcodes'


const shortcodes = { Brand, BrandIcon, Example, FakeAppBar }

/**
 * Returns a new jotai store with the well-defined settings for rendering the
 * help examples, without persisting them.
 */
const newHelpStore = () => {
    const store = createStore()
    store.set(persistSettingsAtom, false)
    store.set(showLoopbackAtom, false)
    store.set(showEmptyNetnsAtom, false)
    store.set(showMACAtom, true)
    store.set(showIpv4Atom, true)
    store.set(showIpv6Atom, true)
    store.set(containeesCutoffAtom, 100)
    store.set(portsCutoffAtom, 100)
    store.set(routesCutoffAtom, 100)
    store.set(nifsCutoffAtom, 100)
    store.set(showSandboxesAtom, false)
    store.set(showNamespaceIdsAtom, true)
    store.set(filterPatternAtom, "")
    store.set(filterCaseSensitiveAtom, false)
    store.set(filterRegexpAtom, false)
    store.set(navigatorCollapsedSectionsAtom, [])
    return store
}

/**
 * Render the detailed help (chapters). The table of contents and the search
 * are shown by the `HelpPane`, which gets the sections of the chapter shown
 * through an outer `HelpStateProvider`, which in turn passes the search query
 * for highlighting the matches in the chapter shown.
 *
 * Note: the help viewer already handles overflow/scrolling itself (it has to).
 * It also does proper themed margins.
 *
 * Note 2: To ensure deterministic rendering with respect to user configurable
 * settings, the help viewer supplies its own jotai store with well-defined
 * settings.
 */
export const Help = () => {
    const chapters = useHelpChapters()
    const helpState = useHelpState()
    const [store] = useState(newHelpStore)

    return <Provider store={store}>
        <HelpViewer
            chapters={chapters}
            baseroute={helpBaseroute}
            shortcodes={shortcodes as { [key: string]: React.ComponentType<unknown> }}
            onSections={helpState?.setSections}
            highlight={helpState?.search}
            style={{ overflow: 'visible' }}
        />
    </Provider>
}

/**
 * Redirects to the help's landing page, that is, its first chapter, keeping
 * any section to navigate to.
 */
export const HelpLanding = () => {
    const { hash } = useLocation()
    return <Navigate replace to={{ pathname: useHelpLandingRoute(), hash }} />
}
