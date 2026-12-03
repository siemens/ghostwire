// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { IxBadge, IxTooltip } from '@siemens/ix-react'

import { NetnsIconUrl } from '../../icons/containees/Netns'
import useId from '../../hooks/id/id'

export interface NetnsCountBadgeProps {
    /** number of network namespaces shown. */
    shown: number
    /** total number of network namespaces discovered. */
    total: number
}

/**
 * `NetnsCountBadge` renders a Siemens iX badge telling the number of network
 * namespaces shown, such as in the application header. When some network
 * namespaces are hidden, such as the "lo"-only network namespaces of
 * stand-alone processes, the number gets a "+" appended, and the badge's
 * tooltip tells how many network namespaces are shown out of all.
 */
export const NetnsCountBadge = ({ shown, total }: NetnsCountBadgeProps) => {
    const id = useId('netns-count-')
    const label = shown.toString() + (shown !== total ? '+' : '')
    return <>
        <IxBadge
            id={id}
            type="label"
            variant="neutral"
            icon={NetnsIconUrl}
            label={label}
            aria-label={`${label} network namespaces`}
        />
        <IxTooltip for={`#${id}`}>
            {shown !== total
                ? `${shown} of ${total} network namespaces shown`
                : `${total} network namespaces`}
        </IxTooltip>
    </>
}

export default NetnsCountBadge
