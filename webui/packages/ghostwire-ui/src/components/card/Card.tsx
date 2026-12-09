// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { HTMLAttributes } from 'react'
import clsx from 'clsx'

import { styled } from '@mui/material'


interface CardRootProps {
    variant?: 'elevated' | 'outlined'
    square?: boolean
}

// The variants are part of the base styles, instead of additional class rules,
// so that styled cards can override them.
const CardRoot = styled('div', {
    shouldForwardProp: (prop) => prop !== 'variant' && prop !== 'square',
})<CardRootProps>(({ variant, square }) => ({
    color: 'var(--si-sys-color-text-primary)',
    backgroundColor: 'var(--si-sys-color-background-1)',
    borderRadius: square ? 0 : 'var(--si-sys-sizing-border-radius-sm)',
    ...(variant === 'outlined'
        ? { border: '1px solid var(--si-sys-color-border-4)' }
        : { boxShadow: 'var(--si-sys-color-effects-shadow-10)' }),
}))


export interface CardProps extends HTMLAttributes<HTMLDivElement> {
    /**
     * elevated cards (default) slightly stand out from the background by a
     * shadow, while outlined cards have a border instead.
     */
    variant?: 'elevated' | 'outlined'
    /** square corners instead of rounded ones. */
    square?: boolean
}

/**
 * `Card` renders a surface for grouping related information, using the Siemens
 * iX colors, shadow, and rounded corners.
 */
export const Card = ({ className, ...props }: CardProps) =>
    <CardRoot className={clsx('card', className)} {...props} />

export default Card
