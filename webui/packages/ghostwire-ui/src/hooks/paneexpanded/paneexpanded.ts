// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useCallback, useState } from 'react'
import { useIxBreakpoint } from '../ixbreakpoint'
import { type Setting, useSetting } from '../../views/settings/setting'

/**
 * Returns the expanded state of a collapsible iX pane together with its setter
 * and whether the screen is small. On medium and large screens, the specified
 * setting keeps the expanded state, such as a remembered setting, while on small
 * screens, where panes expand to full size, the pane always starts collapsed,
 * so that it doesn't hide the view.
 *
 * @param expandedSetting setting keeping the expanded state on medium and
 * large screens.
 */
export const usePaneExpanded = (expandedSetting: Setting<boolean>) => {
    const small = useIxBreakpoint() === 'sm'
    const [expanded, setExpanded] = useSetting(expandedSetting)
    const [smallExpanded, setSmallExpanded] = useState(false)
    const setPaneExpanded = useCallback(
        (newExpanded: boolean) => small ? setSmallExpanded(newExpanded) : setExpanded(newExpanded),
        [small, setExpanded])
    return {
        expanded: small ? smallExpanded : expanded,
        setExpanded: setPaneExpanded,
        small,
    }
}
