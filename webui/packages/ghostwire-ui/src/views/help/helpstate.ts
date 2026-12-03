// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { createContext, useContext } from 'react'

import type { HelpSection } from '../../components/helpviewer'

/** State shared between the help view and the help pane. */
export interface HelpState {
    /** the sections of the help chapter currently shown. */
    sections: HelpSection[]
    /** sets the sections of the help chapter currently shown. */
    setSections: (sections: HelpSection[]) => void
    /** the help search query. */
    search: string
    /** sets the help search query. */
    setSearch: (search: string) => void
}

/**
 * Context passing the sections of the help chapter shown from the help view
 * to the help pane with the table of contents, as well as the search query
 * from the help pane to the help view for highlighting the matches. As the
 * help view renders its chapters with their own settings state, this is a
 * React context instead of atoms.
 */
export const HelpStateContext = createContext<HelpState | null>(null)

/** Returns the help state shared between the help view and pane, if available. */
export const useHelpState = () => useContext(HelpStateContext)
