// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React, { memo, useMemo } from 'react'

import { useLocation } from 'react-router-dom'

import { ErrorBoundary } from 'react-error-boundary'

import { useAtom } from 'jotai'

import { styled } from '@mui/material'
import { IxTypography } from '@siemens/ix-react'
import FilterIcon from '../../icons/ix/Filter'
import InfoIcon from '../../icons/ix/Info'

import { CardTray } from '../../components/cardtray'
import { NetnsDetailCard } from '../../components/netnsdetailcard'

import { useDiscovery } from '../../components/discovery'
import { emptyNonContainerNetns, isProject, netnsMatchesFilter, orderNetnsByContainees, sortedNetnsProjects } from '../../models/gw'
import { filterCaseSensitiveAtom, filterPatternAtom, filterRegexpAtom, showEmptyNetnsAtom, showIpFamiliesAtom, showLoopbackAtom, showMACAtom } from '../settings'
import { Ghost } from '../../components/ghost'
import RefreshButton from '../../components/refreshbutton'

import { createMuiShadow } from '../../utils/shadow'
import ProjectCard from '../../components/projectcard/ProjectCard'
import Metadata from '../../components/metadata'
import { getFilterFn } from '../../components/filterinput'
import { StripedNotice } from '../../components/stripednotice'
import { ErrorNotice } from '../../components/errorfallback'
import { viewSegments } from '../../components/primaryroute'


const MarkableNetnsDetailCard = styled(NetnsDetailCard)(({ theme }) => ({
    '&.highlight': {
        boxShadow: createMuiShadow(theme.palette.routing.selected.dark, 0, 1, 5, 0, 0, 2, 2, 0, 0, 3, 1, -2),
        border: `1px solid ${theme.palette.routing.selected.light}`,
    },
    '&.normal': {
        border: `1px solid ${theme.palette.background.paper}`,
    },
}))

/**
 * Renders a network namespace detail card, but in case of the card crashing
 * renders an error notice in its place instead, so that only the details of
 * this particular network namespace go missing. Retries when the network
 * namespace data has changed.
 *
 * Memoized like the card itself, so that re-rendering this view, such as upon
 * location changes, re-renders only those cards whose properties change, such
 * as their highlighting.
 */
const GuardedNetnsDetailCard = memo((props: React.ComponentProps<typeof MarkableNetnsDetailCard>) => (
    <ErrorBoundary
        resetKeys={[props.netns]}
        fallbackRender={({ error, resetErrorBoundary }) =>
            <ErrorNotice
                title={`network namespace ${props.netns.netnsid} couldn't be shown`}
                error={error}
                onRetry={resetErrorBoundary}
            />}
    >
        <MarkableNetnsDetailCard {...props} />
    </ErrorBoundary>
))
GuardedNetnsDetailCard.displayName = 'GuardedNetnsDetailCard'


const ViewScroller = styled('div')({
    flex: 1,
    overflow: 'auto',
})

/**
 * Renders a full, detailed view of all discovered network namespaces.
 */
