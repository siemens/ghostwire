// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useMemo, useRef } from 'react'
import { useHotkeys } from 'react-hotkeys-hook'

import styled from '@emotion/styled'
import { IxPane } from '@siemens/ix-react'
import { iconQuestion } from '@siemens/ix-icons/icons'

import { HelpSearchInput, HelpSearchResults, HelpToc, searchWords, useHelpSearch } from '../../components/helpviewer'
import { useBrandName } from '../../components/branding'
import { usePaneExpanded } from '../../hooks/paneexpanded'
import { focusWhenVisible } from '../../utils'
import { helpTocExpandedSetting } from '../settings'
import { helpBaseroute } from './chapters'
import { useHelpChapters } from './helpchapters'
import { useHelpState } from './helpstate'

// Fills the content area of the pane: the search input keeps its natural
// height, while only the table of contents or search results below it
// scroll.
const PaneContent = styled('div')({
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
})

const PaneSearch = styled('div')(({ theme }) => ({
    flex: 'none',
    padding: theme.spacing(0, 2, 1),
}))

const PaneList = styled('div')(() => ({
    flex: 1,
    minHeight: 0,
    overflow: 'auto',
}))

/**
 * The pane with the table of contents of the help, listing the chapters and
 * the sections of the current chapter, as well as with the help search. While
 * searching, the pane lists the matching sections instead of the table of
 * contents. On medium and large screens, the expanded state of the pane is
 * remembered, while on small screens the pane always starts collapsed and
 * collapses after navigating.
 *
 * The help pane must be placed in a pane layout, together with the help view
 * inside a `HelpStateProvider`.
 */
export const HelpPane = () => {
    const chapters = useHelpChapters()
    const helpState = useHelpState()
    const search = helpState?.search ?? ''
    const { expanded, setExpanded, small } = usePaneExpanded(helpTocExpandedSetting)

    const brand = useBrandName()
    const shortcodeText = useMemo(() => ({ Brand: brand }), [brand])
    const { results, loading } = useHelpSearch(chapters, search, shortcodeText)
    const searching = searchWords(search).length > 0

    const searchRef = useRef<HTMLIxInputElement | null>(null)
    const listRef = useRef<HTMLDivElement | null>(null)

    useHotkeys(['/', 'ctrl+f'], (event) => {
        event.preventDefault()
        event.stopPropagation()
        setExpanded(true)
        focusWhenVisible(searchRef.current, input => void input.focusInput())
    }, { useKey: true }, [setExpanded])

    const handleNavigate = () => small && setExpanded(false)

    return <IxPane
        slot="left"
        heading="Help"
        icon={iconQuestion}
        size="240px"
        noPadding
        expanded={expanded}
        onExpandedChanged={(event) => setExpanded(event.detail.expanded)}
    >
        <PaneContent>
            <PaneSearch>
                <HelpSearchInput
                    value={search}
                    onChange={query => helpState?.setSearch(query)}
                    onEnter={() => (listRef.current?.querySelector('a') as HTMLElement | null)?.focus()}
                    inputRef={searchRef}
                />
            </PaneSearch>
            <PaneList ref={listRef}>
                {searching
                    ? <HelpSearchResults
                        query={search}
                        results={results}
                        loading={loading}
                        baseroute={helpBaseroute}
                        onNavigate={handleNavigate}
                    />
                    : <HelpToc
                        chapters={chapters}
                        baseroute={helpBaseroute}
                        sections={helpState?.sections}
                        onNavigate={handleNavigate}
                    />}
            </PaneList>
        </PaneContent>
    </IxPane>
}
