// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { ReactNode } from 'react'

import { Link as RouterLink, type LinkProps as RouterLinkProps } from 'react-router-dom'
import { List, ListItem, ListItemButton, styled } from '@mui/material'
import { IxTypography } from '@siemens/ix-react'

import { chapterRoute, type HelpViewerChapter } from './chapters'
import { type HelpSearchSection, searchSnippet, searchWords } from './search'

const ChapterTitle = styled(IxTypography)(({ theme }) => ({
    padding: theme.spacing(1, 2, 0.5),
}))

const ResultItem = styled(ListItemButton)<RouterLinkProps>(({ theme }) => ({
    display: 'block',
    paddingLeft: theme.spacing(2),
    '& .snippet': {
        color: theme.palette.text.secondary,
        display: '-webkit-box',
        WebkitLineClamp: 3,
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
    },
})) as unknown as typeof ListItemButton

// highlights search matches in search result snippets.
const SearchMatch = styled('mark')(({ theme }) => ({
    color: 'inherit',
    backgroundColor: theme.alpha(theme.palette.warning.main, 0.4),
    borderRadius: 2,
}))

const MessageText = styled(IxTypography)(({ theme }) => ({
    padding: theme.spacing(1, 2),
}))

const Message = ({ children }: { children: ReactNode }) =>
    <MessageText role="status" format="body-paragraph" textColor="secondary">{children}</MessageText>

export interface HelpSearchResultsProps {
    /** search query, used for highlighting matches. */
    query: string
    /** the matching sections, as returned by `useHelpSearch`. */
    results: HelpSearchSection[]
    /** true while the help chapters still need to be loaded. */
    loading?: boolean
    /** base route path of the chapters, such as "/help". */
    baseroute?: string
    /** optional callback after the user navigated to a search result. */
    onNavigate?: () => void
}

/**
 * `HelpSearchResults` renders the results of a help search, grouped by their
 * chapters. Each result links to its section and shows a snippet with the
 * search matches highlighted.
 */
export const HelpSearchResults = ({ query, results, loading, baseroute, onNavigate }: HelpSearchResultsProps) => {
    if (loading) {
        return <Message>searching…</Message>
    }
    if (!results.length) {
        return <Message>no matches</Message>
    }
    const words = searchWords(query)
    const chapters = results.reduce((chapters, result) => {
        const sections = chapters.get(result.chapter) ?? []
        sections.push(result)
        return chapters.set(result.chapter, sections)
    }, new Map<HelpViewerChapter, HelpSearchSection[]>())

    return <>
        <Message>{results.length === 1 ? '1 match' : `${results.length} matches`}</Message>
        <List dense disablePadding aria-label="search results">
            {[...chapters.entries()].map(([chapter, sections]) =>
                <ListItem key={chapterRoute(chapter)} disablePadding sx={{ display: 'block' }}>
                    <ChapterTitle format="body-paragraph-sbold" textColor="secondary">{chapter.title}</ChapterTitle>
                    <List dense disablePadding aria-label={`matches in ${chapter.title}`}>
                        {sections.map(section =>
                            <ListItem key={section.id ?? ''} disablePadding>
                                <ResultItem
                                    component={RouterLink}
                                    to={chapterRoute(chapter, baseroute,
                                        section.id ? { id: section.id, title: section.title } : undefined)}
                                    onClick={onNavigate}
                                >
                                    <IxTypography format="body-paragraph">{section.title}</IxTypography>
                                    <IxTypography format="body-paragraph" className="snippet">
                                        {searchSnippet(section.text, words).map((part, idx) => part.match
                                            ? <SearchMatch key={idx}>{part.text}</SearchMatch>
                                            : part.text)}
                                    </IxTypography>
                                </ResultItem>
                            </ListItem>)}
                    </List>
                </ListItem>)}
        </List>
    </>
}

export default HelpSearchResults
