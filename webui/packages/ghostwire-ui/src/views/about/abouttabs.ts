// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useMemo } from 'react'
import type { MDXContent } from 'mdx/types'

import { type AboutTab, type Branding, useBranding } from '../../components/branding'
import { routeKeyedItemsProblem } from '../../utils/routekeys'

// As the "about" markdown text is very short, we don't import it lazily, but
// directly and thus synchronously (for a suitable definition of "synchronous").
import AboutMDX from './About.mdx'

/** The default about content of the "About" tab. */
export const defaultAboutContent: MDXContent = AboutMDX

/**
 * The default tabs of the About dialog, that is, the "About" tab with the
 * default about content. Downstream builds can configure their own tabs,
 * keeping these tabs as they see fit, such as
 * `[...defaultAboutTabs, { key: 'license', label: 'License', content: License }]`.
 */
export const defaultAboutTabs: readonly AboutTab[] = Object.freeze([
    { key: 'about', label: 'About', content: defaultAboutContent },
])

// Returns the About tabs derived from the about content and the legal links of
// the branding.
const brandingAboutTabs = ({ about, links }: Branding): readonly AboutTab[] => [
    { key: 'about', label: 'About', content: about ?? defaultAboutContent },
    ...(links.length > 0 ? [{ key: 'legal', label: 'Legal Information', links }] : []),
]

const aboutTabProblem = ({ label, content, links }: AboutTab) =>
    typeof label !== 'string' ? 'lacks a label'
        : !content && !links?.length ? 'has neither content nor links'
            : undefined

/**
 * Returns the tabs of the About dialog: either the configured tabs, or
 * otherwise the tabs derived from the about content and legal links.
 * Misconfigured tabs, such as an empty list, duplicate or not URL-safe keys,
 * or tabs with neither content nor links, get logged as console errors,
 * falling back to the tabs derived from the about content and legal links.
 */
export const resolveAboutTabs = (branding: Branding): readonly AboutTab[] => {
    const { aboutTabs } = branding
    if (aboutTabs === undefined) {
        return brandingAboutTabs(branding)
    }
    const problem = routeKeyedItemsProblem(aboutTabs, tab => tab.key, aboutTabProblem)
    if (problem) {
        console.error(`invalid About tabs configuration: ${problem}; showing the default tabs instead`)
        return brandingAboutTabs(branding)
    }
    return aboutTabs
}

/** Returns the tabs of the About dialog according to the branding. */
export const useAboutTabs = () => {
    const branding = useBranding()
    return useMemo(() => resolveAboutTabs(branding), [branding])
}
