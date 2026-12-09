// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import { SvgIcon } from './SvgIcon'

const meta: Meta<typeof SvgIcon> = {
    title: 'Universal/SvgIcon',
    component: SvgIcon,
    args: {
        children: <path d="M12 2 2 22h20z" />,
    },
    argTypes: {
        children: { control: false },
        fontSize: {
            control: 'select',
            options: ['inherit', 'small', 'medium', 'large'],
        },
        color: {
            control: 'select',
            options: ['inherit', 'action', 'disabled', 'primary', 'secondary', 'error', 'info', 'success', 'warning'],
        },
    },
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof SvgIcon>

/** By default, icons are 24px in size and use the current color. */
export const Standard: Story = {}

/** Icons come in small, medium, and large sizes, or inherit the font size. */
export const Sizes: Story = {
    render: (args) => <div style={{ fontSize: '48px' }}>
        <SvgIcon {...args} fontSize="small" />
        <SvgIcon {...args} fontSize="medium" />
        <SvgIcon {...args} fontSize="large" />
        <SvgIcon {...args} fontSize="inherit" />
    </div>,
}

/** Icons can use the theme's palette and action colors. */
export const Colors: Story = {
    render: (args) => <div>
        {(['primary', 'secondary', 'error', 'info', 'success', 'warning', 'action', 'disabled'] as const)
            .map(color => <SvgIcon key={color} {...args} color={color} />)}
    </div>,
}
