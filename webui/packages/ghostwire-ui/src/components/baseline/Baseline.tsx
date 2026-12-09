// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { Global, type Theme } from '@emotion/react'

const baselineStyles = ({ palette, typography }: Theme) => ({
    html: {
        WebkitFontSmoothing: 'antialiased',
        MozOsxFontSmoothing: 'grayscale',
        boxSizing: 'border-box',
        WebkitTextSizeAdjust: '100%',
        colorScheme: palette.mode,
    },
    '*, *::before, *::after': {
        boxSizing: 'inherit',
    },
    'strong, b': {
        fontWeight: typography.fontWeightBold,
    },
    body: {
        margin: 0,
        color: palette.text.primary,
        ...typography.body1,
        backgroundColor: palette.background.default,
        '@media print': {
            backgroundColor: palette.print,
        },
        '&::backdrop': {
            backgroundColor: palette.background.default,
        },
    },
} as const)

/**
 * Renders the global baseline styles of the document using the theme: the
 * color scheme, box sizing, as well as the page's text color, font, and
 * background.
 */
export const Baseline = () => <Global styles={baselineStyles} />
