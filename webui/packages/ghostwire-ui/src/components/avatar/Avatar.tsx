// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { type HTMLAttributes, useState } from 'react'
import clsx from 'clsx'

import styled from '@emotion/styled'


// Sized as iX avatars of size md, with iX icons of size md inside.
const AvatarRoot = styled('div')(({ theme }) => ({
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    width: 'var(--si-sys-sizing-avatar-md)',
    height: 'var(--si-sys-sizing-avatar-md)',
    fontFamily: theme.typography.fontFamily,
    fontSize: 'var(--si-sys-sizing-icon-md)',
    lineHeight: 1,
    borderRadius: 'var(--si-sys-sizing-border-radius-full)',
    overflow: 'hidden',
    userSelect: 'none',
    '&.rounded': {
        borderRadius: theme.shape.borderRadius,
    },
    '& > img': {
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        // hides the alternative text of images failing to load.
        textAlign: 'center',
        color: 'transparent',
        textIndent: 10000,
    },
}))


export interface AvatarProps extends HTMLAttributes<HTMLDivElement> {
    /** URL of an image to show instead of the children, unless it fails to load. */
    src?: string
    /** circular shape (default) or a square with rounded corners. */
    variant?: 'circular' | 'rounded'
}

/**
 * `Avatar` renders an icon or image in a circle or a square with rounded
 * corners, such as for the type and state of a containee, or the type of a
 * project. It shows the image specified by `src`, unless it fails to load,
 * and otherwise its children.
 */
export const Avatar = ({ src, variant, className, children, ...otherProps }: AvatarProps) => {
    const [failedSrc, setFailedSrc] = useState<string>()
    return <AvatarRoot className={clsx(className, variant === 'rounded' && 'rounded')} {...otherProps}>
        {src && src !== failedSrc
            ? <img src={src} alt="" onError={() => setFailedSrc(src)} />
            : children}
    </AvatarRoot>
}

export default Avatar
