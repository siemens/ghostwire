// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useCallback, useState } from 'react'
import { type PrimitiveAtom, useAtom } from 'jotai'

import { useIxBreakpoint } from '../ixbreakpoint'

/**
 * Returns the expanded state of a collapsible iX pane together with its setter
 * and whether the screen is small. On medium and large screens, the specified
 * atom keeps the expanded state, such as a remembered setting, while on small
 * screens, where panes expand to full size, the pane always starts collapsed,
 * so that it doesn't hide the view.
 *
 * @param expandedAtom atom keeping the expanded state on medium and large
 * screens.
 */
export const usePaneExpanded = (expandedAtom: PrimitiveAtom<boolean>) => {
    const small = useIxBreakpoint() === 'sm'
    const [expanded, setExpanded] = useAtom(expandedAtom)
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
