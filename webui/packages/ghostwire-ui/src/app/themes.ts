// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { createTheme, type GhostwireTheme, IX_DEFAULT_THEME, loadedIxTheme, type PaletteMode } from '../styles/themes'

/**
 * Returns the Ghostwire theme for the specified palette mode, with the colors
 * and type scale derived from the design tokens of the specified iX theme. If
 * the specified iX theme hasn't been loaded, the theme derives from the
 * default iX theme instead.
 *
 * @throws Error if neither iX theme has been loaded.
 */
export const createGhostwireTheme = (mode: PaletteMode, ixTheme: string = IX_DEFAULT_THEME): GhostwireTheme => {
    const loaded = loadedIxTheme(ixTheme, mode)
    if (!loaded) {
        throw new Error(`Siemens iX theme "${ixTheme}" not loaded`)
    }
    return createTheme(loaded.tokens, mode)
}
