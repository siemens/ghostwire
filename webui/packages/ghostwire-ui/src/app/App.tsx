// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
    BrowserRouter as Router, type Location, matchPath, Navigate, Outlet, Route, Routes,
    useHref, useLocation, useNavigate,
} from 'react-router-dom'

import { ErrorBoundary } from 'react-error-boundary'
import { useHotkeys } from 'react-hotkeys-hook'

import { basename } from '../utils/basename'

import { SnackbarProvider } from 'notistack'

import { Provider as StateProvider, useAtom } from 'jotai'

import {
    Box,
    CssBaseline,
    styled,
    ThemeProvider,
    StyledEngineProvider,
    Typography,
    useMediaQuery,
} from '@mui/material'

import {
    IxApplication, IxApplicationHeader, IxBadge, IxIconButton, IxMenu, IxMenuAbout, IxMenuItem,
    IxMenuSettings, IxPane, IxPaneLayout, IxTabItem, IxTabs, IxTooltip,
} from '@siemens/ix-react'
import { iconQuestion } from '@siemens/ix-icons/icons'

import { Discovery, useDiscovery } from '../components/discovery'
import Refresher from '../components/refresher'
import ThemeSwitcher from '../components/themeswitcher'

import { ScreenshotIconUrl } from '../icons/Screenshot'
import { WiringIconUrl } from '../icons/views/Wiring'
import { DetailsIconUrl } from '../icons/views/Details'
import { OpenHouseIconUrl } from '../icons/views/OpenHouse'
import { NetnsIconUrl } from '../icons/containees/Netns'
import { ContainerIconUrl } from '../icons/containees/Container'

import { About as AboutView } from '../views/about'
import { Help as HelpView } from '../views/help'
import {
    Settings as SettingsView, type SettingsSection, settingsSections,
    showEmptyNetnsAtom, themeAtom, THEME_DARK, THEME_USERPREF,
    filterPatternAtom, filterCaseSensitiveAtom, filterRegexpAtom,
    menuExpandedAtom, navigatorExpandedAtom,
} from '../views/settings'
import { Everything as EverythingView } from '../views/everything'
import { NetnsWiring } from '../views/netnswiring'
import { NetnsDetails as NetnsDetailsView } from '../views/netnsdetails'
import { ContaineeNavigator, containeeNavigatorSections, countNavigatorContainees } from '../components/containeenavigator'
import { useScrollToHash } from '../hooks/scrolltohash'
import { ixBreakpoint, useIxBreakpoint } from '../hooks/ixbreakpoint'
import { scrollIdIntoView } from '../utils'
import { emptyNonContainerNetns, type NetworkNamespace } from '../models/gw'
import { BrandIcon } from '../components/brandicon'

import { BrandingProvider, useBranding, useBrandName } from '../components/branding'
import { ScreenShooter, useScreenShooterModal } from '../components/screenshooter'
import OpenHouse from '../views/openhouse/OpenHouse'
import { FilterInput, type FilterPattern } from '../components/filterinput'
import { createGhostwireTheme } from './themes'
import { IX_DEFAULT_THEME } from '../styles/themes'
import { resolveBranding, type GhostwireAppConfig } from './config'
import { AppErrorFallback, ErrorNotice } from '../components/errorfallback'
import { UnhandledErrors } from '../components/unhandlederrors'

// The iX foundation and themes, without iX's global typography and link
// styles that would otherwise interfere with the MUI components.
import '@siemens/ix/css/foundation.css'
import '@siemens/ix/css/theme/community-light.css'
import '@siemens/ix/css/theme/community-dark.css'


const refresherIntervals = [
    { interval: null },
    { interval: 1000 },
    { interval: 5 * 1000 },
    { interval: 30 * 1000 },
    { interval: 60 * 1000 },
    { interval: 5 * 60 * 1000 },
]

