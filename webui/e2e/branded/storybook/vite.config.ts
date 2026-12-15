// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The Storybook's Vite configuration, like an app's, but without the
// ghostwireUI() preset, which ghostwireStorybook() then adds. It resolves the
// library inside node_modules, as downstreams linking it via "portal:" do, so
// that the Storybook's dev server pre-bundles the library's dependencies
// instead of the library itself, as the preset arranges.
export default defineConfig({
    plugins: [react()],
    resolve: {
        preserveSymlinks: true,
    },
})
