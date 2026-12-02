// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React, { useMemo } from 'react'

import { useBrandName } from '../../components/branding'
import type { HelpViewerChapter } from '../../components/helpviewer'

/** base route of the help chapters. */
export const helpBaseroute = '/help'

/**
 * Convenience wrapper for lazily importing a help chapter MDX module.
 * 
 * As `React.lazy()` caches a failed import forever, there's a separate lazy
 * component for each `attempt` as passed in by `MuiMarkdown`, so that retrying
 * after an error boundary reset actually attempts to import again.
 *
 * @param load function importing a chapter .mdx file from the chapters/
 * subdirectory. It must import using a literal path, as bundlers don't resolve
 * dynamic imports with variable paths in libraries installed as packages.
 */
const ch = (load: () => Promise<{ default: React.ComponentType<Record<string, unknown>> }>) => {
    const attempts = new Map<number, React.ComponentType<Record<string, unknown>>>()
    const lazyChapter = (attempt: number) => {
        if (!attempts.has(attempt)) {
            attempts.set(attempt, React.lazy(load))
        }
        return attempts.get(attempt)!
    }
    return ({ attempt = 0, ...props }: Record<string, unknown>) => {
        const Chapter = lazyChapter(attempt as number)
        return <Chapter {...props} />
    }
}

const brandChapter = ch(() => import('./chapters/Ghostwire.mdx'))
const brandSource = () => import('./chapters/Ghostwire.mdx?raw')

// All chapters except for the first one, which gets titled with the brand name.
// The chapter sources get only loaded for searching the help.
const otherChapters: HelpViewerChapter[] = [
    { title: 'Menu and App Header', chapter: ch(() => import('./chapters/Menu.mdx')), source: () => import('./chapters/Menu.mdx?raw'), slug: 'menu' },
    { title: 'Containee Navigator', chapter: ch(() => import('./chapters/Navigator.mdx')), source: () => import('./chapters/Navigator.mdx?raw'), slug: 'navigator' },
    { title: 'Discovery/Refresh', chapter: ch(() => import('./chapters/Refresh.mdx')), source: () => import('./chapters/Refresh.mdx?raw'), slug: 'refresh' },
    { title: 'IP Stacks Galore!', chapter: ch(() => import('./chapters/Badge.mdx')), source: () => import('./chapters/Badge.mdx?raw'), slug: 'badge' },
    { title: 'Technical Features', chapter: ch(() => import('./chapters/Technical.mdx')), source: () => import('./chapters/Technical.mdx?raw'), slug: 'tech' },
    { title: 'Wiring View', chapter: ch(() => import('./chapters/Wiring.mdx')), source: () => import('./chapters/Wiring.mdx?raw'), slug: 'wiring' },
    { title: 'Open & Forwarding Host Ports', chapter: ch(() => import('./chapters/Lochla.mdx')), source: () => import('./chapters/Lochla.mdx?raw'), slug: 'lochla' },
    { title: 'Details View', chapter: ch(() => import('./chapters/Details.mdx')), source: () => import('./chapters/Details.mdx?raw'), slug: 'details' },
    { title: 'Network Interfaces', chapter: ch(() => import('./chapters/Nifs.mdx')), source: () => import('./chapters/Nifs.mdx?raw'), slug: 'nifs' },
    { title: 'Containees', chapter: ch(() => import('./chapters/Containees.mdx')), source: () => import('./chapters/Containees.mdx?raw'), slug: 'containees' },
    { title: 'Live Capture', chapter: ch(() => import('./chapters/Capture.mdx')), source: () => import('./chapters/Capture.mdx?raw'), slug: 'capture' },
    { title: 'Settings', chapter: ch(() => import('./chapters/Settings.mdx')), source: () => import('./chapters/Settings.mdx?raw'), slug: 'settings' },
]

/**
 * Returns the help chapters, with the first chapter titled with the brand
 * name.
 */
export const useHelpChapters = () => {
    const brand = useBrandName()
    return useMemo<HelpViewerChapter[]>(() => [
        { title: brand, chapter: brandChapter, source: brandSource, slug: 'gw' },
        ...otherChapters,
    ], [brand])
}
