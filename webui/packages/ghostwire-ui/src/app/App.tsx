// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
    BrowserRouter as Router, type Location, matchPath, Navigate, Outlet, Route, Routes,
    useHref, useLocation, useNavigate,
} from 'react-router-dom'

import { ErrorBoundary } from 'react-error-boundary'

import { basename } from '../utils/basename'

import { Provider as StateProvider } from 'jotai'
import { useHydrateAtoms } from 'jotai/utils'

import { ThemeProvider } from '@emotion/react'
import styled from '@emotion/styled'

import {
    IxApplication, IxApplicationHeader, IxMenu, IxMenuAbout, IxMenuItem,
    IxMenuSettings, IxPaneLayout, IxTabItem, IxTabs,
} from '@siemens/ix-react'
import { iconQuestion } from '@siemens/ix-icons/icons'

import {
    Discovery, discoveryExtensionsAtom, resolveDiscoveryExtensions, useDiscovery,
} from '../components/discovery'
import {
    Refresher, refreshIntervalsAtom, type RefresherInterval, resolveRefreshIntervals,
} from '../components/refresher'

import { WiringIconUrl } from '../icons/views/Wiring'
import { DetailsIconUrl } from '../icons/views/Details'
import { OpenHouseIconUrl } from '../icons/views/OpenHouse'

import { About, useAboutTabs } from '../views/about'
import {
    Help, HelpChaptersProvider, HelpLanding, HelpPane, HelpStateProvider, resolveHelpChapters,
    useHelpLandingRoute,
} from '../views/help'
import {
    menuExpandedSetting, Settings, SettingsSectionsProvider, showEmptyNetnsSetting, THEME_DARK, THEME_USERPREF,
    themeSetting, useSetting, useSettingsSections, useSettingValue,
} from '../views/settings'
import { Everything } from '../views/everything'
import { NetnsWiring } from '../views/netnswiring'
import { NetnsDetails } from '../views/netnsdetails'
import { useScrollToHash } from '../hooks/scrolltohash'
import { ixBreakpoint } from '../hooks/ixbreakpoint'
import { useMenuThemeToggle } from '../hooks/menuthemetoggle'
import { useMediaQuery } from '../hooks/mediaquery'
import { scrollIdIntoView } from '../utils'
import { emptyNonContainerNetns, type DiscoveryExtension, type NetworkNamespace } from '../models/gw'
import { BrandIcon } from '../components/brandicon'

import { BrandingProvider, useBranding, useBrandName } from '../components/branding'
import { ScreenShooter, ScreenshotButton } from '../components/screenshooter'
import { NetnsCountBadge } from '../components/netnscountbadge'
import { ContaineePane } from '../components/containeepane'
import { DetailsNavigationContext, PrimaryRouteProvider } from '../components/primaryroute'
import { NifInfoModalProvider } from '../components/nifinfomodal'
import { OverlayTabContent } from '../components/overlaytabcontent'
import { OpenHouse } from '../views/openhouse'
import { createGhostwireTheme } from './themes'
import { IX_DEFAULT_THEME, loadedIxTheme } from '../styles/themes'
import { resolveBranding, type GhostwireAppConfig, type GhostwireView } from './config'
import { menuOrder, type UpstreamMenuKey } from './menuorder'
import { resolveViews, useViews, ViewsProvider } from './views'
import { resolveSettingsSections } from './settingssections'
import { AppErrorFallback, ErrorNotice } from '../components/errorfallback'
import { UnhandledErrors } from '../components/unhandlederrors'
import { TooltipProvider } from '../components/tooltip'
import { Baseline } from '../components/baseline'

// The iX foundation and themes, in the "ix" cascade layer.
import '../styles/ix.css'


// The views showing the containee navigator, and among them the overviews
// where the containee filter applies.
const navigatorViews = ['/w', '/w/:slug', '/n', '/n/:slug']
const overviews = ['/w', '/n']
// The views showing the help table of contents.
const helpViews = ['/help/*']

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

// Lays out a shown overlay as a column of its header, tabs, and tab content,
// so that its tab content can fill the rest of the overlay and scroll, see
// OverlayTabContent; iX lays out neither the slotted tabs nor the tab content.
// The layout applies only while an overlay is shown, so that it never
// interferes with ix-menu hiding the closed overlays.
const overlayLayout = {
    '&.show': {
        display: 'flex',
        flexDirection: 'column',
        // long tab contents must never squeeze the tabs.
        '& > ix-tabs': { flexShrink: 0 },
    },
} as const

