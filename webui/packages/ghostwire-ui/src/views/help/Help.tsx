// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React, { type ReactNode, useMemo } from 'react'

import { Provider, type WritableAtom } from 'jotai'

import { Box, Card } from '@mui/material'

import { Brand } from '../../components/brand'
import { BrandIcon } from '../../components/brandicon'
import { useBrandName } from '../../components/branding'
import { HelpViewer, type HelpViewerChapter } from '../../components/helpviewer'
import { GwMarkdown } from '../../components/gwmarkdown'
import { type MuiMarkdownProps } from '../../components/muimarkdown'

import { containeesCutoffAtom, filterCaseSensitiveAtom, filterPatternAtom, filterRegexpAtom, navigatorCollapsedSectionsAtom, nifsCutoffAtom, persistSettingsAtom, portsCutoffAtom, routesCutoffAtom, showEmptyNetnsAtom, showIpv4Atom, showIpv6Atom, showLoopbackAtom, showMACAtom, showNamespaceIdsAtom, showSandboxesAtom } from '../settings'
import { useHydrateAtoms } from 'jotai/utils'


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

// All chapters except for the first one, which gets titled with the brand name.
const otherChapters: HelpViewerChapter[] = [
    { title: 'Discovery/Refresh', chapter: ch(() => import('./chapters/Refresh.mdx')), slug: 'refresh' },
    { title: 'IP Stacks Galore!', chapter: ch(() => import('./chapters/Badge.mdx')), slug: 'badge' },
    { title: 'Technical Features', chapter: ch(() => import('./chapters/Technical.mdx')), slug: 'tech' },
    { title: 'Menu & Navigator', chapter: ch(() => import('./chapters/Navigation.mdx')), slug: 'navigation' },
    { title: 'Wiring View', chapter: ch(() => import('./chapters/Wiring.mdx')), slug: 'wiring' },
    { title: 'Open & Forwarding Host Ports', chapter: ch(() => import('./chapters/Lochla.mdx')), slug: 'lochla' },
    { title: 'Details View', chapter: ch(() => import('./chapters/Details.mdx')), slug: 'details' },
    { title: 'Network Interfaces', chapter: ch(() => import('./chapters/Nifs.mdx')), slug: 'nifs' },
    { title: 'Containees', chapter: ch(() => import('./chapters/Containees.mdx')), slug: 'containees' },
    { title: 'Live Capture', chapter: ch(() => import('./chapters/Capture.mdx')), slug: 'capture' },
    { title: 'Settings', chapter: ch(() => import('./chapters/Settings.mdx')), slug: 'settings' },
]

const markdowner = (props: MuiMarkdownProps) => (<GwMarkdown {...props} />)

interface ExampleProps {
    children: ReactNode
    p: string | number
    card: object
}

/**
 * Shortcode component rendering a Mui card with the specified children inside
 * it. The card has a theme-based margin as well as internal padding.
 */
const Example = ({ children, p, card, ...otherprops }: ExampleProps) => {
    return (
        <Box sx={{ m: 2 }} {...otherprops}>
            <Card {...card}>
                <Box sx={{ p: p || 0 }}>
                    {children}
                </Box>
            </Card>
        </Box>
    )
}

/**
 * Renders a "fake" application header for use in help examples, with the
 * brand icon and name, followed by the children as the header items.
 */
const FakeAppBar = ({ children }: { children: ReactNode }) => {
    const brand = useBrandName()
    return (
        <Example p={0} card={{ square: true, style: { maxWidth: '22em' } }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, py: 1 }}>
                <BrandIcon fontSize="large" />
                <Box component="span" sx={{ typography: 'subtitle2', flexGrow: 1 }}>{brand}</Box>
                {children}
            </Box>
        </Example>
    )
}

interface HydrateAtomsProps {
    initialValues: [WritableAtom<unknown, any[], any>, unknown][] // eslint-disable-line @typescript-eslint/no-explicit-any
    children: ReactNode
}

const HydrateAtoms = ({ initialValues, children }: HydrateAtomsProps) => {
    useHydrateAtoms(initialValues)
    return children
}

const shortcodes = { Brand, BrandIcon, Example, FakeAppBar }

/**
 * Render the detailed help (chapters).
 *
 * Note: the help viewer already handles overflow/scrolling itself (it has to).
 * It also does proper themed margins.
 *
 * Note 2: To ensure deterministic rendering with respect to user configurable
 * settings, the help viewer supplies its own jotai provider with well-defined
 * settings.
 */
export const Help = () => {
    const brand = useBrandName()
    const chapters = useMemo<HelpViewerChapter[]>(() => [
        { title: brand, chapter: brandChapter, slug: 'gw' },
        ...otherChapters,
    ], [brand])

    return <Provider>
        <HydrateAtoms initialValues={[
            [persistSettingsAtom, false],
            [showLoopbackAtom, false],
            [showEmptyNetnsAtom, false],
            [showMACAtom, true],
            [showIpv4Atom, true],
            [showIpv6Atom, true],
            [containeesCutoffAtom, 100],
            [portsCutoffAtom, 100],
            [routesCutoffAtom, 100],
            [nifsCutoffAtom, 100],
            [showSandboxesAtom, false],
            [showNamespaceIdsAtom, true],
            [filterPatternAtom, ""],
            [filterCaseSensitiveAtom, false],
            [filterRegexpAtom, false],
            [navigatorCollapsedSectionsAtom, []],
        ]}>
            <HelpViewer
                chapters={chapters}
                baseroute="/help"
                markdowner={markdowner}
                shortcodes={shortcodes as { [key: string]: React.ComponentType<unknown> }}
                style={{ overflow: 'visible' }}
            />
        </HydrateAtoms>
    </Provider>
}

export default Help
