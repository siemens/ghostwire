// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import '@emotion/react'
import type { Theme as MuiTheme } from '@mui/material/styles'

// Ghostwire styles its UI elements using Emotion, while the theme passed down
// by the ThemeProvider still is the (augmented) Material UI theme. So we need
// to tell Emotion about the type of theme it gets to see.
declare module '@emotion/react' {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface Theme extends MuiTheme {}
}
