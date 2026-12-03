// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import GithubSlugger from 'github-slugger'

import type { HelpViewerChapter } from './chapters'

/** A section of a help chapter, as searched by the help search. */
export interface HelpSearchSection {
    /** the chapter this section belongs to. */
    chapter: HelpViewerChapter
    /** 
     * DOM id of the section heading, or undefined for the beginning of a
     * chapter before its first section.
     */
    id?: string
    /** title of the section, or the chapter title for its beginning. */
    title: string
    /** plain text of the section. */
    text: string
}

/** A part of a search result snippet, which might be a match. */
export interface SnippetPart {
    text: string
    match: boolean
}

/**
 * Returns the (lowercase) words of a search query.
 *
 * @param query search query.
 */
export const searchWords = (query: string) =>
    query.toLocaleLowerCase().split(/\s+/).filter(word => word)

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Returns a regular expression matching any of the specified words, case
 * insensitive and preferring longer words, or undefined without any words.
 *
 * @param words search words.
 */
export const searchWordsRegExp = (words: string[]) => words.length
    ? new RegExp([...words].sort((a, b) => b.length - a.length).map(escapeRegExp).join('|'), 'gi')
    : undefined

const namedEntities: Record<string, string> = {
    nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'",
}

const decodeEntities = (s: string) =>
    s.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (entity, name: string) => {
        if (name[0] !== '#') {
            return namedEntities[name.toLowerCase()] ?? entity
        }
        const codepoint = name[1].toLowerCase() === 'x'
            ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10)
        return codepoint === 0x200b ? '' : String.fromCodePoint(codepoint)
    })

// Removes the JSX expressions in braces, taking nested braces into account.
const stripExpressions = (s: string) => {
    let text = ''
    let depth = 0
    for (const c of s) {
        if (c === '{') {
            depth++
        } else if (c === '}' && depth > 0) {
            depth--
        } else if (depth === 0) {
            text += c
        }
    }
    return text
}

/**
 * Returns the plain text of the specified MDX (markdown) text, without JSX
 * expressions and elements, and markdown syntax. Shortcodes, that is, JSX
 * elements without children, are replaced by their text as specified, such
 * as the brand name for `<Brand/>`.
 *
 * @param mdx MDX text, but without import and export statements.
 * @param shortcodeText map of shortcode element names to their text.
 */
export const mdxPlainText = (mdx: string, shortcodeText?: Record<string, string>) => {
    let text = mdx
    Object.entries(shortcodeText ?? {}).forEach(([name, replacement]) => {
        text = text.replace(new RegExp(`<${escapeRegExp(name)}\\s*/>`, 'g'), replacement)
    })
    text = stripExpressions(text)
        .replace(/<\/?[A-Za-z][\w.]*(?:\s[^<>]*)?\/?>/g, ' ')
        .split('\n')
        .filter(line => !/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(line))
        .map(line => line
            .replace(/^\s*>\s?/, '')
            .replace(/^\s*(?:[-*+]|\d+\.)\s+/, '')
            .replace(/\|/g, ' '))
        .join('\n')
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/\*+|`+/g, '')
    return decodeEntities(text).replace(/\s+/g, ' ').trim()
}

// Returns the text of an MDX heading as rehype-slug sees it for creating the
// heading id: without elements, but with whitespace untouched, so that a
// leading element followed by a space results in a leading space, and thus in
// a leading "-" in the id.
const headingSlugText = (mdx: string, shortcodeText?: Record<string, string>) => {
    let text = mdx
    Object.entries(shortcodeText ?? {}).forEach(([name, replacement]) => {
        text = text.replace(new RegExp(`<${escapeRegExp(name)}\\s*/>`, 'g'), replacement)
    })
    return decodeEntities(stripExpressions(text)
        .replace(/<\/?[A-Za-z][\w.]*(?:\s[^<>]*)?\/?>/g, '')
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/\*+|`+/g, ''))
}