// The views showing the containee navigator, and among them the overviews
// where the containee filter applies.
const navigatorViews = ['/w', '/w/:slug', '/n', '/n/:slug']
const overviews = ['/w', '/n']

const matchesAny = (patterns: string[], pathname: string) =>
    patterns.some(pattern => matchPath(pattern, pathname) !== null)

// The overlays of the application menu with their routes, optionally followed
// by the tab to show, such as /settings/datalink; the plain routes show the
// first tabs.
type Overlay = 'settings' | 'about'

const overlayOf = (pathname: string): Overlay | null =>
    matchPath('/settings/*', pathname) ? 'settings'
        : matchPath('/about/*', pathname) ? 'about' : null

// Returns the tab part of the route of the specified overlay, if any.
const overlayTabOf = (overlay: Overlay, pathname: string) =>
    matchPath(`/${overlay}/*`, pathname)?.params['*'] || undefined

// Returns the current route according to the browser location. Event handlers
// need to use this route instead of the rendered location, as the rendered
// location might be stale: React Router renders navigations as transitions and
// thus keeps showing the previous location while rendering a busy view, and
// iX components might emit events to handlers of the previous render.
const currentRoute = () => window.location.pathname.slice(basename.length) || '/'

const defaultLocation: Location = {
    pathname: '/w', search: '', hash: '', state: null, key: 'default',
}

/**
 * Returns the location of the primary view to show: either the current
 * location, or while showing an overlay, the location of the primary view
 * before the overlay got opened, defaulting to the wiring view.
 */
const usePrimaryLocation = () => {
    const location = useLocation()
    const overlay = overlayOf(location.pathname)
    const [primary, setPrimary] = useState(() => overlay ? defaultLocation : location)
    if (!overlay && primary !== location) {
        setPrimary(location)
    }
    return { location: overlay ? primary : location, overlay }
}

// Focuses the specified element as soon as it becomes visible, such as after
// an iX pane finished expanding; gives up after about a second.
const focusWhenVisible = (element: HTMLElement | null | undefined) => {
    let frames = 60
    const attempt = () => {
        if (!element) {
            return
        }
        if (element.checkVisibility()) {
            element.focus()
            return
        }
        if (--frames > 0) {
            requestAnimationFrame(attempt)
        }
    }
    attempt()
}

interface MenuLinkProps {
    to: string
    icon: string
    label: string
    tooltip?: string
    active: boolean
}

// An application menu item navigating to the specified route, which also can
// be opened in a new tab, et cetera.
const MenuLink = ({ to, icon, label, tooltip, active }: MenuLinkProps) => {
    const href = useHref(to)
    const navigate = useNavigate()
    return <IxMenuItem
        icon={icon}
        href={href}
        active={active}
        tooltipText={tooltip}
        onClick={(event: React.MouseEvent) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                return
            }
            event.preventDefault()
            navigate(to)
        }}
    >{label}</IxMenuItem>
}

/**
 * The application menu with the views, the theme switcher, as well as the
 * settings and about overlays. The overlays and their tabs are bound to their
 * routes, so the browser history and links can open and close them, and switch
 * their tabs.
 *
 * On large screens, the expanded state of the menu is remembered.
 */
