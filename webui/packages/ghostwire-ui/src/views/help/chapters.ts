// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { type HelpChapter, lazyHelpChapter } from '../../components/helpviewer'

/** base route of the help chapters. */
export const helpBaseroute = '/help'

const ch = lazyHelpChapter

/**
 * The Ghostwire help chapters, in order, where the first chapter gets titled
 * with the brand name. The chapter sources get only loaded for searching the
 * help.
 *
 * Downstream builds can configure their own help chapters, picking from these
 * chapters as they see fit, such as
 * `defaultHelpChapters.filter(({ slug }) => slug === 'nifs')`.
 */
export const defaultHelpChapters: readonly HelpChapter[] = Object.freeze([
    { title: (brand: string) => brand, chapter: ch(() => import('./chapters/Ghostwire.mdx')), source: () => import('./chapters/Ghostwire.mdx?raw'), slug: 'gw' },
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
])
