// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

// An example iX brand theme for the branded e2e build: it is the iX community
// theme under a different name, with different background tokens; see
// config.tsx. Real brand themes would rather be loaded as CSS files, such as
// from a theme package.

/** name of the example iX theme. */
export const exampleTheme = 'example'

/** background-0 and background-1 token values of the example theme. */
export const exampleBackgrounds = {
    light: ['#faf7fc', '#ede4f3'],
    dark: ['#120a1e', '#2a1a3a'],
} as const
