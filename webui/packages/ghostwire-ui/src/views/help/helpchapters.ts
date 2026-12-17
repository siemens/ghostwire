// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { createContext, useContext, useMemo } from 'react'

import { useBrandName } from '../../components/branding'
import type { HelpChapter, HelpViewerChapter } from '../../components/helpviewer'
import { routeKeyedItemsProblem } from '../../utils/routekeys'
import { defaultHelpChapters, helpBaseroute } from './chapters'

const HelpChaptersContext = createContext<readonly HelpChapter[]>(defaultHelpChapters)
HelpChaptersContext.displayName = 'HelpChapters'

/**
 * Provides the help chapters to the help view, the help pane, and the app
 * menu; without it, they use the default help chapters.
 */
export const HelpChaptersProvider = HelpChaptersContext.Provider

const helpChapterProblem = ({ title, chapter }: HelpChapter) =>
    typeof title !== 'string' && typeof title !== 'function' ? 'lacks a title'
        : typeof chapter !== 'function' ? 'lacks chapter contents'
            : undefined

/**
 * Returns the configured help chapters, if any, and otherwise the default help
 * chapters. Misconfigured help chapters, such as an empty list, duplicate or
 * not URL-safe slugs, get logged as console errors, falling back to the
 * default help chapters.
 */
export const resolveHelpChapters = (chapters?: readonly HelpChapter[]): readonly HelpChapter[] => {
    if (chapters === undefined) {
        return defaultHelpChapters
    }
    const problem = routeKeyedItemsProblem(chapters, chapter => chapter.slug, helpChapterProblem)
    if (problem) {
        console.error(`invalid help chapters configuration: ${problem}; showing the default help chapters instead`)
        return defaultHelpChapters
    }
    return chapters
}

/** Returns the help chapters, titled for the brand name where necessary. */
export const useHelpChapters = (): HelpViewerChapter[] => {
    const chapters = useContext(HelpChaptersContext)
    const brand = useBrandName()
    return useMemo(() => chapters.map(({ title, ...chapter }) => ({
        ...chapter,
        title: typeof title === 'function' ? title(brand) : title,
    })), [chapters, brand])
}

/** Returns the route of the help's landing page, that is, its first chapter. */
export const useHelpLandingRoute = () =>
    `${helpBaseroute}/${useContext(HelpChaptersContext)[0].slug}`
