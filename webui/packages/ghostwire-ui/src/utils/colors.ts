// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import colorRgba from 'color-rgba'

// Returns the red, green, and blue channels in [0..255] as well as the alpha
// channel in [0..1] of the specified CSS color.
const channels = (color: string) => {
    const rgba = colorRgba(color)
    if (rgba.length === 0) {
        throw new Error(`unsupported color "${color}"`)
    }
    return rgba
}

const clamp = (value: number) => Math.min(Math.max(value, 0), 1)

// Returns the specified channels as a CSS "rgb(...)" color, or as a CSS
// "rgba(...)" color in case of transparency.
const rgbColor = ([r, g, b]: number[], alpha: number) => {
    const rgb = [r, g, b].map(Math.trunc).join(', ')
    return alpha === 1 ? `rgb(${rgb})` : `rgba(${rgb}, ${alpha})`
}

/**
 * Returns the specified CSS color with its alpha channel (opacity) set to the
 * specified value in [0..1], replacing any alpha the color might already have.
 */
export const alpha = (color: string, value: number) => {
    const [r, g, b] = channels(color)
    return `rgba(${[r, g, b].map(Math.trunc).join(', ')}, ${clamp(value)})`
}

/**
 * Returns the specified CSS color lightened by mixing it with white, where the
 * coefficient in [0..1] is the share of white.
 */
export const lighten = (color: string, coefficient: number) => {
    const [r, g, b, a] = channels(color)
    const c = clamp(coefficient)
    return rgbColor([r, g, b].map(v => v + (255 - v) * c), a)
}

/**
 * Returns the specified CSS color darkened by mixing it with black, where the
 * coefficient in [0..1] is the share of black.
 */
export const darken = (color: string, coefficient: number) => {
    const [r, g, b, a] = channels(color)
    const c = clamp(coefficient)
    return rgbColor([r, g, b].map(v => v * (1 - c)), a)
}

/**
 * Returns the relative luminance in [0..1] of the specified CSS color, rounded
 * to three decimals, see also
 * https://www.w3.org/TR/WCAG21/#dfn-relative-luminance.
 */
export const luminance = (color: string) => {
    const [r, g, b] = channels(color).slice(0, 3).map(v => {
        v /= 255
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    })
    return Number((0.2126 * r + 0.7152 * g + 0.0722 * b).toFixed(3))
}

/**
 * Returns the contrast ratio in [1..21] between the specified CSS colors, see
 * also https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio.
 */
export const contrastRatio = (foreground: string, background: string) => {
    const a = luminance(foreground)
    const b = luminance(background)
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}
