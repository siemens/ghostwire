// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { ReactNode } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'

import { Provider, useAtomValue } from 'jotai'
import { useHydrateAtoms } from 'jotai/utils'

import { IxTypography } from '@siemens/ix-react'

import { discoveryRefreshIntervalAtom } from '../../views/settings'

import { refreshIntervalsAtom, type RefresherInterval } from './intervals'
import { Refresher } from './Refresher'

const Interval = () => {
    const refreshInterval = useAtomValue(discoveryRefreshIntervalAtom)
    return <IxTypography format="body-paragraph">interval: {refreshInterval === null ? 'off' : `${refreshInterval}ms`}</IxTypography>
}

// Sets the intervals offered by the refresher, as the app does from its
// configuration.
const RefreshIntervals = ({ intervals, children }: {
    intervals: readonly RefresherInterval[]
    children: ReactNode
}) => {
    useHydrateAtoms(new Map([[refreshIntervalsAtom, intervals]]))
    return children
}

const meta: Meta<typeof Refresher> = {
    title: 'Ghostwire/Refresher',
    component: Refresher,
    decorators: [
        (Story) => <Provider>
            <Interval />
            <Story />
        </Provider>,
    ],
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof Refresher>

export const DefaultIntervals: Story = {}

export const CustomIntervals: Story = {
    decorators: [
        (Story) => <RefreshIntervals intervals={[
            { interval: null },
            { interval: 2000, label: 'every other second' },
            { interval: 10 * 1000 },
            { interval: 90 * 1000 },
        ]}>
            <Story />
        </RefreshIntervals>,
    ],
}
