// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React, { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { createStore, Provider } from 'jotai'

import { Brand } from '../../components/brand'
import { BrandIcon } from '../../components/brandicon'
import { HelpViewer } from '../../components/helpviewer'

import { persistSettingsAtom } from '../settings'
import { helpBaseroute } from './chapters'
import { useHelpChapters, useHelpLandingRoute } from './helpchapters'
import { useHelpState } from './helpstate'
import { Example, FakeAppBar } from './shortcodes'


const shortcodes = { Brand, BrandIcon, Example, FakeAppBar }

/**
 * Returns a new jotai store with the well-defined settings for rendering the
 * help examples, without persisting them: in this store, all downstream
 * settings as well as the upstream settings affecting the examples start with
 * their help values, including settings defined only later, such as by lazily
 * loaded modules, and any changes stay inside the store.
 */
const newHelpStore = () => {
    const store = createStore()
    store.set(persistSettingsAtom, false)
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
