// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { type ReactNode, useState } from 'react'

import { Provider } from 'jotai'

import type { GhostwireStoryParameters, StorySetting } from './parameters'
import {
    discoveryExtensionsAtom, discoveryRefreshingStatusAtom, discoveryResultAtom,
} from '../components/discovery/disco'
import { fromjson } from '../models/gw'
import { atomOf, newDeterministicStore, type Setting } from '../views/settings/setting'

// Returns a new store for a story, with the preview's settings, and the
// story's settings and discovery.
const newStoryStore = (previewSettings: readonly StorySetting[], {
    settings = [], discovery, extensions = [], refreshing = false,
}: GhostwireStoryParameters) => {
    const store = newDeterministicStore()
    for (const [setting, value] of [...previewSettings, ...settings]) {
        store.set(atomOf(setting as Setting<unknown>), value)
    }
    store.set(discoveryExtensionsAtom, extensions)
    if (discovery) {
        store.set(discoveryResultAtom, fromjson(discovery, extensions))
    }
    store.set(discoveryRefreshingStatusAtom, refreshing)
    return store
}

export interface StoryStoreProps {
    /** the settings of all stories, see `GhostwirePreviewOptions.settings`. */
    previewSettings?: readonly StorySetting[]
    /** the story's `ghostwire` parameter. */
    parameters: GhostwireStoryParameters
    children?: ReactNode
}

/**
 * Renders its children with a new store of their own, so that stories don't
 * share any state. Remount using a key to get a new store.
 */
export const StoryStore = ({ previewSettings = [], parameters, children }: StoryStoreProps) => {
    const [store] = useState(() => newStoryStore(previewSettings, parameters))
    return <Provider store={store}>{children}</Provider>
}
