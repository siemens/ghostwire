// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { PaletteMode } from './theme'

/**
 * Returns Ghostwire's own colors in the specified palette mode, where the iX
 * design tokens don't fit. These are the only fixed colors in the web UI's
 * sources, as all other colors derive from the design tokens of the iX theme;
 * the lint configuration thus allows raw colors only here.
 */
export const ghostwireColors = (mode: PaletteMode) => ({
    // the Ghostwire mascot, same as in the index.html page shell.
    logo: {
        body: '#0f6674',
        face: '#fff',
    },
    // browns, as in dark mode the remaining iX categorical colors are either
    // too close to other wire colors or the same yellow as the caution color
    // of netkit wires.
    vxlan: mode === 'dark' ? '#c8915b' : '#8c6640',
    // the page background when printing.
    print: '#fff',
})
