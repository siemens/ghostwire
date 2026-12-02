// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useEffect, useMemo, useState } from 'react'

import type { HelpViewerChapter } from './chapters'
import { helpSearchSections, searchHelp, searchWords } from './search'

// The loaded chapter sources, so that they get loaded only once.
const sources = new WeakMap<NonNullable<HelpViewerChapter['source']>, Promise<string>>()

const loadSource = (load: NonNullable<HelpViewerChapter['source']>) => {
    let source = sources.get(load)
    if (!source) {
        source = load().then(module => module.default)
        sources.set(load, source)
        // retry loading a failed source when searching again.
        source.catch(() => sources.delete(load))
    }
    return source
}

/**
 * Returns the sections of the specified help chapters matching the search
 * query, as well as whether the chapter sources still need to be loaded. The
 * chapter sources get loaded only when searching for the first time.
 *
 * @param chapters help chapters, only those with sources are searched.
 * @param query search query.
 * @param shortcodeText map of shortcode element names to their text, such as
 * the brand name for `<Brand/>`.
 */
export const useHelpSearch = (
    chapters: HelpViewerChapter[],
    query: string,
    shortcodeText?: Record<string, string>,
) => {
    const searching = searchWords(query).length > 0
    const [loaded, setLoaded] = useState<{ chapters: HelpViewerChapter[], texts: string[] }>()
    const current = loaded?.chapters === chapters ? loaded : undefined

    useEffect(() => {
        if (!searching || current) {
            return
        }
        let cancelled = false
        // Chapters that fail to load are not searched.
        Promise.all(chapters.map(chapter => chapter.source
            ? loadSource(chapter.source).catch(() => '')
            : ''))
            .then(texts => {
                if (!cancelled) {
                    setLoaded({ chapters, texts })
                }
            })
        return () => { cancelled = true }
    }, [searching, current, chapters])

    const sections = useMemo(
        () => current?.chapters.flatMap((chapter, index) => chapter.source
            ? helpSearchSections(chapter, current.texts[index], shortcodeText)
            : []),
        [current, shortcodeText])
    const results = useMemo(() => sections ? searchHelp(sections, query) : [], [sections, query])

    return { results, loading: searching && !sections }
}
