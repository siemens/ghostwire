// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { SVGProps } from 'react'
import clsx from 'clsx'

import type { Theme } from '@emotion/react'
import styled from '@emotion/styled'

/**
 * sizes of icons, with "inherit" taking on the surrounding font size; small,
 * medium, and large are the iX icon sizes md, lg, and xl (20px, 24px, and
 * 32px in the default iX density).
 */
export type SvgIconSize = 'inherit' | 'small' | 'medium' | 'large'

/**
 * colors of icons: "inherit" uses the current color, "disabled" the theme's
 * disabled text color, and the others the main color of the correspondingly
 * named theme palette color.
 */
export type SvgIconColor = 'inherit' | 'disabled'
    | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning'

export interface SvgIconProps extends Omit<SVGProps<SVGSVGElement>, 'color' | 'fontSize'> {
    /** icon size, defaults to "medium". */
    fontSize?: SvgIconSize
    /** icon color, defaults to "inherit". */
    color?: SvgIconColor
    /** view box of the icon's SVG elements, defaults to "0 0 24 24". */
    viewBox?: string
}

// icon sizes as iX design tokens.
const sizes = {
    inherit: 'inherit',
    small: 'var(--si-sys-sizing-icon-md)',
    medium: 'var(--si-sys-sizing-icon-lg)',
    large: 'var(--si-sys-sizing-icon-xl)',
}

const iconColor = (theme: Theme, color: SvgIconColor) => {
    switch (color) {
        case 'inherit': return undefined
        case 'disabled': return theme.palette.text.disabled
        default: return theme.palette[color].main
    }
}

// The size and color variants are part of the base styles, so that styles of
// the surroundings targeting the "svgicon" class can override them.
const Svg = styled('svg', {
    shouldForwardProp: (prop) => prop !== 'iconSize' && prop !== 'iconColor',
})<{ iconSize: SvgIconSize, iconColor: SvgIconColor }>(({ theme, iconSize, iconColor: color }) => ({
    userSelect: 'none',
    width: '1em',
    height: '1em',
    display: 'inline-block',
    flexShrink: 0,
    transition: theme.transitions.create('fill'),
    fill: 'currentColor',
    fontSize: sizes[iconSize],
    color: iconColor(theme, color),
}))

/**
 * Renders the SVG elements passed as children as an icon with the CSS class
 * "svgicon", sized relative to the font size and filled using the current
 * color. Icons are hidden from assistive technologies, as they accompany text
 * or have accessible labels on their interactive parent elements.
 */
export const SvgIcon = ({
    fontSize = 'medium',
    color = 'inherit',
    viewBox = '0 0 24 24',
    className,
    ...props
}: SvgIconProps) => (
    <Svg
        className={clsx('svgicon', className)}
        iconSize={fontSize}
        iconColor={color}
        focusable="false"
        aria-hidden
        viewBox={viewBox}
        {...props}
    />
)
