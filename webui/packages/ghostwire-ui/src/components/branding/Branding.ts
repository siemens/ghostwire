// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import React, { useContext } from 'react'
import type { MDXContent } from 'mdx/types'

import { GhostwireIcon } from '../../icons/Ghostwire'
import type { SvgIconProps } from '../svgicon'
import { useDynVars } from '../dynvars'

/**
 * A link to legal information, such as an imprint, privacy statement, or open
 * source software notices.
 */
export interface BrandingLink {
    /** link text. */
    label: string
    /** link URL. */
    href: string
}

/**
 * A tab of the About dialog, rendering its content followed by its links.
 */
export interface AboutTab {
    /**
     * unique, URL-safe key, such as "license"; the first tab is shown at
     * "/about", the others at "/about/<key>".
     */
    key: string
    /** tab label. */
    label: string
    /**
     * MDX content, with the same shortcodes as the about content:
     * `<Brand/>`, `<BrandIcon/>`, `<AppVersion/>`, `<DiscoveryMetadata/>`, and
     * `<CaptureMode/>`.
     */
    content?: MDXContent
    /** links listed after the content, opening in new tabs. */
    links?: BrandingLink[]
}

/**
 * Branding of the app, as configured at build time. The brand name and icon
 * passed in by the Ghostwire service via the dynamic variables take precedence
 * over the build-time branding.
 */
export interface Branding {
    /** product name; shown in the app bar, title, about, and help. */
    name: string
    /**
     * product icon; shown in the app bar, about, and help. Icons can be
     * created using the `SvgIcon` component.
     */
    icon: React.ComponentType<SvgIconProps>
    /** URL of the favicon to use instead of the favicon from index.html. */
    favicon?: string
    /**
     * MDX content to render in the "About" tab of the About dialog instead of
     * the default about content. It can use the `<Brand/>`, `<BrandIcon/>`,
     * `<AppVersion/>`, `<DiscoveryMetadata/>`, and `<CaptureMode/>`
     * shortcodes.
     */
    about?: MDXContent
    /**
     * legal links, shown in a "Legal Information" tab of the About dialog
     * after its "About" tab.
     */
    links: BrandingLink[]
    /**
     * the complete, ordered list of the About dialog's tabs, taking precedence
     * over `about` and `links`. Without it, the About dialog shows an "About"
     * tab with the `about` content, or otherwise the default about content,
     * followed by a "Legal Information" tab with the `links`, if any. The
     * upstream tabs are available as `defaultAboutTabs` for reuse.
     */
    aboutTabs?: readonly AboutTab[]
    /** web app version. */
    version: string
}

/** The default Ghostwire branding. */
export const defaultBranding: Branding = {
    name: 'Ghostwire',
    icon: GhostwireIcon,
    links: [],
    version: import.meta.env.VITE_REACT_APP_GIT_VERSION,
}

const BrandingContext = React.createContext<Branding>(defaultBranding)
BrandingContext.displayName = 'Branding'

/** Provides the branding to a (sub)tree of components. */
export const BrandingProvider = BrandingContext.Provider

/** Returns the branding of the app. */
export const useBranding = () => useContext(BrandingContext)

/**
 * Returns the brand name: either the brand name passed in by the Ghostwire
 * service or otherwise the build-time brand name.
 */
export const useBrandName = () => {
    const { brand } = useDynVars()
    const { name } = useBranding()
    return brand ? String(brand) : name
}
