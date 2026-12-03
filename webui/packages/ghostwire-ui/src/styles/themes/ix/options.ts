// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { alpha, type PaletteMode, type Shadows, type ThemeOptions } from '@mui/material/styles'

import type { IxTokens, IxTypographyToken } from './tokens'

/**
 * Returns the MUI theme options deriving the colors, shadows, and type scale
 * from the specified iX design tokens for the specified palette mode, keeping
 * MUI's font families, and using Roboto Mono as the monospace font family.
 */
export const ixThemeOptions = ({ colors, refColors, shadows, fonts, sizes }: IxTokens, mode: PaletteMode): ThemeOptions => {
    const color = (name: keyof typeof colors) => colors[name]
    const font = (name: IxTypographyToken) => ({ ...fonts[name] })

    // MUI wants 25 elevations, while iX has four shadow levels.
    const elevation = (level: number) =>
        level === 0 ? 'none'
            : level <= 2 ? shadows['color-effects-shadow-10']
                : level <= 6 ? shadows['color-effects-shadow-20']
                    : level <= 12 ? shadows['color-effects-shadow-30']
                        : shadows['color-effects-shadow-40']

    const success = color('color-background-success')
    const danger = color('color-background-danger')
    const warning = color('color-background-warning')
    const caution = color('color-background-caution')
    const information = color('color-background-information')
    const accent = color('color-background-accent')
    // In light mode, the iX success green is too dark for the thin state
    // indicators next to dark icons, so these use the next lighter green.
    const running = (mode === 'light' && refColors['color-main-green-600']) || success

    return {
        shape: {
            borderRadius: sizes['sizing-border-radius-sm'],
        },
        shadows: Array.from({ length: 25 }, (_, level) => elevation(level)) as Shadows,
        typography: {
            fontFamilyMono: "'Roboto Mono', monospace",
            h4: font('typography-h2'),
            h5: font('typography-h3'),
            h6: font('typography-h4'),
            subtitle1: font('typography-body-lg'),
            subtitle2: font('typography-body-paragraph-sbold'),
            body1: font('typography-body-paragraph'),
            body2: font('typography-body-paragraph'),
            caption: font('typography-body-sm'),
            overline: font('typography-body-sm-sbold'),
            button: { ...font('typography-body-sbold'), textTransform: 'none' },
        },
        palette: {
            primary: { main: accent, contrastText: color('color-text-on-accent') },
            secondary: {
                main: color('color-background-neutral'),
                contrastText: color('color-text-on-neutral'),
            },
            error: { main: danger, contrastText: color('color-text-on-danger') },
            warning: { main: warning, contrastText: color('color-text-on-warning') },
            info: { main: information, contrastText: color('color-text-on-information') },
            success: { main: success, contrastText: color('color-text-on-success') },
            background: {
                default: color('color-background-0'),
                paper: color('color-background-1'),
            },
            text: {
                primary: color('color-text-primary'),
                secondary: color('color-text-secondary'),
                disabled: color('color-text-disabled'),
            },
            divider: color('color-border-4'),
            action: {
                hover: color('color-background-hover'),
                selected: color('color-background-selected'),
                disabled: color('color-text-disabled'),
                disabledBackground: color('color-background-disabled'),
            },

            outline: color('color-border-3'),
            opaquehover: color('color-background-hover'),
            address: {
                prefix: color('color-data-categorical-5'),
                iid: color('color-data-categorical-9'),
            },
            bridgepaper: alpha(information, 0.04),
            capture: color('color-text-information'),
            containee: {
                exited: danger,
                running,
                paused: caution,
                pod: information,
                bindmount: color('color-data-categorical-13'),
                privileged: { main: danger },
                elevated: { main: caution },
            },
            // The operational states color icons and outlines, so they use
            // the iX status text colors that are legible on the backgrounds.
            operstate: {
                unknown: color('color-text-success'),
                up: color('color-text-success'),
                down: color('color-text-danger'),
                lowerlayerdown: color('color-text-warning'),
                dormant: color('color-text-caution'),
            },
            operstateoutline: {
                unknown: alpha(color('color-text-success'), 0.4),
                up: alpha(color('color-text-success'), 0.4),
                down: alpha(color('color-text-danger'), 0.4),
                lowerlayerdown: alpha(color('color-text-warning'), 0.4),
                dormant: alpha(color('color-text-caution'), 0.4),
            },
            // iX pairs its subtle backgrounds with the corresponding text
            // colors.
            project: {
                avatar: color('color-background-information-subtle'),
                avataricon: color('color-text-information'),
                ieappavatar: color('color-background-accent-secondary-hover'),
                ieappavataricon: color('color-text-accent'),
            },
            routing: {
                selected: {
                    main: accent,
                    light: color('color-border-accent'),
                    dark: accent,
                    contrastText: color('color-text-on-accent'),
                },
            },
            wire: {
                default: color('color-text-primary'),
                down: color('color-border-3'),
                hot: color('color-background-critical'),
                external: alpha(color('color-data-categorical-5'), 0.5),
                pfvf: color('color-data-categorical-14'),
                maclvan: color('color-data-categorical-4'),
                ipvlan: color('color-data-categorical-7'),
                netkit: caution,
                netkitband: color('color-text-on-caution'),
                veth: color('color-data-categorical-3'),
                vlan: color('color-data-categorical-12'),
                // fixed browns, as in dark mode the remaining iX categorical
                // colors are either too close to other wire colors or the same
                // yellow as the caution color of netkit wires.
                vxlan: mode === 'dark' ? '#c8915b' : '#8c6640',
            },
            sched: {
                nice: color('color-text-success'),
                notnice: color('color-text-warning'),
                prio: color('color-text-danger'),
                relaxed: color('color-text-success'),
                stressed: color('color-text-danger'),
            },
        },
        components: {
            MuiPaper: {
                styleOverrides: {
                    // iX uses distinct surface colors instead of MUI's dark
                    // mode elevation overlays.
                    root: { backgroundImage: 'none' },
                },
            },
            MuiButtonBase: {
                styleOverrides: {
                    root: {
                        '&.Mui-focusVisible': {
                            outline: `${sizes['sizing-focus-ring-width']}px solid ${color('color-effects-focus')}`,
                            outlineOffset: `${sizes['sizing-focus-ring-offset']}px`,
                        },
                    },
                },
            },
            MuiTooltip: {
                styleOverrides: {
                    tooltip: {
                        ...font('typography-body-sm'),
                        color: color('color-text-primary'),
                        backgroundColor: color('color-background-3'),
                        boxShadow: shadows['color-effects-shadow-40'],
                    },
                    arrow: {
                        color: color('color-background-3'),
                    },
                },
            },
            MuiTableCell: {
                styleOverrides: {
                    root: { borderBottomColor: color('color-border-4') },
                    head: { fontWeight: fonts['typography-body-sbold'].fontWeight },
                },
            },
            MuiDialog: {
                styleOverrides: {
                    root: {
                        '& .MuiBackdrop-root': { backgroundColor: color('color-effects-backdrop') },
                    },
                },
            },
        },
    }
}
