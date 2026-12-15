// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

// A downstream Storybook with stories of the branded e2e overlay's components
// and views, configured only through ghostwire-ui/storybook-main and
// ghostwire-ui/storybook; built using "yarn build-storybook:branded".

import { ghostwireStorybook } from 'ghostwire-ui/storybook-main'

export default ghostwireStorybook({
    framework: {
        name: '@storybook/react-vite',
        options: {},
    },
    stories: [
        '../*.stories.@(ts|tsx)',
    ],
})
