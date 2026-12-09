// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React, { type ReactNode } from 'react'

import { Provider, type WritableAtom } from 'jotai'

import styled from '@emotion/styled'

import { typography } from '../../utils/typography'
import { Brand } from '../../components/brand'
import { BrandIcon } from '../../components/brandicon'
import { Card, type CardProps } from '../../components/card'
import { useBrandName } from '../../components/branding'
import { HelpViewer } from '../../components/helpviewer'

import { containeesCutoffAtom, filterCaseSensitiveAtom, filterPatternAtom, filterRegexpAtom, navigatorCollapsedSectionsAtom, nifsCutoffAtom, persistSettingsAtom, portsCutoffAtom, routesCutoffAtom, showEmptyNetnsAtom, showIpv4Atom, showIpv6Atom, showLoopbackAtom, showMACAtom, showNamespaceIdsAtom, showSandboxesAtom } from '../settings'
import { useHydrateAtoms } from 'jotai/utils'
import { helpBaseroute, useHelpChapters } from './chapters'
import { useHelpState } from './helpstate'


interface ExampleProps {
    children: ReactNode
    p: string | number
    card: CardProps
}

const ExampleMargin = styled('div')(({ theme }) => ({
    margin: theme.spacing(2),
}))

const ExampleCard = styled(Card)({
    overflow: 'hidden',
})

const ExampleContent = styled('div', {
    shouldForwardProp: (prop) => prop !== 'p',
})<{ p?: string | number }>(({ theme, p }) => ({
    padding: typeof p === 'string' ? p : theme.spacing(p || 0),
}))

/**
 * Shortcode component rendering a card with the specified children inside it.
 * The card has a theme-based margin as well as internal padding.
 */
const Example = ({ children, p, card, ...otherprops }: ExampleProps) => {
    return (
        <ExampleMargin {...otherprops}>
            <ExampleCard {...card}>
                <ExampleContent p={p}>
                    {children}
                </ExampleContent>
            </ExampleCard>
        </ExampleMargin>
    )
}

const FakeAppBarContent = styled('div')(({ theme }) => ({
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    padding: theme.spacing(1, 2),
}))

const FakeBrandName = styled('span')(({ theme }) => ({
    ...typography(theme.typography.subtitle2),
    flexGrow: 1,
}))

/**
 * Renders a "fake" application header for use in help examples, with the
 * brand icon and name, followed by the children as the header items.
 */
const FakeAppBar = ({ children }: { children: ReactNode }) => {
    const brand = useBrandName()
    return (
        <Example p={0} card={{ square: true, style: { maxWidth: '22em' } }}>
            <FakeAppBarContent>
                <BrandIcon fontSize="large" />
                <FakeBrandName>{brand}</FakeBrandName>
                {children}
            </FakeAppBarContent>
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
 * Render the detailed help (chapters). The table of contents and the search
 * are shown by the `HelpPane`, which gets the sections of the chapter shown
 * through an outer `HelpStateProvider`, which in turn passes the search query
 * for highlighting the matches in the chapter shown.
 *
 * Note: the help viewer already handles overflow/scrolling itself (it has to).
 * It also does proper themed margins.
 *
 * Note 2: To ensure deterministic rendering with respect to user configurable
 * settings, the help viewer supplies its own jotai provider with well-defined
 * settings.
 */
export const Help = () => {
    const chapters = useHelpChapters()
    const helpState = useHelpState()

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
                baseroute={helpBaseroute}
                shortcodes={shortcodes as { [key: string]: React.ComponentType<unknown> }}
                onSections={helpState?.setSections}
                highlight={helpState?.search}
                style={{ overflow: 'visible' }}
            />
        </HydrateAtoms>
    </Provider>
}

export default Help
