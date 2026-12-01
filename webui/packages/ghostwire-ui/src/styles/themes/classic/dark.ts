// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { indigo, blue, red, green, orange, grey, pink, lightGreen } from '@mui/material/colors'
import type { ThemeOptions } from '@mui/material/styles'
import { cloneDeep, merge as mergeDeep } from 'lodash'

import { rgba } from '../../../utils/rgba'
import { classicLightThemeOptions } from './light'

/**
 * Theme options of the classic Ghostwire look in dark mode, based on the light
 * mode theme options.
 */
export const classicDarkThemeOptions: ThemeOptions = mergeDeep(
    cloneDeep(classicLightThemeOptions),
    {
        palette: {
            mode: 'dark',
            background: {
                default: '#303030', // restore v4 palette
                paper: '#424242',
            },
            outline: 'rgba(255, 255, 255, 0.23)',
            opaquehover: 'rgb(10, 10, 10)',
            address: {
                prefix: indigo[200],
                iid: pink[200],
            },
            bridgepaper: rgba(blue[800], 0.03),
            capture: indigo[300],
            containee: {
                pod: blue[500],
                bindmount: blue[700],
            },
            operstate: {
                up: green[500],
                down: red[500],
                lowerlayerdown: red[700],
            },
            operstateoutline: {
                unknown: 'rgba(155, 255, 155, 0.23)',
                up: 'rgba(155, 255, 155, 0.23)',
                down: 'rgba(255, 116, 116, 0.23)',
                lowerlayerdown: 'rgba(255, 116, 116, 0.23)',
                dormant: 'rgba(37, 90, 223, 0.23)',
            },
            wire: {
                down: grey[700],
                external: `${rgba(indigo[300], 0.5)}`,
                pfvf: orange[700],
            },
            sched: {
                nice: lightGreen[500],
                notnice: orange[500],
            },
        },
    }
)

