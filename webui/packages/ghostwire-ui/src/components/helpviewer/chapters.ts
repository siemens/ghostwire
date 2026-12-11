// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import type { ReactNode } from 'react'
import { useMatch } from 'react-router-dom'

/**
 * A single help chapter.
 */
export interface HelpViewerChapter {
    /** chapter title to show in ToC and bottom navigation. */
    title: string
    /** the help chapter contents. */
    chapter: (props: Record<string, unknown>) => ReactNode
    /** 
     * optional chapter slug, relative to base of help viewer path; if left
     * undefined, then defaults to the "slugified" chapter title, where the
     * title is converted to all lowercase, spaces and any characters outside
     * the range of 0x20-0x73 are removed completely.
     */
    slug?: string
    /**
     * optional loader of the chapter's MDX source, such as a dynamic import
     * using Vite's "?raw" suffix, for searching the chapter.
     */
    source?: () => Promise<{ default: string }>
}

/**
 * A help chapter as configured for an app, such as one of the default help
 * chapters or a downstream chapter. Unlike `HelpViewerChapter`, its slug is
 * required, as other chapters and views link to the chapter using its route,
 * and its title can depend on the brand name.
 */
export interface HelpChapter extends Omit<HelpViewerChapter, 'title' | 'slug'> {
    /**
     * chapter title, shown in the table of contents, the chapter navigation,
     * and the search results; alternatively, a function returning the title
     * for the brand name, such as `brand => brand` for a chapter titled with
     * the brand name.
     */
    title: string | ((brand: string) => string)
    /**
     * unique, URL-safe chapter slug, such as "nifs"; the chapter is shown at
     * "<baseroute>/<slug>", such as "/help/nifs".
     */
    slug: string
}

/** A section of a help chapter, as identified by its (h2) heading. */
export interface HelpSection {
    /** DOM id of the section heading. */
    id: string
    /** title of the section. */
    title: string
}

/**
 * Returns either the explicitly specified chapter slug or a slug automatically
 * derived from the chapter title.
 *
 * @param chapter chapter object with title and optional slug.
 */
export const chapterSlug = (chapter: HelpViewerChapter) => (
    chapter.slug
    || chapter.title.toLowerCase().replace(/\s+/g, '').replace(/[^\x20-\x7e]/g, '')
)

/**
 * Returns the index of the chapter identified by a particular slug, or 0
 * (=first chapter) if no match could be found.
 *
 * @param slug chapter slug to find corresponding chapter for.
 * @param chapters list of chapters.
 */
export const chapterIndex = (slug: string | undefined, chapters: HelpViewerChapter[]) => {
    const chidx = chapters.findIndex((chapter) => slug === chapterSlug(chapter))
    return chidx >= 0 ? chidx : 0
}

/**
 * Returns the index of the chapter selected by the current route, below the
 * specified base route, defaulting to the first chapter.
 *
 * @param chapters list of chapters.
 * @param baseroute base route of the help chapters, such as "/help".
 */
export const useCurrentChapterIndex = (chapters: HelpViewerChapter[], baseroute?: string) => {
    const match = useMatch((baseroute || '') + '/:chapter')
    return chapterIndex(match?.params['chapter'], chapters)
}

/**
 * Returns the route of the specified chapter, optionally with the hash of a
 * section in this chapter.
 *
 * @param chapter chapter object.
 * @param baseroute base route of the help chapters, such as "/help".
 * @param section optional section of the chapter.
 */
export const chapterRoute = (chapter: HelpViewerChapter, baseroute?: string, section?: HelpSection) =>
    `${baseroute || ''}/${chapterSlug(chapter)}${section ? `#${section.id}` : ''}`