const GwMenu = ({ primary, overlay }: { primary: Location, overlay: Overlay | null }) => {
    const navigate = useNavigate()
    const { pathname } = useLocation()
    const brandName = useBrandName()
    const { links } = useBranding()
    const [menuExpanded, setMenuExpanded] = useAtom(menuExpandedAtom)

    // The tabs of the overlays, where the first tab is shown by an overlay's
    // plain route.
    const overlayTabs: Record<Overlay, string[]> = {
        settings: settingsSections.map(section => section.key),
        about: links.length > 0 ? ['about', 'legal'] : ['about'],
    }
    const overlayRoute = (which: Overlay, tab: string) =>
        tab === overlayTabs[which][0] ? `/${which}` : `/${which}/${tab}`
    const requestedTab = overlay ? overlayTabOf(overlay, pathname) : undefined
    const validTab = !overlay || !requestedTab || overlayTabs[overlay].includes(requestedTab)

    // The tabs last shown by the overlays: the closing overlays keep showing
    // their tabs while fading out, and the menu reopens the overlays with
    // their last shown tabs.
    const [shownTabs, setShownTabs] = useState<Record<Overlay, string>>(() => ({
        settings: overlayTabs.settings[0],
        about: overlayTabs.about[0],
    }))
    const routedTab = overlay && validTab ? requestedTab ?? overlayTabs[overlay][0] : undefined
    if (overlay && routedTab && shownTabs[overlay] !== routedTab) {
        setShownTabs({ ...shownTabs, [overlay]: routedTab })
    }
    const tabOf = (which: Overlay) => overlay === which && routedTab ? routedTab : shownTabs[which]

    // Fall back to the first tab for unknown tabs, such as from outdated
    // links.
    useEffect(() => {
        if (overlay && !validTab) {
            navigate(`/${overlay}`, { replace: true })
        }
    }, [overlay, validTab, navigate])

    // ix-tabs also emits its tab change events when we change the active tab,
    // so navigate only for tab changes by the user, where the tab differs from
    // the current route.
    const selectTab = (which: Overlay, tab: string | undefined) => {
        const route = currentRoute()
        if (!tab || overlayOf(route) !== which
            || tab === (overlayTabOf(which, route) ?? overlayTabs[which][0])) {
            return
        }
        navigate(overlayRoute(which, tab))
    }

    const menuRef = useRef<HTMLIxMenuElement>(null)
    // ix-menu emits its open events also when we toggle its overlays, so we
    // need to ignore our own toggles.
    const applying = useRef(0)
    // The overlay ix-menu currently shows, if any.
    const shown = useRef<Overlay | null>(null)

    // ix-menu closes its overlays all by itself, without us asking: when an
    // overlay's close button emits a close event, and when the user clicks one
    // of our menu items (but not the built-in settings and about items, as
    // their clicks get retargeted to ix-menu itself). Notice these
    // self-closings, so that the reconciliation below knows that the overlay is
    // gone and reopens it in case the location returns to the overlay's route,
    // such as when quickly navigating back. The ix-menu element stays the same
    // throughout, so it suffices to register the listeners only once.
    useEffect(() => {
        const menu = menuRef.current
        if (!menu) {
            return
        }
        const closed = () => { shown.current = null }
        const clicked = (event: Event) => {
            if ((event.target as Element).tagName === 'IX-MENU-ITEM') {
                closed()
            }
        }
        menu.addEventListener('close', closed)
        menu.addEventListener('click', clicked)
        return () => {
            menu.removeEventListener('close', closed)
            menu.removeEventListener('click', clicked)
        }
    }, [])

    // Reconcile after every render instead of only upon overlay changes, as
    // React might skip rendering intermediate locations, such as when quickly
    // navigating back after ix-menu closed an overlay by itself.
    useEffect(() => {
        const menu = menuRef.current
        if (!menu || shown.current === overlay) {
            return
        }
        shown.current = overlay
        const apply = async () => {
            await customElements.whenDefined('ix-menu')
            applying.current++
            try {
                if (overlay === 'settings') {
                    await menu.toggleSettings(true)
                } else if (overlay === 'about') {
                    await menu.toggleAbout(true)
                } else if (menu.showSettings || menu.showAbout) {
                    await menu.toggleSettings(false)
                }
            } finally {
                applying.current--
            }
        }
        apply()
    })

    const toggleOverlay = (event: CustomEvent, which: Overlay) => {
        if (applying.current > 0) {
            return
        }
        event.preventDefault()
        navigate(overlayOf(currentRoute()) === which ? primary : overlayRoute(which, shownTabs[which]))
    }

    const at = (...patterns: string[]) => matchesAny(patterns, primary.pathname)

    return <IxMenu
        ref={menuRef}
        startExpanded={menuExpanded}
        onExpandChange={(event) => {
            if (ixBreakpoint() === 'lg') {
                setMenuExpanded(event.detail)
            }
        }}
        onOpenSettings={(event) => toggleOverlay(event, 'settings')}
        onOpenAbout={(event) => toggleOverlay(event, 'about')}
    >
        <MenuLink to="/w" icon={WiringIconUrl} label="Wiring" active={at('/w', '/w/:slug')} />
        <MenuLink to="/lochla" icon={OpenHouseIconUrl} label="Host Ports"
            tooltip="Open & Forwarding Host Ports" active={at('/lochla')} />
        <MenuLink to="/n" icon={DetailsIconUrl} label="Details"
            tooltip="Network Namespace Details" active={at('/n', '/n/:slug')} />
        <MenuLink to="/help/gw" icon={iconQuestion} label="Help" active={at('/help/*')} />

        <ThemeSwitcher />

        <IxMenuSettings
            slot="ix-menu-settings"
            suppressLegacyTabs
            onClose={() => navigate(primary)}
        >
            <IxTabs
                activeTabKey={tabOf('settings')}
                onTabChange={(event) => selectTab('settings', event.detail)}
            >
                {settingsSections.map(({ key, tab }) =>
                    <IxTabItem key={key} tabKey={key} label={tab} />)}
            </IxTabs>
            <SettingsView section={tabOf('settings') as SettingsSection} />
        </IxMenuSettings>

        <IxMenuAbout
            slot="ix-menu-about"
            label={`About ${brandName}`}
            suppressLegacyTabs
            onClose={() => navigate(primary)}
        >
            <IxTabs
                activeTabKey={tabOf('about')}
                onTabChange={(event) => selectTab('about', event.detail)}
            >
                <IxTabItem tabKey="about" label="About" />
                {links.length > 0 && <IxTabItem tabKey="legal" label="Legal Information" />}
            </IxTabs>
            <AboutView section={tabOf('about') === 'legal' ? 'legal' : 'about'} />
        </IxMenuAbout>
    </IxMenu>
}

