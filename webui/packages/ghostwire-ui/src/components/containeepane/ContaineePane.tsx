// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { memo, useCallback, useMemo, useRef } from 'react'
import { ErrorBoundary } from 'react-error-boundary'
import { useHotkeys } from 'react-hotkeys-hook'

import styled from '@emotion/styled'
import { IxPane, IxTypography } from '@siemens/ix-react'

import { ContainerIconUrl } from '../../icons/containees/Container'
import { type NetworkNamespaces } from '../../models/gw'
import { usePaneExpanded } from '../../hooks/paneexpanded'
import { focusWhenVisible } from '../../utils'
import {
    filterCaseSensitiveSetting, filterPatternSetting, filterRegexpSetting,
    navigatorExpandedSetting, showEmptyNetnsSetting, useSetting, useSettingValue,
} from '../../views/settings'
import { ContaineeNavigator, containeeNavigatorSections, countNavigatorContainees } from '../containeenavigator'
import { ErrorNotice } from '../errorfallback'
import { FilterInput, type FilterPattern } from '../filterinput'

const PaneCount = styled('span')(({ theme }) => ({
    ...theme.typography.caption,
    color: theme.palette.text.secondary,
    marginLeft: 'auto',
    whiteSpace: 'nowrap',
}))

// Fills the content area of the pane: the containee filter keeps its natural
// height, while only the containee list below it scrolls, so that containees
// never end up hidden behind the filter.
const PaneContent = styled('div')({
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
})

const PaneFilter = styled('div')(({ theme }) => ({
    flex: 'none',
    padding: theme.spacing(0, 1, 1, 2),
}))

const PaneList = styled('div')(() => ({
    flex: 1,
    minHeight: 0,
    overflow: 'auto',
}))

export interface ContaineePaneProps {
    /** the discovered network namespaces with their containees. */
    allnetns: NetworkNamespaces
    /**
     * if true, shows the containee filter, applying it to the containees
     * listed; the overall wiring and details views filter their network
     * namespaces using the same filter.
     */
    canFilter?: boolean
    /**
     * pathname of the route of the current view, which the containee
     * navigator needs for linking to the containees within the same view. The
     * view passes it in, as the navigator doesn't use React Router's hooks in
     * order to not re-render upon every location change, see `PrimaryRoute`.
     */
    pathname?: string
    /**
     * links the containees to their detail views, instead of to the
     * containees within the current view, such as in the additional views of
     * downstream builds.
     */
    linkToDetails?: boolean
}

/**
 * `ContaineePane` renders the Siemens iX pane with the containee navigator
 * and, if enabled, the containee filter, for placing into the left slot of an
 * iX pane layout. On medium and large screens, the expanded state of the pane
 * is remembered, while on small screens the pane always starts collapsed and
 * collapses after navigating to a containee. "/" or Ctrl+F expand the pane and
 * move into the containee filter.
 *
 * The pane is memoized, so that it re-renders only when its properties
 * change, but not whenever the view layout re-renders, such as when opening an
 * overlay.
 */
export const ContaineePane = memo(({ allnetns, canFilter = false, pathname, linkToDetails }: ContaineePaneProps) => {
    const {
        expanded: paneExpanded,
        setExpanded: setPaneExpanded,
        small,
    } = usePaneExpanded(navigatorExpandedSetting)

    const showEmptyNetns = useSettingValue(showEmptyNetnsSetting)
    const [filterPattern, setFilterPattern] = useSetting(filterPatternSetting)
    const [filterCase, setFilterCase] = useSetting(filterCaseSensitiveSetting)
    const [filterRegexp, setFilterRegexp] = useSetting(filterRegexpSetting)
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
        () => countNavigatorContainees(containeeNavigatorSections(allnetns, !showEmptyNetns)),
        [allnetns, showEmptyNetns])
    const shown = useMemo(
        () => canFilter && filter.pattern
            ? countNavigatorContainees(containeeNavigatorSections(allnetns, !showEmptyNetns, filter))
            : total,
        [canFilter, filter, allnetns, showEmptyNetns, total])

    const filterRef = useRef<HTMLIxInputElement | null>(null)
    const listRef = useRef<HTMLDivElement | null>(null)

    useHotkeys(['/', 'ctrl+f'], (event) => {
        event.preventDefault()
        event.stopPropagation()
        setPaneExpanded(true)
        focusWhenVisible(filterRef.current, input => void input.focusInput())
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
                    resetKeys={[allnetns]}
                    fallbackRender={({ error }) =>
                        <ErrorNotice margin={1} title="containee list unavailable" error={error} />}
                >
                    <ContaineeNavigator
                        allnetns={allnetns}
                        filterEmpty={!showEmptyNetns}
                        filter={canFilter ? filter : undefined}
                        onNavigate={() => small && setPaneExpanded(false)}
                        pathname={pathname}
                        linkToDetails={linkToDetails}
                    />
                    {canFilter && filter.pattern && shown === 0 &&
                        <IxTypography format="body-paragraph" textColor="secondary" style={{ padding: 'var(--si-sys-sizing-spacing-y-40, 8px) var(--si-sys-sizing-spacing-x-60, 16px)' }}>
                            no containees match the filter
                        </IxTypography>}
                </ErrorBoundary>
            </PaneList>
        </PaneContent>
    </IxPane>
})
ContaineePane.displayName = 'ContaineePane'
