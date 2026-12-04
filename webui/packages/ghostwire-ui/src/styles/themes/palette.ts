// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import '@mui/material/styles'
import type { PaletteColor, SimplePaletteColorOptions } from '@mui/material/styles'

// We augment the existing Material-UI theme with new elements for uniform color
// styling of Ghostwire UI elements beyond the predefined Material UI elements.
// This avoids scattering and potentially duplicating the same color
// configurations all over the various Ghostwire-specific UI elements.
//
// See also:
// https://medium.com/javascript-in-plain-english/extend-material-ui-theme-in-typescript-a462e207131f
declare module '@mui/material/styles' {

    interface Palette {
        outline: string, // border color of outlined badges and buttons
        opaquehover: string, // opaque hover background on top of paper
        address: {
            // stubbornly using IPv6 terminology here :D
            prefix: string,
            iid: string,
        },
        bridgepaper: string,
        capture: string,
        logo: {
            body: string, // body of the Ghostwire mascot
            face: string, // eyes, mouth, and further details of the mascot
        },
        containee: {
            exited: string,
            running: string,
            paused: string,
            pod: string,
            bindmount: string,
            privileged: PaletteColor,
            elevated: PaletteColor,
        },
        operstate: {
            unknown: string,
            up: string,
            down: string,
            lowerlayerdown: string,
            dormant: string,
        },
        operstateoutline: {
            unknown: string,
            up: string,
            down: string,
            lowerlayerdown: string,
            dormant: string,
        },
        project: {
            avatar: string,
            avataricon: string, // icon color on the project avatar
            ieappavatar: string, // Industrial Edge app project avatar
            ieappavataricon: string, // icon color on the IE app project avatar
        },
        routing: {
            selected: PaletteColor,
        },
        wire: {
            default: string, // fallback for wire types without a specific color
            down: string,
            hot: string,
            external: string,
            pfvf: string,
            maclvan: string,
            ipvlan: string,
            netkit: string,
            netkitband: string,
            veth: string,
            vlan: string,
            vxlan: string,
        },
        sched: {
            nice: string // nice nice value color
            notnice: string // not-nice value color
            prio: string // non-0/non-1 prio value color
            relaxed: string // scheduler NORMAL/BATCH/IDLE color
            stressed: string // scheduler FIFO/RR/DEADLINE color
        },
        // help and about content; optional so that it defaults to the primary
        // color, also when only overriding the primary color.
        markdown?: {
            heading?: string // heading color, such as "inherit" for the text color
        },
    }

    // allow configuration using `createMuiTheme`
    interface PaletteOptions {
        outline?: string,
        opaquehover?: string,
        address?: {
            prefix?: string,
            iid?: string,
        },
        bridgepaper?: string,
        capture?: string,
        logo?: {
            body?: string,
            face?: string,
        },
        containee?: {
            exited?: string,
            running?: string,
            paused?: string,
            pod?: string,
            bindmount?: string,
            privileged?: SimplePaletteColorOptions,
            elevated?: SimplePaletteColorOptions,
        },
        operstate?: {
            unknown?: string,
            up?: string,
            down?: string,
            lowerlayerdown?: string,
            dormant?: string,
        },
        operstateoutline?: {
            unknown?: string,
            up?: string,
            down?: string,
            lowerlayerdown?: string,
            dormant?: string,
        },
        project?: {
            avatar?: string,
            avataricon?: string,
            ieappavatar?: string,
            ieappavataricon?: string,
        },
        routing?: {
            selected?: SimplePaletteColorOptions,
        },
        wire?: {
            default?: string,
            down?: string,
            hot?: string,
            external?: string,
            pfvf?: string,
            maclvan?: string,
            ipvlan?: string,
            netkit?: string,
            netkitband?: string,
            veth?: string,
            vlan?: string,
            vxlan?: string,
        },
        sched?: {
            nice?: string
            notnice?: string
            prio?: string
            relaxed?: string
            stressed?: string
        },
        markdown?: {
            heading?: string
        },
    }
    
}
