// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useRef } from 'react'

import type { Meta, StoryObj } from '@storybook/react-vite'


import { IxButton } from '@siemens/ix-react'

import { Card } from '../card'

import { useScreenShooterModal } from './context'
import { ScreenShooter } from './ScreenShooter'

const Shootable = () => {
    const ref = useRef<HTMLDivElement>(null)
    const setModal = useScreenShooterModal()
    return <>
        <div style={{ padding: '16px' }} ref={ref}>
            <Card>
                <div style={{ padding: '16px' }}>FOO<b>BAR</b>!</div>
            </Card>
        </div>
        <IxButton variant="secondary" onClick={() => setModal?.(ref.current)}>
            Capture
        </IxButton>
    </>
}

const meta: Meta<typeof ScreenShooter> = {
    title: 'Universal/ScreenShooter',
    component: ScreenShooter,
    args: {
        children: <Shootable />,
    },
    argTypes: {
        children: { control: false },
    },
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof ScreenShooter>

export const Standard: Story = {}

export const CustomBasename: Story = {
    args: {
        basename: 'foobar',
    },
}
