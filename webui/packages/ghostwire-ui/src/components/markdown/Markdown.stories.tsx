// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { lazy } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'

import intro from '../helpviewer/01-intro.mdx'
import foobar from '../helpviewer/02-foobar.mdx'

import { Markdown } from './Markdown'

const meta: Meta<typeof Markdown> = {
    title: 'Universal/Markdown',
    component: Markdown,
    argTypes: {
        mdx: { control: false },
        shortcodes: { control: false },
        fallback: { control: false },
    },
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof Markdown>

/**
 * In this story we (synchronously) import markdown "compiled" into
 * [MDX](https://mdxjs.com) and feed that into our `Markdown` component.
 */
export const Short: Story = {
    args: {
        mdx: intro,
    },
}

export const Long: Story = {
    args: {
        mdx: foobar,
    },
}

const LazyFoobar = lazy(() => import('../helpviewer/02-foobar.mdx'))

/**
 * Lazy loading of potentially larger markdown/MDX documents is also supported
 * and works as follows:
 *
 * ```tsx
 * const LazyExampleMDX = React.lazy(() => import('./example.mdx'))
 * ```
 */
export const Lazy: Story = {
    args: {
        mdx: (props) => <LazyFoobar {...props} />,
    },
}
