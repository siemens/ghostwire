// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { ReactNode } from 'react'

import styled from '@emotion/styled'

// Keeps the gap of iX's own tab layout to the tabs, as well as a gap to the
// scrollbar.
const TabPanel = styled('div')(({ theme }) => ({
    flex: 1,
    minHeight: 0,
    overflow: 'auto',
    scrollbarGutter: 'stable',
    margin: theme.spacing(3, 0, 2),
    paddingInlineEnd: theme.spacing(2),
}))

export interface OverlayTabContentProps {
    /** label of the shown tab, naming the tab panel. */
    label: string
    className?: string
    children?: ReactNode
}

/**
 * Renders the tab panel with the content of the shown tab of the settings and
 * about overlays of the application menu, filling the rest of the overlay
 * below the tabs, and scrolling its content if necessary. The scrollbar lines
 * up with the end of the tabs, while the content keeps a gap to the
 * scrollbar. The scrollbar's gutter is always reserved, so that the content
 * doesn't shift when switching between short and long tabs.
 */
export const OverlayTabContent = ({ label, className, children }: OverlayTabContentProps) =>
    <TabPanel role="tabpanel" aria-label={label} className={className}>{children}</TabPanel>
