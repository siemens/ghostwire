// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

// Same iX foundation and default theme as the app, for the iX components.
import '../styles/ix.css'

import { MemoryRouter, type MemoryRouterProps } from 'react-router-dom'

import { ThemeProvider } from '@emotion/react'
import styled from '@emotion/styled'

import { Markdown } from '@storybook/addon-docs/blocks'
import type { Decorator, Loader, Preview } from '@storybook/react-vite'
// For themes:Themes exported constant, see:
// https://github.com/storybookjs/storybook/blob/514890e4cdd4e344c43f3dd03e03e9aaa626b7d9/code/core/src/theming/create.ts#L20
// and Themes interface type:
// https://github.com/storybookjs/storybook/blob/514890e4cdd4e344c43f3dd03e03e9aaa626b7d9/code/core/src/theming/create.ts#L7
import { themes } from 'storybook/theming'
import { ensure, ThemeProvider as SbThemeProvider } from 'storybook/theming/emotion'

import type { GhostwirePreviewOptions, GhostwireStoryParameters } from './parameters'
import { StoryStore } from './StoryStore'
import { createGhostwireTheme } from '../app/themes'
import { Baseline } from '../components/baseline'
import { IdContext } from '../components/idcontext'
import { NifInfoModalProvider } from '../components/nifinfomodal'
import { DetailsNavigationContext, PrimaryRouteProvider } from '../components/primaryroute'
import { TooltipProvider } from '../components/tooltip'
import { type GhostwireTheme, IX_DEFAULT_THEME, loadedIxTheme, type PaletteMode, readIxTokens } from '../styles/themes'

// The description of a story, shown above the story when viewing it on its
// own.
const StoryDescription = styled('div')(({ theme }) => ({
    marginBottom: theme.spacing(2),
    paddingBottom: theme.spacing(1),
    borderBottom: `1px solid ${theme.palette.divider}`,
    ...theme.typography.body1,
    color: theme.palette.text.secondary,
    '& p': { margin: 0 },
}))

/**
 * Returns the Storybook preview configuration of the Ghostwire UI library's
 * stories, and of the stories of downstream components and views, rendering
 * stories as inside an additional view of the app: in light or dark Ghostwire
 * theme following Storybook's backgrounds, with a `MemoryRouter` using the
 * `routerProps` story parameter, and with the providers of the app.
 *
 * Each story gets its own jotai store, with the deterministic settings of the
 * help, the settings of the options, and the settings and discovery of its
 * `ghostwire` story parameter, see `GhostwireStoryParameters`.
 */
export const createGhostwirePreview = ({
    ixTheme = IX_DEFAULT_THEME, settings = [],
}: GhostwirePreviewOptions = {}): Preview => {
    // Same themes as the app, falling back to the default iX theme if needed.
    // As these themes derive from the iX design tokens, create them only when
    // needed, after the iX themes' CSS has been loaded.
    const ghostwireThemes = new Map<PaletteMode, { theme: GhostwireTheme, ixTheme: string }>()
    const ghostwireTheme = (mode: PaletteMode) => {
        let theme = ghostwireThemes.get(mode)
        if (!theme) {
            const active = loadedIxTheme(ixTheme, mode)?.name ?? ixTheme
            theme = { theme: createGhostwireTheme(mode, active), ixTheme: active }
            ghostwireThemes.set(mode, theme)
        }
        return theme
    }

    // Waits for the iX theme's CSS to have been loaded, but only for a few
    // seconds at most.
    const ixThemeLoaded: Loader = async () => {
        for (let frame = 0; frame < 300; frame++) {
            if (readIxTokens(ixTheme, 'light') && readIxTokens(ixTheme, 'dark')) {
                break
            }
            await new Promise(resolve => requestAnimationFrame(resolve))
        }
        return {}
    }

    const decorator: Decorator = (Story, context) => {
        // support theme changes; see also:
        // https://storybook.js.org/docs/essentials/backgrounds#configuration
        // and
        // https://github.com/storybookjs/storybook/blob/514890e4cdd4e344c43f3dd03e03e9aaa626b7d9/code/core/src/backgrounds/types.ts#L21
        //
        // However, the backgrounds.value is undocumented :(
        const isDark = (context.globals.backgrounds?.value || themes.normal.base) === 'dark'
        const mode = isDark ? 'dark' : 'light'
        const { theme, ixTheme: activeIxTheme } = ghostwireTheme(mode)

        // the iX components and the iX foundation use the iX theme and
        // color schema of the document, as in the app.
        const root = document.documentElement
        root.dataset.ixTheme = activeIxTheme
        root.dataset.ixColorSchema = mode

        // support Story-individual MemoryRouter properties...
        const routerProps: MemoryRouterProps = context.parameters.routerProps ||
            { initialEntries: ['/'] }

        // docs pages already render story descriptions themselves.
        const description: string | undefined = context.viewMode === 'story'
            ? context.parameters.docs?.description?.story
            : undefined

        const parameters: GhostwireStoryParameters = context.parameters.ghostwire ?? {}

        return (
            <StoryStore key={context.id} previewSettings={settings} parameters={parameters}>
                <ThemeProvider theme={theme}>
                    <Baseline />
                    <MemoryRouter {...routerProps}>
                        {description && (
                            <StoryDescription>
                                <SbThemeProvider theme={ensure(isDark ? themes.dark : themes.light)}>
                                    <Markdown>{description}</Markdown>
                                </SbThemeProvider>
                            </StoryDescription>
                        )}
                        <div style={{ background: theme.palette.background.paper }}>
                            {/* separate DOM element ids of stories sharing the same docs page */}
                            <IdContext>
                                {/* as in the app, for the components reading the route in their event handlers */}
                                <PrimaryRouteProvider>
                                    <TooltipProvider>
                                        <NifInfoModalProvider>
                                            <DetailsNavigationContext.Provider
                                                value={parameters.detailsNavigation ?? true}
                                            >
                                                <Story />
                                            </DetailsNavigationContext.Provider>
                                        </NifInfoModalProvider>
                                    </TooltipProvider>
                                </PrimaryRouteProvider>
                            </IdContext>
                        </div>
                    </MemoryRouter>
                </ThemeProvider>
            </StoryStore>
        )
    }

    return {
        loaders: [ixThemeLoaded],
        decorators: [decorator],
        parameters: {
            docs: {
                theme: themes.normal, // use same theme as the surrounding parts
                // args often are huge cyclic discovery model graphs: never serialize them.
                source: { type: 'code' },
            },
        },
    }
}
