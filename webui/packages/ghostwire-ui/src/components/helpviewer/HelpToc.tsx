// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { styled } from '@mui/material'
import { IxTypography } from '@siemens/ix-react'

import { NavList, NavListItem, NavListLink } from '../navlist'

import { chapterRoute, type HelpSection, type HelpViewerChapter, useCurrentChapterIndex } from './chapters'

const TocItem = styled(NavListLink)(({ theme }) => ({
    paddingLeft: theme.spacing(2),
    // indent the sections of the current chapter, with a guide line marking
    // the chapter.
    '&.section': {
        marginLeft: theme.spacing(3),
        paddingLeft: theme.spacing(1.5),
        borderLeft: `2px solid ${theme.palette.divider}`,
    },
}))

export interface HelpTocProps {
    /** list of chapters, as also passed to the `HelpViewer`. */
    chapters: HelpViewerChapter[]
    /** base route path of the chapters, such as "/help". */
    baseroute?: string
    /** the sections of the current chapter, as reported by the `HelpViewer`. */
    sections?: HelpSection[]
    /** optional callback after the user navigated to a chapter or section. */
    onNavigate?: () => void
}

/**
 * `HelpToc` renders the table of contents of the chapters shown by a
 * `HelpViewer`, marking the chapter of the current route. Below the current
 * chapter, it lists the sections of this chapter.
 */
export const HelpToc = ({ chapters, baseroute, sections, onNavigate }: HelpTocProps) => {
    const currentChapterIndex = useCurrentChapterIndex(chapters, baseroute)

    return <NavList aria-label="table of contents">
        {chapters.map((chapter, index) => {
            const isCurrent = index === currentChapterIndex
            return <NavListItem key={chapterRoute(chapter)}>
                <TocItem
                    to={chapterRoute(chapter, baseroute)}
                    aria-current={isCurrent ? 'page' : undefined}
                    onClick={onNavigate}
                >
                    <IxTypography format="body-paragraph">{chapter.title}</IxTypography>
                </TocItem>
                {isCurrent && !!sections?.length &&
                    <NavList aria-label={`sections of ${chapter.title}`}>
                        {sections.map(section =>
                            <NavListItem key={section.id}>
                                <TocItem
                                    className="section"
                                    to={chapterRoute(chapter, baseroute, section)}
                                    onClick={onNavigate}
                                >
                                    <IxTypography format="body-paragraph">{section.title}</IxTypography>
                                </TocItem>
                            </NavListItem>)}
                    </NavList>}
            </NavListItem>
        })}
    </NavList>
}

export default HelpToc
