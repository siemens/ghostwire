// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { CSSObject } from '@emotion/react'
import type { TypographyStyle } from '@mui/material/styles'

/**
 * Returns the specified theme typography variant as an Emotion CSS object, so
 * it can be spread into Emotion styles. Material UI types typography variants
 * as JSS-style CSS properties that allow `@font-face` rules, which Emotion's
 * CSS objects don't accept; Ghostwire's typography variants never contain
 * them.
 */
export const typography = (variant: TypographyStyle) => variant as CSSObject
