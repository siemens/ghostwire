// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { ghostwireStorybook } from '../storybook-main.js'

export default ghostwireStorybook({
    framework: {
        name: '@storybook/react-vite',
        options: {},
    },

    stories: [
        '../src/**/*.stories.@(ts|tsx)',
        '../src/*.mdx',
    ],

    addons: [
        '@storybook/addon-links',
    ],

    // sort components by title, but keep the stories in their file order.
    storySorts: [
        (a, b) => a.title === b.title ? 0 : a.title.localeCompare(b.title, undefined, { numeric: true }),
    ],
})
