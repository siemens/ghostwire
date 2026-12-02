// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { indigo, purple, blue, red, green, amber, yellow, orange, grey, pink, lightGreen } from '@mui/material/colors'
import { darken, lighten, type ThemeOptions } from '@mui/material/styles'

import { rgba } from '../../../utils/rgba'

/**
 * Theme options of the classic Ghostwire look in light mode.
 */
export const classicLightThemeOptions: ThemeOptions = {
    components: {
        MuiSelect: {
            defaultProps: {
                variant: 'standard', // MUI v4 default.
            },
        },
        MuiCssBaseline: {
            styleOverrides: {
                body: {
                    fontSize: '0.875rem', // ...go back to typography body2 font size as in MUI v4.
                    lineHeight: 1.43,
                    letterSpacing: '0.01071em',
                },
            },
        },
    },
    typography: {
        fontFamilyMono: "'Roboto Mono', monospace",
    },
    palette: {
        mode: 'light',
        primary: { main: '#009999' },
        secondary: { main: '#ffc400' },
        background: {
            default: '#fafafa', // restore v4 palette
            paper: '#fff',
        },
        outline: 'rgba(0, 0, 0, 0.23)',
        opaquehover: 'rgb(245, 245, 245)',
        address: {
            prefix: indigo[600],
            iid: purple[700],
        },
        bridgepaper: rgba(blue[900], 0.03),
        capture: blue[900],
        containee: {
            exited: red[800],
            running: green[700],
            paused: amber[600],
            pod: blue[700],
            bindmount: blue[800],
            privileged: {
                main: red.A400,
            },
            elevated: {
                main: yellow[700],
            },
        },
        operstate: {
            unknown: green[700], // sic!
            up: green[700],
            down: red[800],
            lowerlayerdown: red[500],
            dormant: amber[700],
        },
        operstateoutline: {
            unknown: rgba(green[700], 0.23),
            up: rgba(green[700], 0.23),
            down: rgba(red[800], 0.23),
            lowerlayerdown: rgba(red[500], 0.23),
            dormant: rgba(amber[700], 0.23),
        },
        project: {
            avatar: lighten('#1993ef', 0.6),
            avataricon: darken('#1993ef', 0.4),
            ieappavatar: lighten('#009999', 0.6),
            ieappavataricon: darken('#009999', 0.4),
        },
        routing: {
            selected: {
                main: '',
                light: orange[300],
                dark: orange[700],
                contrastText: ''
            },
        },
        wire: {
            default: '#000', // fallback color, could be replaced with something more visible if needed
            down: grey[400],
            hot: pink[900],
            external: `${rgba(indigo[500], 0.5)}`,
            pfvf: orange[300],
            maclvan: '#008b8b',
            ipvlan: '#6a5acd',
            netkit: '#ffb300', // bee-like stripes together with black
            netkitband: '#000',
            veth: '#008800', // Profinepp green ;)
            vlan: '#c71585',
            vxlan: '#b8860b',
        },
        sched: {
            nice: lightGreen[700],
            notnice: orange[900],
            prio: red[400],
            relaxed: lightGreen[400],
            stressed: red[400],
        },
    },
}