const SettingsOverlay = styled(IxMenuSettings)(overlayLayout)

const AboutOverlay = styled(IxMenuAbout)(overlayLayout)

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

interface MenuLinkProps {
    to: string
    icon: string
    label: string
    tooltip?: string
    active: boolean
}

// A view's item in the application menu, active at the specified routes.
type MenuEntry = Omit<MenuLinkProps, 'active'> & { activeAt: string[] }

// The items of the upstream views in the application menu.
const upstreamMenuEntries = (helpLandingRoute: string): Record<UpstreamMenuKey, MenuEntry> => ({
    w: { to: '/w', icon: WiringIconUrl, label: 'Wiring', activeAt: ['/w', '/w/:slug'] },
    lochla: {
        to: '/lochla', icon: OpenHouseIconUrl, label: 'Host Ports',
        tooltip: 'Open & Forwarding Host Ports', activeAt: ['/lochla'],
    },
    n: {
        to: '/n', icon: DetailsIconUrl, label: 'Details',
        tooltip: 'Network Namespace Details', activeAt: ['/n', '/n/:slug'],
    },
    help: { to: helpLandingRoute, icon: iconQuestion, label: 'Help', activeAt: ['/help/*'] },
})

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
    const aboutTabs = useAboutTabs()
    const helpLandingRoute = useHelpLandingRoute()
    const views = useViews()
    const settingsSections = useSettingsSections()
    const [menuExpanded, setMenuExpanded] = useSetting(menuExpandedSetting)

    // The items of the upstream and additional views in their menu order.
    const menuEntries = useMemo(() => {
        const entries = new Map<string, MenuEntry>([
            ...Object.entries(upstreamMenuEntries(helpLandingRoute)),
            ...views.map(({ key, label, tooltip, icon }): [string, MenuEntry] =>
                [key, { to: `/${key}`, icon, label, tooltip, activeAt: [`/${key}/*`] }]),
        ])
        return menuOrder(views).flatMap(key => {
            const entry = entries.get(key)
            return entry ? [{ key, ...entry }] : []
        })
    }, [views, helpLandingRoute])

    // The tabs of the overlays, where the first tab is shown by an overlay's
    // plain route.
    const overlayTabs: Record<Overlay, string[]> = {
        settings: settingsSections.map(section => section.key),
        about: aboutTabs.map(tab => tab.key),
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
    const toggleThemeLabel = useMenuThemeToggle(menuRef)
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

    const aboutTab = aboutTabs.find(tab => tab.key === tabOf('about')) ?? aboutTabs[0]
    const settingsSection = settingsSections.find(({ key }) => key === tabOf('settings')) ?? settingsSections[0]

    return <IxMenu
        ref={menuRef}
        enableToggleTheme
        i18nToggleTheme={toggleThemeLabel}
        startExpanded={menuExpanded}
        onExpandChange={(event) => {
            if (ixBreakpoint() === 'lg') {
                setMenuExpanded(event.detail)
            }
        }}
        onOpenSettings={(event) => toggleOverlay(event, 'settings')}
        onOpenAbout={(event) => toggleOverlay(event, 'about')}
    >
        {menuEntries.map(({ key, to, icon, label, tooltip, activeAt }) =>
            <MenuLink key={key} to={to} icon={icon} label={label}
                tooltip={tooltip} active={at(...activeAt)} />)}

        <SettingsOverlay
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
            <OverlayTabContent key={tabOf('settings')} label={settingsSection.tab}>
                <Settings section={tabOf('settings')} />
            </OverlayTabContent>
        </SettingsOverlay>

        <AboutOverlay
            slot="ix-menu-about"
            label={`About ${brandName}`}
            suppressLegacyTabs
            onClose={() => navigate(primary)}
        >
            <IxTabs
                activeTabKey={tabOf('about')}
                onTabChange={(event) => selectTab('about', event.detail)}
            >
                {aboutTabs.map(({ key, label }) =>
                    <IxTabItem key={key} tabKey={key} label={label} />)}
            </IxTabs>
            <About key={aboutTab.key} tab={aboutTab} />
        </AboutOverlay>
    </IxMenu>
}

const ContentArea = styled('div')({
    height: '100%',
    overflow: 'auto',
    display: 'flex',
    flexDirection: 'column',
})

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
 * shown only in the wiring and details views, as well as in additional views
 * asking for it, and next to the help pane with the table of contents in the
 * help view.
 */
