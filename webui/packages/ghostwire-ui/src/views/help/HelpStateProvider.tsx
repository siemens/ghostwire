// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { type ReactNode, useMemo, useState } from 'react'

import type { HelpSection } from '../../components/helpviewer'
import { HelpStateContext } from './helpstate'

/**
 * Provides the state shared between the help view and the help pane: the
 * sections of the help chapter shown and the help search query.
 */
export const HelpStateProvider = ({ children }: { children: ReactNode }) => {
    const [sections, setSections] = useState<HelpSection[]>([])
    const [search, setSearch] = useState('')
    const value = useMemo(() => ({ sections, setSections, search, setSearch }), [sections, search])
    return <HelpStateContext value={value}>{children}</HelpStateContext>
}
