// (c) Siemens AG 2023
//
// SPDX-License-Identifier: MIT

import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { Box } from '@mui/material'
import { MuiMarkdown, type MuiMarkdownProps } from '../muimarkdown'

import type { HelpSection } from './chapters'
import { HelpToc } from './HelpToc'
import { HelpViewer } from './HelpViewer'

import chintro from "./01-intro.mdx"
import chfoobar from "./02-foobar.mdx"
import chnew from "./03-newchapter.mdx"
import { HelpSearchInput } from './HelpSearchInput'
import { HelpSearchResults } from './HelpSearchResults'
import { searchWords } from './search'
import { useHelpSearch } from './useHelpSearch'

const MyMarkdowner = (props: MuiMarkdownProps) => (<MuiMarkdown {...props} />);

const chapters = [
    { title: "Intro", chapter: chintro, source: () => import('./01-intro.mdx?raw') },
    { title: "Foo Bar", chapter: chfoobar, source: () => import('./02-foobar.mdx?raw') },
    { title: "A New Chapter", chapter: chnew, source: () => import('./03-newchapter.mdx?raw') },
];

const meta: Meta<typeof HelpViewer> = {
    title: 'Universal/HelpViewer',
    component: HelpViewer,
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof HelpViewer>

export const Standard: Story = {
    parameters: {
        routerProps: { initialEntries: ['/help'] },
    },
    render: () => <HelpViewer
        chapters={chapters}
        baseroute='/help'
        style={{ height: '30ex', maxHeight: '30ex' }}
        markdowner={MyMarkdowner}
    />
}

// Shows the help viewer together with its table of contents and search.
const ViewerWithToc = () => {
    const [sections, setSections] = useState<HelpSection[]>([])
    const [query, setQuery] = useState('')
    const { results, loading } = useHelpSearch(chapters, query)
    return <Box sx={{ display: 'flex', gap: 2 }}>
        <Box sx={{ width: '15rem', flex: 'none' }}>
            <HelpSearchInput value={query} onChange={setQuery} />
            {searchWords(query).length
                ? <HelpSearchResults query={query} results={results} loading={loading} baseroute='/help' />
                : <HelpToc chapters={chapters} baseroute='/help' sections={sections} />}
        </Box>
        <HelpViewer
            chapters={chapters}
            baseroute='/help'
            style={{ height: '30ex', maxHeight: '30ex', flex: 1 }}
            markdowner={MyMarkdowner}
            onSections={setSections}
            highlight={query}
        />
    </Box>
}

/**
 * The `HelpToc` table of contents lists the chapters of a `HelpViewer` and
 * the sections of the current chapter, as reported by the `HelpViewer`.
 * Searching the chapters using `useHelpSearch` requires chapter `source`
 * loaders; `HelpSearchResults` then lists the matching sections, which the
 * `HelpViewer` highlights in the chapter shown.
 */
export const TableOfContents: Story = {
    parameters: {
        routerProps: { initialEntries: ['/help'] },
    },
    render: () => <ViewerWithToc />,
}