const ContentLayout = () => {
    const { pathname } = useLocation()
    const discovery = useDiscovery()
    const views = useViews()
    const inNavigatorView = views.some(({ key, navigator }) => navigator && matchPath(`/${key}/*`, pathname))
    const showNavigator = inNavigatorView || matchesAny(navigatorViews, pathname)
    const showHelpToc = matchesAny(helpViews, pathname)
    return <HelpStateProvider>
        <IxPaneLayout style={{ height: '100%' }}>
            {showNavigator && <ContaineePane
                allnetns={discovery.networkNamespaces}
                canFilter={inNavigatorView || matchesAny(overviews, pathname)}
                pathname={pathname}
                linkToDetails={inNavigatorView}
            />}
            {showHelpToc && <HelpPane />}
            <ContentArea slot="content">
                {/* a crashing view must not take down the app shell; retry
                    automatically after navigating or new discovery data. */}
                <ErrorBoundary
                    resetKeys={[pathname, discovery]}
                    fallbackRender={({ error, resetErrorBoundary }) =>
                        <ErrorNotice
                            margin={1}
                            title="This view couldn't be shown"
                            error={error}
                            onRetry={resetErrorBoundary}
                        />}
                >
                    <Outlet />
                </ErrorBoundary>
            </ContentArea>
        </IxPaneLayout>
    </HelpStateProvider>
}

/**
 * Renders an additional view, where containee navigation switches to the
 * detail views of containees; views offering screenshots get passed the
 * reference to attach to the element to take screenshots of.
 */
const AdditionalView = ({ view: { component: View, snapshot }, snapshotRef }: {
    view: GhostwireView
    snapshotRef: React.Ref<HTMLDivElement>
}) =>
    <DetailsNavigationContext.Provider value={true}>
        {snapshot ? <View ref={snapshotRef} /> : <View />}
    </DetailsNavigationContext.Provider>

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
    const showEmptyNetns = useSettingValue(showEmptyNetnsSetting)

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

    const { location: primary, overlay } = usePrimaryLocation()

    // What to capture, if any.
    const snapshotRef = useRef<HTMLDivElement | null>(null)

    const views = useViews()

    // The route elements stay the same, so that the views re-render only upon
    // changes of what they use themselves, but not whenever this app component
    // re-renders, such as upon each change of the browser location: opening
    // an overlay must not re-render the busy view below it. For the same
    // reason, the components in the views don't use React Router's hooks, but
    // read the route in their event handlers only, see usePrimaryRoute.
    const routes = useMemo(() =>
        <Route element={<ContentLayout />}>
            <Route path="/w/:slug" element={<NetnsDetails ref={snapshotRef} />} />
            <Route path="/w" element={<NetnsWiring ref={snapshotRef} />} />
            <Route path="/n/:slug" element={<NetnsDetails ref={snapshotRef} />} />
            <Route path="/n" element={<Everything ref={snapshotRef} />} />
            <Route path="/lochla" element={<OpenHouse ref={snapshotRef} />} />
            <Route path="/help" element={<HelpLanding />} />
            <Route path="/help/*" element={<Help />} />
            {views.map(view =>
                <Route key={view.key} path={`/${view.key}/*`}
                    element={<AdditionalView view={view} snapshotRef={snapshotRef} />} />)}
            <Route path="*" element={<Navigate replace to="/w" />} />
        </Route>, [views])

    // When to show the integrated snapshot functionality?
    const snapshotViews = useMemo(
        () => views.filter(view => view.snapshot).map(view => `/${view.key}/*`),
        [views])
    const enableSnapshot = matchesAny([...navigatorViews, '/lochla', ...snapshotViews], primary.pathname)

    useScrollToHash(scrollIdIntoView)

    return (
        <PrimaryRouteProvider location={primary}>
            <IxApplication>
                <IxApplicationHeader name={brandName}>
                    <BrandIcon slot="logo" fontSize="large" />
                    <HeaderItems>
                        {IpStackCount > 0 &&
                            <NetnsCountBadge shown={visibleIpStackCount} total={IpStackCount} />}
                        {enableSnapshot && IpStackCount > 0 &&
                            <ScreenshotButton target={snapshotRef} />}
                        <Refresher />
                    </HeaderItems>
                </IxApplicationHeader>

                <GwMenu primary={primary} overlay={overlay} />

                <Routes location={primary}>{routes}</Routes>
            </IxApplication>
        </PrimaryRouteProvider>
    )
}

