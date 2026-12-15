// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import '@fontsource/roboto/300.css'
import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/700.css'
import '@fontsource/roboto-mono/400.css'

import type { Preview } from '@storybook/react-vite'

import { NEVER } from '../src/components/cutoffselector'
import { createGhostwirePreview, type GhostwireStoryParameters } from '../src/storybook'
import {
    containeesCutoffSetting, nifsCutoffSetting, portsCutoffSetting, routesCutoffSetting,
    showIpv6Setting, showMACSetting, showNamespaceIdsSetting,
} from '../src/views/settings'

const ghostwirePreview = createGhostwirePreview({
    // the upstream stories show the upstream settings at their initial values,
    // instead of at the help values of the settings having any.
    settings: [
        [showMACSetting, false],
        [showIpv6Setting, false],
        [showNamespaceIdsSetting, false],
        [containeesCutoffSetting, 3],
        [portsCutoffSetting, 10],
        [routesCutoffSetting, 10],
        [nifsCutoffSetting, NEVER],
    ],
})

const preview: Preview = {
    ...ghostwirePreview,
    parameters: {
        ...ghostwirePreview.parameters,
        ghostwire: {
            // containee navigation in the upstream components scrolls to the
            // network namespaces, as in the upstream views.
            detailsNavigation: false,
        } satisfies GhostwireStoryParameters,
    },
}

export default preview
