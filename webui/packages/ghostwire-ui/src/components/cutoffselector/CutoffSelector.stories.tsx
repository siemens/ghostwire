// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import { defineSetting } from '../../views/settings/setting'

import { CutoffSelector, NEVER } from './CutoffSelector'

const meta: Meta<typeof CutoffSelector> = {
    title: 'Ghostwire/CutoffSelector',
    component: CutoffSelector,
    argTypes: {
        setting: { control: false },
    },
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof CutoffSelector>

export const Standard: Story = {
    args: {
        setting: defineSetting('story.cutoffselector.standard', 3),
        element: 'container',
    },
}

export const IrregularPlural: Story = {
    args: {
        setting: defineSetting('story.cutoffselector.irregularplural', 10),
        element: 'process',
        elements: 'processes',
        em: 12,
    },
}

export const NonStandardCutoff: Story = {
    args: {
        setting: defineSetting('story.cutoffselector.nonstandard', 7),
        element: 'route',
    },
}

export const ShowAlways: Story = {
    args: {
        setting: defineSetting('story.cutoffselector.showalways', NEVER),
        element: 'network interface',
    },
}

/**
 * In the settings, the cutoff selectors come with their labels and optional
 * helper texts.
 */
export const WithLabel: Story = {
    args: {
        setting: defineSetting('story.cutoffselector.withlabel', 5),
        element: 'route',
        label: 'Routes',
        helperText: 'expands the routes section up to the selected number of routes',
    },
}
