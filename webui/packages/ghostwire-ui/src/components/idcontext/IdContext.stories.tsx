// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import { Card } from '../card'

import { useContextualId } from './useidcontext'
import { IdContext } from './IdContext'

const ShowIdContext = ({ id }: { id: string }) => {
    const uid = useContextualId(id)
    return <div>DOM element identifier is "{uid}".</div>
}

const meta: Meta<typeof IdContext> = {
    title: 'Universal/IdContext',
    component: IdContext,
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof IdContext>

/**
 * This story demonstrates how to introduce separate DOM element identifier
 * contexts, or prefixes. The decorator wrapping these stories automatically
 * establishes identifier contexts for each story individually. However, in
 * your own applications you need to establish different contexts "manually" as
 * required.
 */
export const SeparateContexts: Story = {
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '16px' }}>
            <Card>
                <div style={{ padding: '8px' }}>
                    <IdContext>
                        <ShowIdContext id="A" />
                        <ShowIdContext id="B" />
                    </IdContext>
                </div>
            </Card>
            <Card>
                <div style={{ padding: '8px' }}>
                    <IdContext>
                        <ShowIdContext id="A" />
                    </IdContext>
                </div>
            </Card>
        </div>
    ),
}
