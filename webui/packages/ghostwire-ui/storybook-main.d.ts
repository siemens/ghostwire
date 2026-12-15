// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { StorybookConfig } from '@storybook/react-vite'

/**
 * Returns the specified Storybook main configuration completed for stories of
 * Ghostwire's and downstream components and views:
 *
 * - the `@storybook/addon-docs` addon, compiling MDX using `mdxConfiguration`,
 *   prepended to the specified addons;
 * - a `viteFinal` applying the `ghostwireUI()` Vite preset, unless the
 *   Storybook's Vite configuration already does, and dropping the preset's
 *   MDX plugin in favor of the docs addon's, before calling the specified
 *   `viteFinal`, if any; with the library inside `node_modules`, such as
 *   linked using `portal:`, the dev server then pre-bundles the dependencies of
 *   `ghostwire-ui/storybook`, too;
 * - Ghostwire's defaults for `docs`, `core`, `features`, and `typescript`,
 *   which the specified configuration can override.
 *
 * The specified configuration provides at least the `framework`, that is,
 * `@storybook/react-vite`, and the `stories`.
 */
export declare const ghostwireStorybook: (config: StorybookConfig) => StorybookConfig

export default ghostwireStorybook
