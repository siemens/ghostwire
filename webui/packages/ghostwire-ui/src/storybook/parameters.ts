// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { DiscoveryExtension, JSONObject } from '../models/gw'
import type { Setting } from '../views/settings/setting'

/** Options of the Storybook preview, see `createGhostwirePreview`. */
export interface GhostwirePreviewOptions {
    /**
     * name of the iX theme of the stories, defaulting to Ghostwire's default
     * iX theme. As in apps, the Storybook loads the theme's CSS and fonts
     * itself, such as in its `.storybook/preview.tsx`.
     */
    ixTheme?: string
    /**
     * settings with their values in all stories, which the `settings` of the
     * stories' `ghostwire` parameter override. Unlike that parameter, which
     * Storybook replaces as a whole, stories setting settings of their own keep
     * these.
     */
    settings?: readonly StorySetting[]
}

/**
 * A setting together with its value in a story, see
 * `GhostwireStoryParameters.settings`.
 */
export type StorySetting = readonly [setting: Pick<Setting<unknown>, 'key'>, value: unknown]

/**
 * The `ghostwire` parameter of stories, which Storybook merges from the
 * preview, the component, and the story parameters.
 */
export interface GhostwireStoryParameters {
    /**
     * settings with their values in the story, overriding the deterministic
     * settings that stories start with, as in the help: these are the help
     * values of the settings, if any, and otherwise the initial values of the
     * downstream settings and the stored values of the upstream settings.
     */
    settings?: readonly StorySetting[]
    /**
     * discovery result in JSON, as returned by the `GET /json` API, that
     * `useDiscovery()` returns in the story; when there isn't any, the
     * discovery is empty.
     */
    discovery?: JSONObject
    /**
     * discovery extensions parsing their data in the discovery, so that
     * `useDiscoveryExtension()` returns it in the story.
     */
    extensions?: readonly DiscoveryExtension<unknown>[]
    /** shows a discovery refresh going on, which never finishes. */
    refreshing?: boolean
    /**
     * whether containee navigation switches to the detail views of containees,
     * as in additional views (default), instead of scrolling to their network
     * namespaces, as in the upstream views.
     */
    detailsNavigation?: boolean
}