/**
 * Returns the searchable sections of a help chapter from its MDX source. The
 * sections are the parts of the chapter starting with its level 2 and 3
 * headings, as well as the beginning of the chapter before its first such
 * heading. The section ids match the heading ids created by
 * [rehype-slug](https://github.com/rehypejs/rehype-slug).
 *
 * @param chapter the chapter.
 * @param source MDX source of the chapter.
 * @param shortcodeText map of shortcode element names to their text.
 */
export const helpSearchSections = (
    chapter: HelpViewerChapter,
    source: string,
    shortcodeText?: Record<string, string>,
): HelpSearchSection[] => {
    const slugger = new GithubSlugger()
    const sections: HelpSearchSection[] = []
    let section: { id?: string, title: string, lines: string[] } = { title: chapter.title, lines: [] }
    const flush = () => {
        const text = mdxPlainText(section.lines.join('\n'), shortcodeText)
        if (text || section.id) {
            sections.push({ chapter, id: section.id, title: section.title, text })
        }
    }
    let inEsm = false
    let inFence = false
    for (const line of source.split(/\r?\n/)) {
        // import/export statements extend up to the next blank line.
        if (inEsm) {
            inEsm = line.trim() !== ''
            continue
        }
        if (!inFence && /^(import|export)\s/.test(line)) {
            inEsm = true
            continue
        }
        if (/^\s*(```|~~~)/.test(line)) {
            inFence = !inFence
            continue
        }
        const heading = !inFence && line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/)
        if (!heading) {
            section.lines.push(line)
            continue
        }
        // all headings get ids, so all headings need to be slugged in order
        // to correctly number duplicate ids.
        const title = mdxPlainText(heading[2], shortcodeText)
        const id = slugger.slug(headingSlugText(heading[2], shortcodeText))
        if (heading[1].length === 2 || heading[1].length === 3) {
            flush()
            section = { id, title, lines: [] }
        } else if (heading[1].length > 3) {
            section.lines.push(title)
        }
    }
    flush()
    return sections
}

/**
 * Returns the sections containing all words of the search query, case
 * insensitive, in either their titles or texts.
 *
 * @param sections the searchable help sections.
 * @param query search query.
 */
export const searchHelp = (sections: HelpSearchSection[], query: string) => {
    const words = searchWords(query)
    if (!words.length) {
        return []
    }
    return sections.filter(section => {
        const haystack = `${section.title}\n${section.text}`.toLocaleLowerCase()
        return words.every(word => haystack.includes(word))
    })
}

/**
 * Returns a snippet of the specified text around the first match of the search
 * words, split into its matching and non-matching parts.
 *
 * @param text text to return a snippet of.
 * @param words search words.
 * @param context number of characters to show before the first match.
 * @param length maximum length of the snippet.
 */
export const searchSnippet = (text: string, words: string[], context = 30, length = 140): SnippetPart[] => {
    const lower = text.toLocaleLowerCase()
    const positions = words.map(word => lower.indexOf(word)).filter(pos => pos >= 0)
    const first = positions.length ? Math.min(...positions) : 0
    let start = Math.max(0, first - context)
    if (start > 0) {
        const space = text.indexOf(' ', start)
        start = space >= 0 && space < first ? space + 1 : start
    }
    let end = Math.min(text.length, start + length)
    if (end < text.length) {
        const space = text.lastIndexOf(' ', end)
        end = space > first ? space : end
    }
    const excerpt = `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`
    const re = searchWordsRegExp(words)
    if (!re) {
        return [{ text: excerpt, match: false }]
    }
    const parts: SnippetPart[] = []
    let pos = 0
    for (const match of excerpt.matchAll(re)) {
        if (match.index > pos) {
            parts.push({ text: excerpt.slice(pos, match.index), match: false })
        }
        parts.push({ text: match[0], match: true })
        pos = match.index + match[0].length
    }
    if (pos < excerpt.length) {
        parts.push({ text: excerpt.slice(pos), match: false })
    }
    return parts
}
