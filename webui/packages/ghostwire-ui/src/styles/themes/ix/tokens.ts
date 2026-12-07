// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { PaletteMode } from '@mui/material/styles'

/** name of the iX theme used unless configured otherwise. */
export const IX_DEFAULT_THEME = 'community'

// The iX system design tokens used by the Ghostwire MUI themes, without their
// "--si-sys-" prefix.
const colorTokens = [
    'color-background-0',
    'color-background-1',
    'color-background-3',
    'color-background-accent',
    'color-background-accent-secondary-hover',
    'color-background-active',
    'color-background-caution',
    'color-background-critical',
    'color-background-danger',
    'color-background-disabled',
    'color-background-hover',
    'color-background-information',
    'color-background-information-subtle',
    'color-background-neutral',
    'color-background-selected',
    'color-background-success',
    'color-background-warning',
    'color-border-3',
    'color-border-4',
    'color-border-accent',
    'color-data-categorical-3',
    'color-data-categorical-4',
    'color-data-categorical-5',
    'color-data-categorical-7',
    'color-data-categorical-9',
    'color-data-categorical-12',
    'color-data-categorical-13',
    'color-data-categorical-14',
    'color-effects-focus',
    'color-text-accent',
    'color-text-caution',
    'color-text-danger',
    'color-text-disabled',
    'color-text-information',
    'color-text-on-accent',
    'color-text-on-caution',
    'color-text-on-danger',
    'color-text-on-information',
    'color-text-on-neutral',
    'color-text-on-success',
    'color-text-on-warning',
    'color-text-primary',
    'color-text-secondary',
    'color-text-success',
    'color-text-warning',
] as const

const shadowTokens = [
    'color-effects-shadow-10',
    'color-effects-shadow-20',
    'color-effects-shadow-30',
    'color-effects-shadow-40',
] as const

const typographyTokens = [
    'typography-h2',
    'typography-h3',
    'typography-h4',
    'typography-body-lg',
    'typography-body-paragraph',
    'typography-body-paragraph-sbold',
    'typography-body-sbold',
    'typography-body-sm',
    'typography-body-sm-sbold',
] as const

const sizeTokens = [
    'sizing-border-radius-sm',
    'sizing-focus-ring-width',
    'sizing-focus-ring-offset',
] as const

// The iX reference design tokens used where the system design tokens fall
// short, without their "--si-ref-" prefix. As reference tokens are specific to
// the iX themes, they are optional.
const refColorTokens = [
    'color-main-green-600',
] as const

export type IxColorToken = typeof colorTokens[number]
export type IxRefColorToken = typeof refColorTokens[number]
export type IxShadowToken = typeof shadowTokens[number]
export type IxTypographyToken = typeof typographyTokens[number]
export type IxSizeToken = typeof sizeTokens[number]

/** font size (in rem), unitless line height, and font weight of an iX font. */
export interface IxFont {
    fontSize: string
    lineHeight: number
    fontWeight: number
}

/**
 * The resolved values of the iX design tokens used by the Ghostwire MUI
 * themes: colors as CSS rgb() colors, shadows as CSS box-shadows, fonts, and
 * sizes in pixels. Reference colors are only present when the iX theme
 * defines them.
 */
export interface IxTokens {
    colors: Record<IxColorToken, string>
    refColors: Partial<Record<IxRefColorToken, string>>
    shadows: Record<IxShadowToken, string>
    fonts: Record<IxTypographyToken, IxFont>
    sizes: Record<IxSizeToken, number>
}

/**
 * Returns the name and the design tokens of the iX theme to use in the
 * specified color schema: the specified iX theme if its CSS has been loaded,
 * otherwise the default iX theme, the CSS of which the web UI always loads.
 * Returns undefined if neither has been loaded, such as when there is no
 * document.
 */
