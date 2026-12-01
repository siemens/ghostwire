// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { PaletteMode, ThemeOptions } from '@mui/material/styles'

import { classicDarkThemeOptions } from './dark'
import { classicLightThemeOptions } from './light'

export * from './light'
export * from './dark'

/**
 * Returns the theme options of the classic Ghostwire look for the specified
 * palette mode.
 */
export const classicThemeOptions = (mode: PaletteMode): ThemeOptions =>
    mode === 'dark' ? classicDarkThemeOptions : classicLightThemeOptions
