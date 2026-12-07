// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Parameters, Preview } from '@storybook/react-vite'

import '@fontsource/roboto/300.css'
import '@fontsource/roboto/400.css'
import '@fontsource/roboto/500.css'
import '@fontsource/roboto/700.css'
import '@fontsource/roboto-mono/400.css'

// Same iX foundation and themes as the app, for the iX components.
import '../src/styles/ix.css'

import { MemoryRouter } from "react-router-dom"
import { createGhostwireTheme } from '../src/app/themes'
import { IX_DEFAULT_THEME, readIxTokens } from '../src/styles/themes'
import { type PaletteMode, StyledEngineProvider, type Theme, ThemeProvider } from '@mui/material/styles'
import Box from '@mui/material/Box'
import CssBaseline from '@mui/material/CssBaseline'
import { Markdown } from '@storybook/addon-docs/blocks'
import { IdContext } from '../src/components/idcontext'
import { PrimaryRouteProvider } from '../src/components/primaryroute'
import { TooltipProvider } from '../src/components/tooltip'

// For themes:Themes exported constant, see:
// https://github.com/storybookjs/storybook/blob/514890e4cdd4e344c43f3dd03e03e9aaa626b7d9/code/core/src/theming/create.ts#L20
// and Themes interface type:
// https://github.com/storybookjs/storybook/blob/514890e4cdd4e344c43f3dd03e03e9aaa626b7d9/code/core/src/theming/create.ts#L7
import { ensure, themes, ThemeProvider as SbThemeProvider } from 'storybook/theming'

// Same themes as the app. As these themes derive from the iX design tokens,
// create them only when needed, after the iX themes' CSS has been loaded.
const muiThemes = new Map<PaletteMode, Theme>()

const ghostwireTheme = (mode: PaletteMode) => {
    let theme = muiThemes.get(mode)
    if (!theme) {
        theme = createGhostwireTheme(mode)
        muiThemes.set(mode, theme)
    }
    return theme
}

// Waits for the iX themes' CSS to have been loaded, but only for a few
// seconds at most.
const ixThemesLoaded = async () => {
    for (let frame = 0; frame < 300; frame++) {
        if (readIxTokens(IX_DEFAULT_THEME, 'light') && readIxTokens(IX_DEFAULT_THEME, 'dark')) {
            break
        }
        await new Promise(resolve => requestAnimationFrame(resolve))
    }
    return {}
}

export const parameters: Parameters = {
    options: {
        // sort components by title, but keep the stories in their file order.
        storySort: (a: { title: string }, b: { title: string }) =>
            a.title === b.title ? 0 : a.title.localeCompare(b.title, undefined, { numeric: true }),
    },
    docs: {
        theme: themes.normal, // use same theme as the surrounding parts
        // args often are huge cyclic discovery model graphs: never serialize them.
        source: { type: 'code' },
    },
}

const preview: Preview = {
    loaders: [ixThemesLoaded],
    decorators: [
        (Story, context) => {
            // support theme changes; see also:
            // https://storybook.js.org/docs/essentials/backgrounds#configuration
            // and
            // https://github.com/storybookjs/storybook/blob/514890e4cdd4e344c43f3dd03e03e9aaa626b7d9/code/core/src/backgrounds/types.ts#L21
            //
            // However, the backgrounds.value is undocumented :(
            const isDark = (context.globals.backgrounds?.value || themes.normal.base) === 'dark'
            const mode = isDark ? 'dark' : 'light'
            const theme = ghostwireTheme(mode)

            // the iX components and the iX foundation use the iX theme and
            // color schema of the document, as in the app.
            const root = document.documentElement
            root.dataset.ixTheme = IX_DEFAULT_THEME
            root.dataset.ixColorSchema = mode

            // support Story-individual MemoryRouter properties...
            const routerProps = context.parameters.routerProps || 
                { initialEntries: ["/"] }

            // docs pages already render story descriptions themselves.
            const description: string | undefined = context.viewMode === 'story'
                ? context.parameters.docs?.description?.story
                : undefined

            return (
                <StyledEngineProvider injectFirst>
                    <ThemeProvider theme={theme} >
                        <CssBaseline enableColorScheme />
                        <MemoryRouter {...routerProps}>
                            {description && (
                                <Box sx={{
                                    mb: 2, pb: 1, borderBottom: 1, borderColor: 'divider',
                                    typography: 'body2', color: 'text.secondary',
                                    '& p': { m: 0 },
                                }}>
                                    <SbThemeProvider theme={ensure(isDark ? themes.dark : themes.light)}>
                                        <Markdown>{description}</Markdown>
                                    </SbThemeProvider>
                                </Box>
                            )}
                            <div style={{background: theme.palette.background.paper}}>
                                {/* separate DOM element ids of stories sharing the same docs page */}
                                <IdContext>
                                    {/* as in the app, for the components reading the route in their event handlers */}
                                    <PrimaryRouteProvider>
                                        <TooltipProvider>
                                            <Story />
                                        </TooltipProvider>
                                    </PrimaryRouteProvider>
                                </IdContext>
                            </div>
                        </MemoryRouter>
                    </ThemeProvider>
                </StyledEngineProvider>
            )
        },
    ],
}

export default preview