export const loadedIxTheme = (ixTheme: string, mode: PaletteMode): { name: string, tokens: IxTokens } | undefined => {
    const tokens = readIxTokens(ixTheme, mode)
    if (tokens) {
        return { name: ixTheme, tokens }
    }
    const fallback = ixTheme !== IX_DEFAULT_THEME ? readIxTokens(IX_DEFAULT_THEME, mode) : undefined
    if (!fallback) {
        return undefined
    }
    console.warn(`Siemens iX theme "${ixTheme}" not loaded, falling back to "${IX_DEFAULT_THEME}"`)
    return { name: IX_DEFAULT_THEME, tokens: fallback }
}

/**
 * Returns the resolved values of the iX design tokens of the specified iX
 * theme in the specified color schema, or undefined if the iX theme isn't
 * loaded, such as when its CSS is missing.
 *
 * As the iX themes define their tokens on elements with data-ix-theme and
 * data-ix-color-schema attributes, the tokens get resolved using a hidden probe
 * element with these attributes, independent of the current theme of the
 * document. As tokens might use light-dark(), such as the Siemens Design
 * Language tokens do, the probe also gets the color scheme of the color schema,
 * independent of the document's current color scheme. Resolving the token
 * values through CSS properties of the probe turns any iX color notation, such
 * as relative colors, into plain rgb() colors that MUI's color manipulation
 * functions understand.
 */
export const readIxTokens = (ixTheme: string, mode: PaletteMode): IxTokens | undefined => {
    if (typeof document === 'undefined' || !document.body) {
        return undefined
    }
    const probe = document.createElement('div')
    probe.dataset.ixTheme = ixTheme
    probe.dataset.ixColorSchema = mode
    probe.setAttribute('aria-hidden', 'true')
    Object.assign(probe.style, {
        colorScheme: mode,
        position: 'absolute',
        visibility: 'hidden',
        pointerEvents: 'none',
        width: '0',
        height: '0',
        overflow: 'hidden',
    })
    document.body.appendChild(probe)
    try {
        const style = getComputedStyle(probe)
        const token = (name: string) => style.getPropertyValue(`--si-sys-${name}`).trim()
        if (![...colorTokens, ...shadowTokens, ...typographyTokens, ...sizeTokens]
            .every(name => token(name) !== '')) {
            return undefined
        }
        const resolve = <T extends string, V>(names: readonly T[], value: (name: T) => V) =>
            Object.fromEntries(names.map(name => [name, value(name)])) as Record<T, V>

        const colors = resolve(colorTokens, name => {
            probe.style.color = `var(--si-sys-${name})`
            return style.color
        })
        const refColors = Object.fromEntries(refColorTokens
            .filter(name => style.getPropertyValue(`--si-ref-${name}`).trim() !== '')
            .map(name => {
                probe.style.color = `var(--si-ref-${name})`
                return [name, style.color]
            })) as IxTokens['refColors']
        const shadows = resolve(shadowTokens, name => {
            probe.style.boxShadow = `var(--si-sys-${name})`
            return style.boxShadow
        })
        if (Object.values(shadows).some(shadow => shadow === 'none' || shadow === '')) {
            return undefined
        }
        const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
        const fonts = resolve(typographyTokens, name => {
            probe.style.font = `var(--si-sys-${name})`
            const fontSize = parseFloat(style.fontSize)
            // the resolved line height is either in pixels or unitless.
            const lineHeight = style.lineHeight.endsWith('px')
                ? parseFloat(style.lineHeight) / fontSize
                : parseFloat(style.lineHeight)
            return {
                fontSize: `${fontSize / rootFontSize}rem`,
                lineHeight: Number.isFinite(lineHeight) ? Math.round(lineHeight * 1000) / 1000 : 1.2,
                fontWeight: parseInt(style.fontWeight, 10) || 400,
            }
        })
        const sizes = resolve(sizeTokens, name => parseFloat(token(name)))
        return { colors, refColors, shadows, fonts, sizes }
    } finally {
        probe.remove()
    }
}
