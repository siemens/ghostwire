// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import type { HTMLAttributes, ReactNode } from 'react'

import styled from '@emotion/styled'

import { BrandIcon } from '../../components/brandicon'
import { useBrandName } from '../../components/branding'
import { Card, type CardProps } from '../../components/card'
import { IdContext } from '../../components/idcontext'

export interface ExampleProps extends HTMLAttributes<HTMLDivElement> {
    /** the example to show. */
    children: ReactNode
    /**
     * padding inside the card, either in theme spacing units or as a CSS
     * padding value; defaults to no padding.
     */
    p?: string | number
    /** properties of the card. */
    card?: CardProps
    /**
     * "card" renders the example on an elevated card. "frame" renders the
     * example directly on the help's background inside an outlined frame,
     * flush with the surrounding paragraphs, for interactive examples bringing
     * their own cards, such as `WiringExample`; inside frames, card trays are
     * transparent. Defaults to "frame" if a label is given, otherwise to
     * "card".
     */
    variant?: 'card' | 'frame'
    /**
     * optional caption in the top border of a frame, such as "Living example –
     * hover and click to explore"; it also names the frame's group for
     * assistive technologies.
     */
    label?: ReactNode
}

const ExampleMargin = styled('div')(({ theme }) => ({
    margin: theme.spacing(2),
}))

const ExampleCard = styled(Card)({
    overflow: 'hidden',
})

// Unlike cards, frames are flush with the left and right edges of the
// surrounding paragraphs.
const FrameMargin = styled('div')(({ theme }) => ({
    margin: theme.spacing(2, 0),
}))

// A fieldset's legend cuts into the fieldset's border without needing to know
// the background behind it; additionally, a fieldset is a group named by its
// legend.
const Frame = styled('fieldset')(({ theme }) => ({
    margin: 0,
    padding: 0,
    // fieldsets default to their minimum content size, which would keep wide
    // examples from shrinking.
    minInlineSize: 0,
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 'var(--si-sys-sizing-border-radius-sm)',
    '--gw-cardtray-background': 'transparent',
    '& > legend': {
        ...theme.typography.caption,
        color: theme.palette.text.secondary,
        marginInlineStart: theme.spacing(1),
        padding: theme.spacing(0, 0.5),
    },
}))

const ExampleContent = styled('div', {
    shouldForwardProp: (prop) => prop !== 'p',
})<{ p?: string | number }>(({ theme, p }) => ({
    padding: typeof p === 'string' ? p : theme.spacing(p || 0),
}))

/**
 * Shortcode component rendering a card with the specified children inside it.
 * The card has a theme-based margin as well as internal padding. Alternatively,
 * the "frame" variant renders the children inside an outlined frame with an
 * optional caption, flush with the surrounding paragraphs.
 *
 * Each example gets its own DOM element identifier context, so that several
 * examples on the same page showing the same network namespaces don't mix up
 * their wiring or navigation, neither with each other nor with badges in the
 * surrounding prose.
 */
export const Example = ({ children, p, card, variant, label, ...otherprops }: ExampleProps) => {
    if ((variant ?? (label === undefined ? 'card' : 'frame')) === 'frame') {
        return (
            <FrameMargin {...otherprops}>
                <Frame>
                    {label !== undefined && <legend>{label}</legend>}
                    <ExampleContent p={p}>
                        <IdContext>{children}</IdContext>
                    </ExampleContent>
                </Frame>
            </FrameMargin>
        )
    }
    return (
        <ExampleMargin {...otherprops}>
            <ExampleCard {...card}>
                <ExampleContent p={p}>
                    <IdContext>{children}</IdContext>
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
    ...theme.typography.subtitle2,
    flexGrow: 1,
}))

/**
 * Renders a "fake" application header for use in help examples, with the
 * brand icon and name, followed by the children as the header items.
 */
export const FakeAppBar = ({ children }: { children?: ReactNode }) => {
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
