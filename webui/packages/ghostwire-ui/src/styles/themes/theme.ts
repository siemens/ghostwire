// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import '@emotion/react'

import { alpha, contrastRatio, lighten } from '../../utils/colors'
import { ghostwireColors } from './colors'
import type { IxTokens, IxTypographyToken } from './ix'

/** light or dark color schema of a theme. */
export type PaletteMode = 'light' | 'dark'

/**
 * The colors of a Ghostwire theme, derived from the iX design tokens. Besides
 * the general colors, there are the colors of the Ghostwire-specific UI
 * elements, so that they aren't scattered and duplicated all over the
 * components.
 */
export interface Palette {
    mode: PaletteMode
    primary: { main: string, light: string }
    secondary: { main: string }
    error: { main: string }
    warning: { main: string }
    info: { main: string }
    success: { main: string }
    background: { default: string, paper: string }
    text: { primary: string, secondary: string, disabled: string }
    divider: string
    action: {
        hover: string
        disabled: string
        focus: string
        hoverOpacity: number
        selectedOpacity: number
        focusOpacity: number
    }
    /** returns a light or dark text color legible on the specified color. */
    getContrastText: (background: string) => string

    outline: string // border color of outlined badges and buttons
    address: {
        // stubbornly using IPv6 terminology here :D
        prefix: string
        iid: string
    }
    bridgepaper: string
    capture: string
    logo: {
        body: string // body of the Ghostwire mascot
        face: string // eyes, mouth, and further details of the mascot
    }
    containee: {
        exited: string
        running: string
        paused: string
        pod: string
        bindmount: string
        privileged: { main: string, contrastText: string }
        elevated: { main: string }
    }
    operstate: {
        unknown: string
        up: string
        down: string
        lowerlayerdown: string
        dormant: string
    }
    operstateoutline: {
        unknown: string
        up: string
        down: string
        lowerlayerdown: string
        dormant: string
    }
    project: {
        avatar: string
        avataricon: string // icon color on the project avatar
        ieappavatar: string // Industrial Edge app project avatar
        ieappavataricon: string // icon color on the IE app project avatar
        contrastingavatar: string // avatar of app icons lacking contrast
    }
    routing: {
        selected: { light: string, dark: string }
    }
    wire: {
        default: string // fallback for wire types without a specific color
        down: string
        hot: string
        external: string
        pfvf: string
        maclvan: string
        ipvlan: string
        netkit: string
        netkitband: string
        veth: string
        vlan: string
        vxlan: string
    }
    sched: {
        nice: string // nice nice value color
        notnice: string // not-nice value color
        prio: string // non-0/non-1 prio value color
        relaxed: string // scheduler NORMAL/BATCH/IDLE color
        stressed: string // scheduler FIFO/RR/DEADLINE color
    }
    markdown: {
        avatar: string // backdrop of avatar icons in help and about content
    }
    print: string // page background when printing
}

/**
 * a font of the type scale; as a type alias instead of an interface, so that
 * it can be used directly as CSS styles.
 */
export type TypographyVariant = {
    fontFamily: string
    fontWeight: number
    fontSize: string
    lineHeight: number
    letterSpacing: string
}

/** the type scale of a Ghostwire theme, derived from the iX design tokens. */
export interface Typography {
    fontFamily: string
    /** monospace font family for network interface names, addresses, et cetera. */
    fontFamilyMono: string
    fontWeightMedium: number
    fontWeightBold: number
    /** returns the specified size in px in rem. */
    pxToRem: (px: number) => string
    h4: TypographyVariant
    h5: TypographyVariant
    h6: TypographyVariant
    subtitle1: TypographyVariant
    subtitle2: TypographyVariant
    body1: TypographyVariant
    caption: TypographyVariant
}

export interface TransitionOptions {
    /** duration in ms, defaulting to 300ms. */
    duration?: number
    easing?: string
    /** delay in ms, defaulting to none. */
    delay?: number
}

export interface Transitions {
    /** returns the CSS transition of the specified properties. */
    create: (props: string | string[], options?: TransitionOptions) => string
    duration: {
        shortest: number
        shorter: number
    }
}

/**
 * A Ghostwire theme, as passed to the styles of components.
 */
export interface GhostwireTheme {
    palette: Palette
    typography: Typography
    /**
     * returns the CSS lengths of the specified spacings, in multiples of 8px;
     * strings get passed through. Without any spacings, returns a single
     * spacing.
     */
    spacing: (...spacings: Array<number | string>) => string
    transitions: Transitions
    shape: { borderRadius: number }
}