const PaneCount = styled('span')(({ theme }) => ({
    ...theme.typography.caption,
    color: theme.palette.text.secondary,
    marginLeft: 'auto',
    whiteSpace: 'nowrap',
}))

// Fills the content area of the pane: the containee filter keeps its natural
// height, while only the containee list below it scrolls, so that containees
// never end up hidden behind the filter.
const PaneContent = styled('div')(() => ({
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
}))

const PaneFilter = styled(Box)(({ theme }) => ({
    flex: 'none',
    padding: theme.spacing(0, 1, 1, 2),
}))

const PaneList = styled('div')(() => ({
    flex: 1,
    minHeight: 0,
    overflow: 'auto',
}))

/**
 * The pane with the containee navigator and, in the overviews, the containee
 * filter. On medium and large screens, the expanded state of the pane is
 * remembered, while on small screens the pane always starts collapsed and
 * collapses after navigating to a containee.
 */
const ContaineePane = ({ canFilter }: { canFilter: boolean }) => {
    const discovery = useDiscovery()
    const small = useIxBreakpoint() === 'sm'
    const [expanded, setExpanded] = useAtom(navigatorExpandedAtom)
    const [smallExpanded, setSmallExpanded] = useState(false)
    const paneExpanded = small ? smallExpanded : expanded
    const setPaneExpanded = useCallback(
        (newExpanded: boolean) => small ? setSmallExpanded(newExpanded) : setExpanded(newExpanded),
        [small, setExpanded])

    const [showEmptyNetns] = useAtom(showEmptyNetnsAtom)
    const [filterPattern, setFilterPattern] = useAtom(filterPatternAtom)
    const [filterCase, setFilterCase] = useAtom(filterCaseSensitiveAtom)
    const [filterRegexp, setFilterRegexp] = useAtom(filterRegexpAtom)
    const filter = useMemo<FilterPattern>(() => ({
        pattern: filterPattern,
        isCaseSensitive: filterCase,
        isRegexp: filterRegexp,
    }), [filterPattern, filterCase, filterRegexp])

    const onFilterChangeHandler = useCallback((fp: FilterPattern) => {
        setFilterPattern(fp.pattern)
        setFilterCase(fp.isCaseSensitive)
        setFilterRegexp(fp.isRegexp)
    }, [setFilterPattern, setFilterCase, setFilterRegexp])

    const total = useMemo(
        () => countNavigatorContainees(containeeNavigatorSections(discovery.networkNamespaces, !showEmptyNetns)),
        [discovery.networkNamespaces, showEmptyNetns])
    const shown = useMemo(
        () => canFilter && filter.pattern
            ? countNavigatorContainees(containeeNavigatorSections(discovery.networkNamespaces, !showEmptyNetns, filter))
            : total,
        [canFilter, filter, discovery.networkNamespaces, showEmptyNetns, total])

    const filterRef = useRef<HTMLDivElement | null>(null)
    const listRef = useRef<HTMLDivElement | null>(null)

    useHotkeys(['/', 'ctrl+f'], (event) => {
        event.preventDefault()
        event.stopPropagation()
        setPaneExpanded(true)
        focusWhenVisible(filterRef.current)
    }, { useKey: true, enabled: canFilter }, [canFilter, setPaneExpanded])

    return <IxPane
        slot="left"
        heading="Containees"
        icon={ContainerIconUrl}
        size="360px"
        noPadding
        expanded={paneExpanded}
        onExpandedChanged={(event) => setPaneExpanded(event.detail.expanded)}
    >
        <PaneCount slot="header" aria-label="number of containees">
            {canFilter && filter.pattern ? `${shown} of ${total}` : total}
        </PaneCount>
        <PaneContent>
            {canFilter &&
                <PaneFilter>
                    <FilterInput
                        focusRef={filterRef}
                        filterPattern={filter}
                        onChange={onFilterChangeHandler}
                        onEnter={() => (listRef.current?.querySelector('a') as HTMLElement | null)?.focus()}
                    />
                </PaneFilter>}
            <PaneList ref={listRef}>
                <ErrorBoundary
                    resetKeys={[discovery.networkNamespaces]}
                    fallbackRender={({ error }) =>
                        <ErrorNotice sx={{ m: 1 }} title="containee list unavailable" error={error} />}
                >
                    <ContaineeNavigator
                        allnetns={discovery.networkNamespaces}
                        filterEmpty={!showEmptyNetns}
                        filter={canFilter ? filter : undefined}
                        onNavigate={() => small && setSmallExpanded(false)}
                    />
                    {canFilter && filter.pattern && shown === 0 &&
                        <Typography variant="body2" color="textSecondary" sx={{ px: 2, py: 1 }}>
                            no containees match the filter
                        </Typography>}
                </ErrorBoundary>
            </PaneList>
        </PaneContent>
    </IxPane>
}

