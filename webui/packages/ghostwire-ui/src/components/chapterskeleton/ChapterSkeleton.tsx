// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import type { CSSProperties } from 'react'

import styled from '@emotion/styled'

import { alpha } from '../../utils/colors'
import { typography } from '../../utils/typography'

// Each bone is a rounded bar as high as 60% of a line of a heading or text,
// with a highlight wave running across it.
const Bones = styled('div')(({ theme }) => ({
    width: '100%',
    '& > .bone': {
        position: 'relative',
        overflow: 'hidden',
        transform: 'scale(1, 0.6)',
        transformOrigin: '0 55%',
        borderRadius: '4px / 6.7px',
        backgroundColor: alpha(theme.palette.text.primary,
            theme.palette.mode === 'light' ? 0.11 : 0.13),
        // makes the bone as high as a line.
        '&::before': {
            content: '"\\00a0"',
        },
        '&::after': {
            content: '""',
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(90deg, transparent, ${theme.palette.action.hover}, transparent)`,
            transform: 'translateX(-100%)',
            animation: 'chapter-skeleton-wave 2s linear 0.5s infinite',
        },
        '@media (prefers-reduced-motion: reduce)': {
            '&::after': { animation: 'none' },
        },
    },
    '& > .heading': { ...typography(theme.typography.h4), width: '55%' },
    '& > .text': typography(theme.typography.body1),
    '& > .text:nth-of-type(2)': { width: '90%' },
    '& > .text:nth-of-type(3)': { width: '100%' },
    '& > .text:nth-of-type(4)': { width: '70%' },

    '@keyframes chapter-skeleton-wave': {
        '0%': { transform: 'translateX(-100%)' },
        '50%, 100%': { transform: 'translateX(100%)' },
    },
}))


export interface ChapterSkeletonProps {
    /** additional CSS styles, such as the width of the skeleton. */
    style?: CSSProperties
}

/**
 * Renders a simple chapter-like text skeleton. It can be used as a fallback
 * display while MDX modules are getting lazily loaded, so users don't see just
 * a blank screen, but instead get some visual feedback of a pending operation.
 */
export const ChapterSkeleton = ({ style }: ChapterSkeletonProps) => {
    return <Bones style={style}>
        <div className="bone heading" />
        <div className="bone text" />
        <div className="bone text" />
        <div className="bone text" />
    </Bones>
}

export default ChapterSkeleton
