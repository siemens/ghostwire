// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { createTheme, type PaletteMode, type Theme, type ThemeOptions } from '@mui/material'
import { mergeWith } from 'lodash'

import { IX_DEFAULT_THEME, ixThemeOptions, loadedIxTheme } from '../styles/themes'

// Deeply merges the sources into a new object, with arrays getting replaced
// instead of merged element-wise, like MUI's own deepmerge.
const deepmerge = <T extends object>(...sources: object[]): T => mergeWith(
    {}, ...sources,
    (_: unknown, src: unknown) => Array.isArray(src) ? src : undefined)

/**
 * Returns the default Ghostwire theme options for the specified palette mode,
 * with the colors, shadows, and type scale derived from the design tokens of
 * the specified iX theme. If the specified iX theme hasn't been loaded, the
 * theme options derive from the default iX theme instead.
 *
 * @throws Error if neither iX theme has been loaded.
 */
export const ghostwireThemeOptions = (mode: PaletteMode, ixTheme: string = IX_DEFAULT_THEME): ThemeOptions => {
    const loaded = loadedIxTheme(ixTheme, mode)
    if (!loaded) {
        throw new Error(`Siemens iX theme "${ixTheme}" not loaded`)
    }
    return deepmerge<ThemeOptions>(ixThemeOptions(loaded.tokens, mode), { palette: { mode } })
}

/**
 * Creates a MUI theme for the specified palette mode from the default
 * Ghostwire theme options for the specified iX theme, deep-merged with the
 * optional theme options (or theme) overrides. As the Ghostwire-specific
 * palette elements are always present, overrides only need to specify what
 * they want to change.
 */
export const createGhostwireTheme = (
    mode: PaletteMode,
    overrides?: ThemeOptions | Theme,
    ixTheme: string = IX_DEFAULT_THEME,
): Theme => {
    const theme = createTheme(deepmerge<ThemeOptions>(ghostwireThemeOptions(mode, ixTheme), overrides ?? {}))
    const privileged = theme.palette.containee.privileged
    return createTheme(theme, {
        palette: {
            containee: {
                privileged: {
                    ...privileged,
                    contrastText: theme.palette.getContrastText(privileged.main)
                }
            }
        },
        components: {
            MuiCssBaseline: {
                styleOverrides: {
                    // The iX components use the theme's font families and
                    // color scheme.
                    'html[data-ix-theme][data-ix-color-schema]': {
                        colorScheme: mode,
                        '--theme-font-family': theme.typography.fontFamily,
                        '--si-ref-typography-font-family-sans': theme.typography.fontFamily,
                        '--si-ref-typography-font-family-mono': theme.typography.fontFamilyMono,
                    },
                },
            },
        },
    })
}
