// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import { IxTypography } from '@siemens/ix-react'

import { Card } from './Card'

const meta: Meta<typeof Card> = {
    title: 'Universal/Card',
    component: Card,
    args: {
        children: <IxTypography format="body-paragraph">lorem ipsum dolor sit amet</IxTypography>,
        style: { padding: 'var(--si-sys-sizing-spacing-y-60, 16px) var(--si-sys-sizing-spacing-x-60, 16px)', maxWidth: '20em' },
    },
    argTypes: {
        children: { control: false },
    },
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof Card>

/** By default, cards slightly stand out from the background by a shadow. */
export const Elevated: Story = {}

/** Outlined cards have a border instead of a shadow. */
export const Outlined: Story = {
    args: {
        variant: 'outlined',
    },
}

export const Square: Story = {
    args: {
        square: true,
    },
}
