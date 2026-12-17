// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { createGhostwirePreview } from 'ghostwire-ui/storybook'

import { exampleTheme } from '../../overlay/exampletheme'
import { loadExampleTheme } from '../../overlay/loadexampletheme'

// Loads the example iX theme as the branded app does, which keeps the fonts
// of the iX community theme.
loadExampleTheme()

export default createGhostwirePreview({ ixTheme: exampleTheme })
