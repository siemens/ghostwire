// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { createTheme, type CSSObject, type PaletteMode, type Theme, type ThemeOptions } from '@mui/material'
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

// Returns the CSS baseline styles of the body as configured by the specified
// theme.
const baselineBody = (theme: Theme): CSSObject => {
    const overrides = theme.components?.MuiCssBaseline?.styleOverrides
    const body = overrides && typeof overrides === 'object' && 'body' in overrides
        && overrides.body && typeof overrides.body === 'object'
        ? overrides.body as CSSObject
        : {}
    return {
        color: theme.palette.text.primary,
        ...theme.typography.body1,
        backgroundColor: theme.palette.background.default,
        ...body,
    }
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
                    // The iX foundation styles the body with the same
                    // specificity as the CSS baseline, but gets injected
                    // later. So the theme's body styles need a higher
                    // specificity in order to win.
                    ':root body': baselineBody(theme),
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
