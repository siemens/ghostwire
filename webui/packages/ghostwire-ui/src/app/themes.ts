// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { createTheme, type PaletteMode, type Theme, type ThemeOptions } from '@mui/material'
import { mergeWith } from 'lodash'

import { classicThemeOptions } from '../styles/themes'

// Deeply merges the sources into a new object, with arrays getting replaced
// instead of merged element-wise, like MUI's own deepmerge.
const deepmerge = <T extends object>(...sources: object[]): T => mergeWith(
    {}, ...sources,
    (_: unknown, src: unknown) => Array.isArray(src) ? src : undefined)

/**
 * Returns the default Ghostwire theme options for the specified palette mode,
 * that is, the classic Ghostwire look.
 */
export const ghostwireThemeOptions = (mode: PaletteMode): ThemeOptions => deepmerge<ThemeOptions>(
    classicThemeOptions(mode),
    { palette: { mode } },
)

/**
 * Creates a MUI theme for the specified palette mode from the default
 * Ghostwire theme options, deep-merged with the optional theme options (or
 * theme) overrides. As the Ghostwire-specific palette elements are always
 * present, overrides only need to specify what they want to change.
 */
export const createGhostwireTheme = (mode: PaletteMode, overrides?: ThemeOptions | Theme): Theme => {
    const theme = createTheme(deepmerge<ThemeOptions>(ghostwireThemeOptions(mode), overrides ?? {}))
    const privileged = theme.palette.containee.privileged
    return createTheme(theme, {
        palette: {
            containee: {
                privileged: {
                    ...privileged,
                    contrastText: theme.palette.getContrastText(privileged.main)
                }
            }
        }
    })
}
