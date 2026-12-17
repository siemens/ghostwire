// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import '@emotion/react'

import { alpha, contrastRatio } from '../../utils/colors'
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
    primary: { main: string }
    secondary: { main: string }
    error: { main: string }
    warning: { main: string }
    info: { main: string }
    success: { main: string }
    background: { default: string, paper: string }
    text: { primary: string, secondary: string, disabled: string }
    divider: string
    /**
     * returns the iX primary or inverse text color, whichever is more legible
     * on the specified color.
     */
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
        podicon: string // icon color on filled pod avatars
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
        selected: string // border of the network namespace navigated to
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
        glow: string // wires and network interfaces standing out, such as of the proxy-redirect network
    }
    sched: {
        nice: string // nice nice value color
        notnice: string // not-nice value color
        prio: string // non-0/non-1 prio value color
        relaxed: string // scheduler NORMAL/BATCH/IDLE color
        stressed: string // scheduler FIFO/RR/DEADLINE color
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
}

/** the type scale of a Ghostwire theme, derived from the iX design tokens. */
export interface Typography {
    fontFamily: string
    /** monospace font family for network interface names, addresses, et cetera. */
    fontFamilyMono: string
    fontWeightBold: number
    h4: TypographyVariant
    h5: TypographyVariant
    h6: TypographyVariant
    subtitle1: TypographyVariant
    subtitle2: TypographyVariant
    body1: TypographyVariant
    caption: TypographyVariant
}

/**
 * the durations of the iX motion, which become zero when users prefer reduced
 * motion.
 */
export type IxDuration = 'default' | 'medium' | 'slow'

export interface Transitions {
    /**
     * returns the CSS transition of the specified properties, with the
     * specified iX duration, defaulting to the iX default duration.
     */
    create: (props: string | string[], duration?: IxDuration) => string
}

/**
 * A Ghostwire theme, as passed to the styles of components. The colors and
 * fonts are resolved from the iX design tokens, as some of them need further
 * processing, while the spacings, border radii, and transition durations refer
 * to the iX design tokens, so that they also follow the iX density and reduced
 * motion.
 */
export interface GhostwireTheme {
    palette: Palette
    typography: Typography
    /**
     * returns the iX spacings of the specified sizes in multiples of 8px (in
     * the default iX density), such as 2 for 16px; strings get passed through.
     * Multiple spacings follow the order of CSS shorthands, so they
     * alternately use the vertical and horizontal iX spacings. Without any
     * spacings, returns a single spacing.
     *
     * @throws Error if there is no iX spacing of a specified size.
     */
    spacing: (...spacings: Array<number | string>) => string
    transitions: Transitions
    shape: { borderRadius: string }
}

// The components get their styles from Emotion, which needs to know the type of
// the theme passed to the styles.
declare module '@emotion/react' {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface Theme extends GhostwireTheme {}
}

// The steps of the iX spacing tokens, by their size in pixels in the default
// iX density; the horizontal and vertical spacings are the same.
const ixSpacingSteps: Record<number, number> = {
    2: 10, 4: 20, 6: 30, 8: 40, 12: 50, 16: 60, 20: 70, 24: 80, 32: 90,
    40: 100, 48: 110, 64: 120, 80: 130, 96: 140,
}

const ixSpacing = (spacing: number, axis: 'x' | 'y') => {
    if (spacing === 0) {
        return '0'
    }
    const step = ixSpacingSteps[Math.abs(spacing) * 8]
    if (step === undefined) {
        throw new Error(`no iX spacing of ${spacing * 8}px`)
    }
    const token = `var(--si-sys-sizing-spacing-${axis}-${step})`
    return spacing < 0 ? `calc(-1 * ${token})` : token
}

const spacing = (...spacings: Array<number | string>) =>
    (spacings.length ? spacings : [1])
        .map((spacing, idx, all) => typeof spacing === 'string'
            ? spacing
            : ixSpacing(spacing, all.length > 1 && idx % 2 === 0 ? 'y' : 'x'))
        .join(' ')

const transitions: Transitions = {
    create: (props, duration = 'default') =>
        (Array.isArray(props) ? props : [props])
            .map(prop => `${prop} var(--theme-${duration}-time) ease-in-out`)
            .join(', '),
}

/**
 * Returns the Ghostwire theme in the specified palette mode, deriving its
 * colors and type scale from the specified iX design tokens.
 */
export const createTheme = ({ colors, refColors, fonts }: IxTokens, mode: PaletteMode): GhostwireTheme => {
    const color = (name: keyof typeof colors) => colors[name]
    const font = (name: IxTypographyToken): TypographyVariant => ({ ...fonts[name] })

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

    const textPrimary = color('color-text-primary')
    const textInverse = color('color-text-inverse')
    const getContrastText = (background: string) =>
        contrastRatio(background, textPrimary) >= contrastRatio(background, textInverse)
            ? textPrimary
            : textInverse

    return {
        palette: {
            mode,
            primary: { main: accent },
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
                primary: textPrimary,
                secondary: color('color-text-secondary'),
                disabled: color('color-text-disabled'),
            },
            divider: color('color-border-4'),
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
                podicon: color('color-text-on-information'),
                bindmount: color('color-data-categorical-13'),
                privileged: { main: danger, contrastText: color('color-text-on-danger') },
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
                contrastingavatar: color('color-background-inverse'),
            },
            routing: {
                selected: color('color-border-accent'),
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
                glow: color('color-text-accent'),
            },
            sched: {
                nice: color('color-text-success'),
                notnice: color('color-text-warning'),
                prio: color('color-text-danger'),
                relaxed: color('color-text-success'),
                stressed: color('color-text-danger'),
            },
            print: own.print,
        },
        typography: {
            fontFamily: fonts['typography-body-paragraph'].fontFamily,
            fontFamilyMono: fonts['typography-code'].fontFamily,
            // the same as the bold font weight of the iX themes.
            fontWeightBold: 700,
            h4: font('typography-h2'),
            h5: font('typography-h3'),
            h6: font('typography-h4'),
            subtitle1: font('typography-body-lg'),
            subtitle2: font('typography-body-paragraph-sbold'),
            body1: font('typography-body-paragraph'),
            caption: font('typography-body-sm'),
        },
        spacing,
        transitions,
        shape: {
            borderRadius: 'var(--si-sys-sizing-border-radius-sm)',
        },
    }
}
