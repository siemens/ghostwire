// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import type { HTMLAttributes, ReactNode } from 'react'

import styled from '@emotion/styled'

import { BrandIcon } from '../../components/brandicon'
import { useBrandName } from '../../components/branding'
import { Card, type CardProps } from '../../components/card'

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
export const Example = ({ children, p, card, ...otherprops }: ExampleProps) => {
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