export const Everything = React.forwardRef<HTMLDivElement, React.BaseHTMLAttributes<HTMLDivElement>>((_props, ref) => {

    const [showLoopbacks] = useAtom(showLoopbackAtom)
    const [showEmptyNetns] = useAtom(showEmptyNetnsAtom)
    const [showMAC] = useAtom(showMACAtom)
    const [families] = useAtom(showIpFamiliesAtom)

    const [filterPattern] = useAtom(filterPatternAtom)
    const [filterCase] = useAtom(filterCaseSensitiveAtom)
    const [filterRegexp] = useAtom(filterRegexpAtom)

    // Did the user navigate to a specific network namespace...?
    const location = useLocation()
    const locmatch = location && location.hash.match(/^#.*-netns-(\d+)$/)
    const netnsid = (locmatch && parseInt(locmatch[1])) || 0
    // The cards get the route segment of this view for their maximize
    // buttons, as they don't use React Router's hooks, see PrimaryRoute.
    const view = viewSegments(location.pathname).base

    const discovery = useDiscovery()
    // The candidate network namespaces for containee filter pattern matching:
    // the "show empty network namespaces" user setting has already been taken
    // into account here. These candidates also are the baseline deciding
    // whether an empty result is due to the filter pattern ("no matches") or
    // due to nothing having been discovered yet ("please refresh").
    //
    // The network namespaces to actually render get additionally narrowed down
    // by the containee filter pattern; the project groups derived next cover
    // only these matching network namespaces, without any further dropping
    // downstream. The project groups stay the same as long as the discovery
    // and the settings stay the same, as the project cards provide their
    // projects to their descendants, which otherwise would all re-render when
    // this view re-renders upon a location change.
    const { candidateNetnses, netnses, netnsesAndProjs } = useMemo(() => {
        const filterfn = getFilterFn({
            pattern: filterPattern,
            isCaseSensitive: filterCase,
            isRegexp: filterRegexp,
        })
        const candidateNetnses = Object.values(discovery.networkNamespaces)
            .filter(netns => showEmptyNetns || !emptyNonContainerNetns(netns))
        const netnses = candidateNetnses
            .filter(ns => netnsMatchesFilter(ns, filterfn))
            .sort(orderNetnsByContainees)
        return { candidateNetnses, netnses, netnsesAndProjs: sortedNetnsProjects(netnses) }
    }, [discovery.networkNamespaces, showEmptyNetns, filterPattern, filterCase, filterRegexp])

    return (
        <ViewScroller>
            {(netnses.length &&
                <div ref={ref} /* so we can take a snapshot */>
                    <Metadata />
                    {!!filterPattern &&
                        <StripedNotice>
                            <FilterIcon color="inherit" style={{ verticalAlign: 'middle' }} />&nbsp;
                            filtering applied
                        </StripedNotice>}
                    <CardTray>
                        {netnsesAndProjs.map(netnsOrProj => {
                            if (isProject(netnsOrProj)) {
                                return <ProjectCard
                                    key={netnsOrProj.name}
                                    project={netnsOrProj}
                                >
                                    {Object.values(netnsOrProj.netnses)
                                        .sort(orderNetnsByContainees)
                                        .map(netns =>
                                            <GuardedNetnsDetailCard
                                                key={netns.netnsid}
                                                className={netns.netnsid === netnsid ? 'highlight' : 'normal'}
                                                netns={netns}
                                                canMaximize
                                                view={view}
                                                filterLo={!showLoopbacks}
                                                filterMAC={!showMAC}
                                                families={families}
                                            />)
                                    }
                                </ProjectCard>
                            } else {
                                return <GuardedNetnsDetailCard
                                    key={netnsOrProj.netnsid}
                                    className={netnsOrProj.netnsid === netnsid ? 'highlight' : 'normal'}
                                    netns={netnsOrProj}
                                    canMaximize
                                    view={view}
                                    filterLo={!showLoopbacks}
                                    filterMAC={!showMAC}
                                    families={families}
                                />
                            }
                        })}
                    </CardTray>
                </div>)
                || (candidateNetnses.length &&
                    <div ref={ref}>
                        <IxTypography format="body-paragraph" textColor="secondary" style={{ margin: 'var(--si-sys-sizing-spacing-y-40, 8px) var(--si-sys-sizing-spacing-x-40, 8px)' }}>
                            <FilterIcon color="inherit" style={{ verticalAlign: 'middle' }} />&nbsp;
                            no matches, please check the filter settings in the sidebar.
                        </IxTypography>
                    </div>)
                || (<Ghost m={1}>
                    <div ref={ref}>
                        <IxTypography format="body-paragraph" textColor="secondary">
                            <InfoIcon color="inherit" style={{ verticalAlign: 'middle' }} />&nbsp;
                            nothing discovered yet, please refresh <RefreshButton />
                        </IxTypography>
                    </div>
                </Ghost>)}
        </ViewScroller>
    )
})
Everything.displayName = "Everything"

export default Everything
