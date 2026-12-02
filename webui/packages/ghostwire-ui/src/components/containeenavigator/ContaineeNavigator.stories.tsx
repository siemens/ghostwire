// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import { discovery } from '../../models/gw/mock'

import { ContaineeNavigator } from './ContaineeNavigator'

// Returns a substring filter pattern.
const substring = (pattern: string) => ({ pattern, isCaseSensitive: false, isRegexp: false })

const meta: Meta<typeof ContaineeNavigator> = {
    title: 'Ghostwire/ContaineeNavigator',
    component: ContaineeNavigator,
    args: {
        allnetns: discovery.networkNamespaces,
    },
    argTypes: {
        allnetns: { control: false },
        filter: { control: false },
    },
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof ContaineeNavigator>

export const Standard: Story = {}

/**
 * Thanks to our mock data, this containee navigator shows quite some stuff in
 * its sections by the kinds of containees. Inside the sections, the
 * containees are in the same order as in the wiring and details views, with
 * the containees of composer projects grouped by project and Kubernetes pods
 * grouped by their namespaces.
 */
export const FilterEmpty: Story = {
    args: {
        filterEmpty: true,
    },
}

export const NoLinks: Story = {
    args: {
        nolink: true,
    },
}

/**
 * The containee filter is applied per network namespace, using the same
 * matching rules as in the wiring and details views (`netnsMatchesFilter`):
 * the pattern "edge-iot" here matches the composed "edge-iot-core" container
 * by its container name, so only the containees of its network namespace get
 * listed.
 */
export const FilterByContaineeName: Story = {
    args: {
        filter: substring('edge-iot'),
    },
}

/**
 * The containee filter also matches composer project names: the
 * "edge-iot-core" container gets listed even though its name doesn't contain
 * the pattern "mock", because it is a member of the "mock" composer project.
 */
export const FilterByProjectName: Story = {
    args: {
        filter: substring('mock'),
    },
}