const ContentArea = styled('div')(() => ({
    height: '100%',
    overflow: 'auto',
    display: 'flex',
    flexDirection: 'column',
}))

// Spaces the application header items so that the focus ring of an item
// doesn't overlap its neighbors, as the iX header lines up its items without
// any gaps. The tooltips are zero-size and thus must not be spaced.
const HeaderItems = styled('div')(() => ({
    display: 'flex',
    alignItems: 'center',
    '& > :not(ix-tooltip) ~ :not(ix-tooltip)': {
        marginLeft: 'var(--si-sys-sizing-spacing-x-20, 4px)',
    },
}))

/**
 * Lays out the primary views next to the containee navigator pane, which is
 * shown only in the wiring and details views.
 */
const ContentLayout = () => {
    const { pathname } = useLocation()
    const discovery = useDiscovery()
    const showNavigator = matchesAny(navigatorViews, pathname)
    return <IxPaneLayout style={{ height: '100%' }}>
        {showNavigator && <ContaineePane canFilter={matchesAny(overviews, pathname)} />}
        <ContentArea slot="content">
            {/* a crashing view must not take down the app shell; retry
                automatically after navigating or new discovery data. */}
            <ErrorBoundary
                resetKeys={[pathname, discovery]}
                fallbackRender={({ error, resetErrorBoundary }) =>
                    <ErrorNotice
                        sx={{ m: 1 }}
                        title="This view couldn't be shown"
                        error={error}
                        onRetry={resetErrorBoundary}
                    />}
            >
                <Outlet />
            </ErrorBoundary>
        </ContentArea>
    </IxPaneLayout>
}

