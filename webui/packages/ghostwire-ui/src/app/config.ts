// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type React from 'react'

import { defaultBranding, type Branding } from '../components/branding'
import type { HelpChapter } from '../components/helpviewer'
import type { DiscoveryExtension } from '../models/gw'

/** Configuration of the integrated help. */
export interface GhostwireHelpConfig {
    /**
     * the help chapters, in order, completely replacing the default help
     * chapters; the first chapter is the help's landing page. The default
     * help chapters are available as `defaultHelpChapters` from
     * `ghostwire-ui/help` for reuse.
     */
    chapters?: readonly HelpChapter[]
}

/** Configuration of the discovery. */
export interface GhostwireDiscoveryConfig {
    /**
     * the discovery extensions parsing additional data in the discovery API
     * results, see `defineDiscoveryExtension`; their data is available using
     * `useDiscoveryExtension`.
     */
    extensions?: readonly DiscoveryExtension<unknown>[]
}

/**
 * Placement of an additional view's item in the application menu: directly
 * before or after the item of another view, either an upstream view – `w`
 * (Wiring), `lochla` (Host Ports), `n` (Details), and `help` (Help) – or another
 * additional view.
 */
export type GhostwireViewPlacement =
    | { before: string, after?: never }
    | { after: string, before?: never }

/**
 * Properties passed to the components of additional views: views offering the
 * header's screenshot button (`snapshot`) attach the passed ref to the element
 * to capture.
 */
export interface GhostwireViewProps {
    /** reference to the element to take screenshots of, if enabled. */
    ref?: React.Ref<HTMLDivElement>
}

/**
 * An additional primary view of downstream builds, shown at the route
 * `/<key>`, together with its item in the application menu.
 */
export interface GhostwireView {
    /**
     * unique, URL-safe key consisting of letters, digits, "-", and "_"; the
     * view is shown at `/<key>`, as well as at the routes below it. The keys
     * of the upstream views and overlays, `w`, `n`, `lochla`, `help`,
     * `settings`, and `about`, are reserved.
     */
    key: string
    /** label of the view's item in the application menu. */
    label: string
    /** optional tooltip of the view's menu item. */
    tooltip?: string
    /**
     * icon of the view's menu item: an iX icon, such as `iconInfo` from
     * `@siemens/ix-icons/icons`, or the data URL of an icon, such as
     * `NetnsIconUrl` from `ghostwire-ui/icons`.
     */
    icon: string
    /**
     * component rendering the view's content. Inside the view, containee
     * badges and the other components navigating to containees switch to the
     * containees' detail views.
     */
    component: React.ComponentType<GhostwireViewProps>
    /**
     * optional placement of the view's menu item, such as `{ after: 'w' }`;
     * defaults to before the help. Views placed relative to the same view keep
     * their configured order, and views placed relative to another additional
     * view move together with it.
     */
    placement?: GhostwireViewPlacement
    /**
     * shows the containee navigator pane with the containee filter next to the
     * view, like next to the wiring and details views; the navigator links to
     * the detail views of the containees. Views get the filter using
     * `useContaineeFilter`.
     */
    navigator?: boolean
    /**
     * offers the header's screenshot button for the view; the view's component
     * gets passed a `ref` to attach to the element to take screenshots of.
     */
    snapshot?: boolean
}

/**
 * Configuration of the Ghostwire app, allowing downstream builds to change
 * the iX theme, the branding, and the help, as well as to add discovery
 * extensions and views. Any configuration elements left out default to
 * Ghostwire's defaults.
 */
export interface GhostwireAppConfig {
    /** branding of the app. */
    branding?: Partial<Branding>
    /** the integrated help. */
    help?: GhostwireHelpConfig
    /**
     * name of the iX theme, defaulting to "community". The whole web UI
     * derives its colors and typography from the iX theme's design tokens, so
     * downstream builds can switch to a different iX theme, such as a brand
     * theme, after loading its CSS.
     */
    ixTheme?: string
    /** the discovery. */
    discovery?: GhostwireDiscoveryConfig
    /**
     * additional primary views, with their items in the application menu
     * placed according to their placements, by default between the upstream
     * views and the help, in the order given.
     */
    views?: readonly GhostwireView[]
}

/**
 * Returns the branding of the configuration, with any missing branding
 * elements set to their defaults.
 */
export const resolveBranding = (config: GhostwireAppConfig): Branding => ({
    ...defaultBranding,
    ...Object.fromEntries(
        Object.entries(config.branding ?? {}).filter(([, value]) => value !== undefined)),
} as Branding)
