// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Meta, StoryObj } from '@storybook/react-vite'

import type { JSONObject } from 'ghostwire-ui'
import type { GhostwireStoryParameters } from 'ghostwire-ui/storybook'

import discovery from '../overlay/help/discovery.json'
import { zoneNameCaseSetting } from '../overlay/settings'
import { Zones } from '../overlay/Zones'
import { zonesExtension } from '../overlay/zonesextension'

const meta: Meta<typeof Zones> = {
    title: 'Example/Zones',
    component: Zones,
    parameters: {
        // the discovery with the zones of the example discovery extension.
        ghostwire: {
            discovery: {
                ...discovery,
                'example.org/zones': {
                    4026532300: 'core',
                    4026532400: 'dmz',
                },
            } as JSONObject,
            extensions: [zonesExtension],
        } satisfies GhostwireStoryParameters,
    },
    tags: ['autodocs'],
}

export default meta

type Story = StoryObj<typeof Zones>

/**
 * Shows the zones of the discovery's extension data, with the zone names
 * capitalized, as the stories start with the help values of the settings.
 */
export const Standard: Story = {}

/** Shows the zone names in upper case, as chosen in the zones settings. */
export const UpperCaseZoneNames: Story = {
    parameters: {
        ghostwire: {
            settings: [[zoneNameCaseSetting, 'upper']],
        } satisfies GhostwireStoryParameters,
    },
}