/**
 * The `GhostwireApp` component renders the general app layout without thinking
 * about providers for routing, themes, discovery, et cetera. So this component
 * deals with:
 * - application header with title, number of namespaces badge, quick actions.
 * - application menu for navigating the different views, with the settings
 *   and about overlays.
 * - containee navigator pane and scrollable content area.
 */
const GhostwireApp = () => {

    const brandName = useBrandName()
    const [showEmptyNetns] = useAtom(showEmptyNetnsAtom)

    // Determine the number of discovered network namespaces, as well as the
    // number of shown network namespaces: depending on filter settings and
    // system state, these numbers will differ when "lo"-only network namespaces
    // get filtered out (that is, hidden).
    const discovery = useDiscovery()
    const allnetns = Object.values(discovery.networkNamespaces)
    const IpStackCount = allnetns.length
    const visibleIpStackCount = allnetns
        .filter(netns => !emptyNonContainerNetns(netns as NetworkNamespace) || showEmptyNetns)
        .length
    const badgeContent = visibleIpStackCount.toString()
        + (visibleIpStackCount !== IpStackCount ? '+' : '')

    const { location: primary, overlay } = usePrimaryLocation()

    // When to show the integrated snapshot functionality?
    const enableSnapshot = matchesAny([...navigatorViews, '/lochla'], primary.pathname)

    // What to capture, if any.
    const snapshotRef = useRef<HTMLDivElement | null>(null)

    const setModal = useScreenShooterModal()

    useScrollToHash(scrollIdIntoView)

    return (
        <IxApplication>
            <IxApplicationHeader name={brandName}>
                <BrandIcon slot="logo" fontSize="large" />
                <HeaderItems>
                    {IpStackCount > 0 && <>
                        <IxBadge
                            id="netns-count"
                            type="label"
                            variant="neutral"
                            icon={NetnsIconUrl}
                            label={badgeContent}
                            aria-label={`${badgeContent} network namespaces`}
                        />
                        <IxTooltip for="#netns-count">
                            {visibleIpStackCount !== IpStackCount
                                ? `${visibleIpStackCount} of ${IpStackCount} network namespaces shown`
                                : `${IpStackCount} network namespaces`}
                        </IxTooltip>
                    </>}
                    {enableSnapshot && IpStackCount > 0 && <>
                        <IxIconButton
                            id="screenshot"
                            variant="subtle-tertiary"
                            icon={ScreenshotIconUrl}
                            aria-label="download PNG screenshot"
                            onClick={() => setModal && setModal(snapshotRef.current)}
                        />
                        <IxTooltip for="#screenshot">download PNG screenshot</IxTooltip>
                    </>}
                    <Refresher intervals={refresherIntervals} />
                </HeaderItems>
            </IxApplicationHeader>

            <GwMenu primary={primary} overlay={overlay} />

            <Routes location={primary}>
                <Route element={<ContentLayout />}>
                    <Route path="/w/:slug" element={<NetnsDetailsView ref={snapshotRef} />} />
                    <Route path="/w" element={<NetnsWiring ref={snapshotRef} />} />
                    <Route path="/n/:slug" element={<NetnsDetailsView ref={snapshotRef} />} />
                    <Route path="/n" element={<EverythingView ref={snapshotRef} />} />
                    <Route path="/lochla" element={<OpenHouse ref={snapshotRef} />} />
                    <Route path="/help/*" element={<HelpView />} />
                    <Route path="*" element={<Navigate replace to="/w" />} />
                </Route>
            </Routes>
        </IxApplication>
    )
}