// We need to wrap the application as otherwise we won't get a confirmer ...
// ouch. And since we're already at wrapping things, let's just wrap up all the
// other wrapping here, such as light/dark theme switching... *snicker*.
const ThemedApp = ({ ixTheme = IX_DEFAULT_THEME }: Pick<GhostwireAppConfig, 'ixTheme'>) => {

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
    const theme = useSettingValue(themeSetting)
    const themeMode = theme === THEME_USERPREF
        ? (prefersDarkMode ? 'dark' : 'light')
        : (theme === THEME_DARK ? 'dark' : 'light')

    // Without the configured iX theme having been loaded, fall back to the
    // default iX theme, for both the iX components and the Ghostwire theme.
    const activeIxTheme = useMemo(
        () => loadedIxTheme(ixTheme, themeMode)?.name ?? ixTheme,
        [ixTheme, themeMode])

    // Switch the iX theme and color schema of the document, which the iX
    // components and the iX foundation use, in sync with the Ghostwire theme.
    useLayoutEffect(() => {
        const root = document.documentElement
        const { ixTheme: prevTheme, ixColorSchema: prevColorSchema } = root.dataset
        root.dataset.ixTheme = activeIxTheme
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
    }, [activeIxTheme, themeMode])

    const appTheme = useMemo(
        () => createGhostwireTheme(themeMode, activeIxTheme),
        [themeMode, activeIxTheme])

    return (
        <ThemeProvider theme={appTheme}>
            <Baseline />
            <UnhandledErrors />
            <ErrorBoundary FallbackComponent={AppErrorFallback}>
                <Discovery />
                <TooltipProvider>
                    <ScreenShooter basename={snapshotbasename}>
                        <NifInfoModalProvider>
                            <GhostwireApp />
                        </NifInfoModalProvider>
                    </ScreenShooter>
                </TooltipProvider>
            </ErrorBoundary>
        </ThemeProvider>
    )
}

export interface AppProps {
    /** optional app configuration; defaults to Ghostwire's iX theme and branding. */
    config?: GhostwireAppConfig
}

// Sets the discovery extensions in the app's state before the first discovery.
const DiscoveryExtensions = ({ extensions, children }: {
    extensions: readonly DiscoveryExtension<unknown>[]
    children: React.ReactNode
}) => {
    useHydrateAtoms(new Map([[discoveryExtensionsAtom, extensions]]))
    return children
}

// Sets the refresh intervals in the app's state before the first discovery,
// for both the auto-refresh menu and the effective refresh interval.
const RefreshIntervals = ({ intervals, children }: {
    intervals: readonly RefresherInterval[]
    children: React.ReactNode
}) => {
    useHydrateAtoms(new Map([[refreshIntervalsAtom, intervals]]))
    return children
}

// Finally, the exported App component wraps the themed app component into a
// Jotai state provider, to keep state provision and app theme switching
// separated. And we also place the router high up here, as well as the
// branding.
export const App = ({ config = {} }: AppProps) => {
    const branding = useMemo(() => resolveBranding(config), [config])
    const helpChapters = useMemo(() => resolveHelpChapters(config.help?.chapters), [config])
    const views = useMemo(() => resolveViews(config.views), [config])
    const settingsSections = useMemo(() => resolveSettingsSections(config.settings), [config])
    const extensions = useMemo(() => resolveDiscoveryExtensions(config.discovery?.extensions), [config])
    const refreshIntervals = useMemo(
        () => resolveRefreshIntervals(config.discovery?.refreshIntervals), [config])
    return (
        <BrandingProvider value={branding}>
            <HelpChaptersProvider value={helpChapters}>
                <ViewsProvider value={views}>
                    <SettingsSectionsProvider value={settingsSections}>
                        <StateProvider>
                            <DiscoveryExtensions extensions={extensions}>
                                <RefreshIntervals intervals={refreshIntervals}>
                                    <Router basename={basename}>
                                        <ThemedApp ixTheme={config.ixTheme} />
                                    </Router>
                                </RefreshIntervals>
                            </DiscoveryExtensions>
                        </StateProvider>
                    </SettingsSectionsProvider>
                </ViewsProvider>
            </HelpChaptersProvider>
        </BrandingProvider>
    )
}
