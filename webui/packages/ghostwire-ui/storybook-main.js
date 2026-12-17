// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

// Storybook main configuration for Storybooks with stories of Ghostwire's and
// downstream components and views; plain JavaScript, as Node doesn't strip
// types from modules inside node_modules. See also "ghostwire-ui/storybook"
// for the preview configuration.

import { ghostwireUI, mdxConfiguration } from './vite.js'

// Flattens nested plugin options, such as returned by the ghostwireUI() preset.
const flattened = (plugins) =>
    plugins.flatMap(p => Array.isArray(p) ? flattened(p) : [p])

// Whether the specified plugin is the ghostwireUI() preset's library plugin,
// the name of which might include the library's version and hash.
const isLibraryPlugin = (plugin) =>
    plugin?.name === 'ghostwire-ui' || plugin?.name?.startsWith('ghostwire-ui@')

// Drops the @mdx-js/rollup plugin, such as from the ghostwireUI() preset, as
// it otherwise conflicts with the MDX plugin of @storybook/addon-docs, which
// compiles MDX using the same mdxConfiguration instead.
const withoutMDXPlugin = (plugins) =>
    plugins.filter(p => p?.name !== '@mdx-js/rollup')

/**
 * Returns the specified Storybook main configuration completed with the docs
 * addon configured for Ghostwire's MDX, the ghostwireUI() Vite preset, and
 * Ghostwire's defaults for docs, core, features, and typescript.
 *
 * @param {import('@storybook/react-vite').StorybookConfig} config
 * @returns {import('@storybook/react-vite').StorybookConfig}
 */
export const ghostwireStorybook = (config) => {
    const { addons = [], docs, core, features, typescript, viteFinal, ...rest } = config
    return {
        ...rest,
        addons: [
            {
                name: '@storybook/addon-docs',
                options: {
                    mdxPluginOptions: {
                        mdxCompileOptions: {
                            ...mdxConfiguration,
                        },
                    },
                },
            },
            ...addons,
        ],
        docs: {
            defaultName: 'Description',
            ...docs,
        },
        core: {
            disableTelemetry: true,
            disableWhatsNewNotifications: true,
            ...core,
        },
        features: {
            // don't annoy with the "Get started" onboarding checklist in the
            // sidebar.
            sidebarOnboardingChecklist: false,
            ...features,
        },
        typescript: {
            check: true,
            ...typescript,
        },
        async viteFinal(viteConfig, options) {
            // apply the ghostwireUI() preset, unless the Vite configuration of
            // the Storybook's project already does, so that there is a single
            // copy of React, React Router, jotai, et cetera.
            let plugins = flattened(viteConfig.plugins ?? [])
            if (!plugins.some(isLibraryPlugin)) {
                plugins = [...plugins, ...flattened(ghostwireUI())]
            }
            // when serving the Storybook with the library inside node_modules,
            // also pre-bundle the dependencies of the library's Storybook
            // harness, see libraryPlugin in vite.js.
            for (const plugin of plugins.filter(isLibraryPlugin)) {
                plugin.api = { ...plugin.api, storybook: true }
            }
            viteConfig.plugins = withoutMDXPlugin(plugins)
            return viteFinal ? await viteFinal(viteConfig, options) : viteConfig
        },
    }
}

export default ghostwireStorybook