// We need to wrap the application as otherwise we won't get a confirmer ...
// ouch. And since we're already at wrapping things, let's just wrap up all the
// other wrapping here, such as light/dark theme switching... *snicker*.
const ThemedApp = ({ themes, ixTheme = IX_DEFAULT_THEME }: Pick<GhostwireAppConfig, 'themes' | 'ixTheme'>) => {

    const brand = useBrandName()
    const snapshotbasename = brand.toLowerCase().replace(/\W/g, '')

    useEffect(() => { document.title = brand }, [brand])

    const { favicon } = useBranding()
    useEffect(() => {
        if (!favicon) {
            return
        }
        let link = document.querySelector<HTMLLinkElement>('link[rel~="icon"]')
        if (!link) {
            link = document.createElement('link')
            link.rel = 'icon'
            document.head.appendChild(link)
        }
        link.removeAttribute('type')
        link.href = favicon
    }, [favicon])

    const prefersDarkMode = useMediaQuery('(prefers-color-scheme: dark)')
    const [theme] = useAtom(themeAtom)
    const themeMode = theme === THEME_USERPREF
        ? (prefersDarkMode ? 'dark' : 'light')
        : (theme === THEME_DARK ? 'dark' : 'light')

    // Switch the iX theme and color schema of the document, which the iX
    // components and the iX foundation use, in sync with the MUI theme.
    useLayoutEffect(() => {
        const root = document.documentElement
        const { ixTheme: prevTheme, ixColorSchema: prevColorSchema } = root.dataset
        root.dataset.ixTheme = ixTheme
        root.dataset.ixColorSchema = themeMode
        return () => {
            for (const [key, value] of [['ixTheme', prevTheme], ['ixColorSchema', prevColorSchema]] as const) {
                if (value === undefined) {
                    delete root.dataset[key]
                } else {
                    root.dataset[key] = value
                }
            }
        }
    }, [ixTheme, themeMode])

    const appTheme = useMemo(
        () => createGhostwireTheme(themeMode, themes?.[themeMode], ixTheme),
        [themeMode, themes, ixTheme])

    return (
        <StyledEngineProvider injectFirst>
            <ThemeProvider theme={appTheme}>
                <CssBaseline />
                <SnackbarProvider maxSnack={3}>
                    <UnhandledErrors />
                    <ErrorBoundary FallbackComponent={AppErrorFallback}>
                        <Discovery />
                        <ScreenShooter basename={snapshotbasename}>
                            <GhostwireApp />
                        </ScreenShooter>
                    </ErrorBoundary>
                </SnackbarProvider>
            </ThemeProvider>
        </StyledEngineProvider>
    )
}

export interface AppProps {
    /** optional app configuration; defaults to Ghostwire's themes and branding. */
    config?: GhostwireAppConfig
}

// Finally, the exported App component wraps the themed app component into a
// Jotai state provider, to keep state provision and app theme switching
// separated. And we also place the router high up here, as well as the
// branding.
const App = ({ config = {} }: AppProps) => {
    const branding = useMemo(() => resolveBranding(config), [config])
    return (
        <BrandingProvider value={branding}>
            <StateProvider>
                <Router basename={basename}>
                    <ThemedApp themes={config.themes} ixTheme={config.ixTheme} />
                </Router>
            </StateProvider>
        </BrandingProvider>
    )
}

export default App
