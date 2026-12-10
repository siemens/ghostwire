// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import { ComposerProjectIcon } from '../../icons/groups/ComposerProject'

import { Avatar } from './Avatar'

// A small image, as used for the icons of Industrial Edge apps.
const image = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8">'
    + '<rect width="8" height="8" fill="#00646e"/><circle cx="4" cy="4" r="2" fill="#fff"/></svg>')

const meta: Meta<typeof Avatar> = {
    title: 'Universal/Avatar',
    component: Avatar,
    args: {
        children: <ComposerProjectIcon />,
        style: { color: 'var(--si-sys-color-text-information)', backgroundColor: 'var(--si-sys-color-background-information-subtle)' },
    },
    argTypes: {
        children: { control: false },
    },
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof Avatar>

/** By default, avatars are circular. */
export const Circular: Story = {}

export const Rounded: Story = {
    args: {
        variant: 'rounded',
    },
}

/** An avatar shows its image, instead of its children. */
export const Image: Story = {
    args: {
        variant: 'rounded',
        src: image,
    },
}

/** If the image fails to load, the avatar shows its children instead. */
export const FailingImage: Story = {
    args: {
        variant: 'rounded',
        src: 'data:image/png;base64,broken',
    },
}