// The components get their styles from Emotion, which needs to know the type of
// the theme passed to the styles.
declare module '@emotion/react' {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface Theme extends GhostwireTheme {}
}

const htmlFontSize = 16

const pxToRem = (px: number) => `${px / htmlFontSize}rem`

const spacing = (...spacings: Array<number | string>) =>
    (spacings.length ? spacings : [1])
        .map(spacing => typeof spacing === 'string' ? spacing : `${8 * spacing}px`)
        .join(' ')

const easeInOut = 'cubic-bezier(0.4, 0, 0.2, 1)'

const ms = (milliseconds: number) => `${Math.round(milliseconds)}ms`

const transitions: Transitions = {
    create: (props, { duration = 300, easing = easeInOut, delay = 0 } = {}) =>
        (Array.isArray(props) ? props : [props])
            .map(prop => `${prop} ${ms(duration)} ${easing} ${ms(delay)}`)
            .join(','),
    duration: {
        shortest: 150,
        shorter: 200,
    },
}

/**
 * Returns the Ghostwire theme in the specified palette mode, deriving its
 * colors and type scale from the specified iX design tokens.
 */
export const createTheme = ({ colors, refColors, fonts, sizes }: IxTokens, mode: PaletteMode): GhostwireTheme => {
    const color = (name: keyof typeof colors) => colors[name]
    // The fonts keep the slight letter spacing from Ghostwire's earlier
    // Material Design looks.
    const font = (name: IxTypographyToken, letterSpacing: string): TypographyVariant => ({
        fontFamily: fonts[name].fontFamily,
        fontWeight: fonts[name].fontWeight,
        fontSize: fonts[name].fontSize,
        lineHeight: fonts[name].lineHeight,
        letterSpacing,
    })

    const success = color('color-background-success')
    const danger = color('color-background-danger')
    const warning = color('color-background-warning')
    const caution = color('color-background-caution')
    const information = color('color-background-information')
    const accent = color('color-background-accent')
    // In light mode, the iX success green is too dark for the thin state
    // indicators next to dark icons, so these use the next lighter green.
    const running = (mode === 'light' && refColors['color-main-green-600']) || success
    const own = ghostwireColors(mode)

    const getContrastText = (background: string) =>
        contrastRatio(background, own.contrastText.light) >= 3
            ? own.contrastText.light
            : own.contrastText.dark

    return {
        palette: {
            mode,
            primary: { main: accent, light: lighten(accent, 0.2) },
            secondary: { main: color('color-background-neutral') },
            error: { main: danger },
            warning: { main: warning },
            info: { main: information },
            success: { main: success },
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
                disabled: color('color-text-disabled'),
                focus: own.focus,
                hoverOpacity: mode === 'dark' ? 0.08 : 0.04,
                selectedOpacity: mode === 'dark' ? 0.16 : 0.08,
                focusOpacity: 0.12,
            },
            getContrastText,

            outline: color('color-border-3'),
            address: {
                prefix: color('color-data-categorical-5'),
                iid: color('color-data-categorical-9'),
            },
            bridgepaper: alpha(information, 0.04),
            capture: color('color-text-information'),
            logo: { ...own.logo },
            containee: {
                exited: danger,
                running,
                paused: caution,
                pod: information,
                bindmount: color('color-data-categorical-13'),
                privileged: { main: danger, contrastText: getContrastText(danger) },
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
                contrastingavatar: own.contrastingAvatar,
            },
            routing: {
                selected: {
                    light: color('color-border-accent'),
                    dark: accent,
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
                vxlan: own.vxlan,
            },
            sched: {
                nice: color('color-text-success'),
                notnice: color('color-text-warning'),
                prio: color('color-text-danger'),
                relaxed: color('color-text-success'),
                stressed: color('color-text-danger'),
            },
            markdown: {
                avatar: alpha(own.avatar, 0.25),
            },
            print: own.print,
        },
        typography: {
            fontFamily: fonts['typography-body-paragraph'].fontFamily,
            fontFamilyMono: fonts['typography-code'].fontFamily,
            fontWeightMedium: 500,
            fontWeightBold: 700,
            pxToRem,
            h4: font('typography-h2', '0.00735em'),
            h5: font('typography-h3', '0em'),
            h6: font('typography-h4', '0.0075em'),
            subtitle1: font('typography-body-lg', '0.00938em'),
            subtitle2: font('typography-body-paragraph-sbold', '0.00714em'),
            body1: font('typography-body-paragraph', '0.00938em'),
            caption: font('typography-body-sm', '0.03333em'),
        },
        spacing,
        transitions,
        shape: {
            borderRadius: sizes['sizing-border-radius-sm'],
        },
    }
}
