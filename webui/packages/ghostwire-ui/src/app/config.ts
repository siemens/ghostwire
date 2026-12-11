// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { defaultBranding, type Branding } from '../components/branding'
import type { HelpChapter } from '../components/helpviewer'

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

/**
 * Configuration of the Ghostwire app, allowing downstream builds to change
 * the iX theme, the branding, and the help. Any configuration elements left
 * out default to Ghostwire's defaults.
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
