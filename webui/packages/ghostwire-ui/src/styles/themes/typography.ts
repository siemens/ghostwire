// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import '@mui/material/styles'

// We augment the Material UI typography with the monospace font family used
// for network interface names, addresses, ports, and code, so that themes can
// change it in a single place.
declare module '@mui/material/styles' {

    interface TypographyVariants {
        fontFamilyMono: string
    }

    // allow configuration using `createTheme`
    interface TypographyVariantsOptions {
        fontFamilyMono?: string
    }

}
