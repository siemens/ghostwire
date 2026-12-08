// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React, { useState } from 'react'
import clsx from 'clsx'

import { styled } from '@mui/material'
import { IxDivider, IxIconButton, IxTypography } from '@siemens/ix-react'
import { iconChevronDown, iconChevronUp } from '@siemens/ix-icons/icons'

import { Collapse } from '../collapse'


const CardSect = styled('div')(({ theme }) => ({
    // keep the divider fully width'ed under any right-floating zoom button,
    // et cetera.
    clear: 'both',

    // keep the sections as compact as before, without the iX divider margins.
    '& > ix-divider': {
        margin: 0,
    },

    // keep the caption next to the expand/collapse button.
    '& > .caption': {
        display: 'inline',
    },

    '& + &': {
        marginTop: theme.spacing(2),
    }
}))


export interface CardSectionProps {
    /** section caption/header/title. */
    caption: string
    /** 
     * indicates whether section is collapsible and its initial state; defaults
     * to `never` if left undefined.
     */
    collapsible?: 'never' | 'collapse' | 'expand'
    /** CSS class name(s) for the div element enclosing the children. */
    className?: string
    /** optional fragment id. */
    fragment?: string
    /** children components to render as part of this section */
    children: React.ReactNode
}

/**
 * Component `CardSection` renders a section divider with a caption immediately
 * below it, as well as the children as the contents of the section.
 */
export const CardSection = ({ caption, collapsible, className, children, fragment }: CardSectionProps) => {
    collapsible = collapsible || 'never'
    const [expanded, setExpanded] = useState(collapsible === 'expand')

    const handleExpandClick = () => {
        setExpanded(!expanded)
    }

    return (
        <CardSect id={fragment}>
            <IxDivider />
            {(collapsible !== 'never') &&
                <IxIconButton
                    variant="subtle-tertiary"
                    size="16"
                    icon={expanded ? iconChevronUp : iconChevronDown}
                    aria-label={caption}
                    // React renders true as an empty attribute on custom
                    // elements, so pass the ARIA state as a string.
                    aria-expanded={expanded ? 'true' : 'false'}
                    onClick={handleExpandClick}
                />
            }
            <IxTypography className="caption" format="body-sm" textColor="secondary">{caption}</IxTypography>
            {(collapsible === 'never'
                && <div className={clsx(className, 'section')}>
                    {children}
                </div>)
                || <Collapse
                    className={clsx(className, 'section')}
                    in={expanded}
                    mountOnEnter={true}
                    timeout="auto"
                >
                    {children}
                </Collapse>
            }
        </CardSect>
    )
}
