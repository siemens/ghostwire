// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React, { memo, useMemo } from 'react'

import { useLocation } from 'react-router-dom'

import { ErrorBoundary } from 'react-error-boundary'

import { useAtom } from 'jotai'

import styled from '@emotion/styled'

import { CardTray } from '../../components/cardtray'
import { NetnsDetailCard } from '../../components/netnsdetailcard'

import { isProject, orderNetnsByContainees, sortedNetnsProjects } from '../../models/gw'
import { showIpFamiliesAtom, showLoopbackSetting, showMACSetting, useSettingValue } from '../settings'

import { ProjectCard } from '../../components/projectcard'
import { ErrorNotice } from '../../components/errorfallback'
import { viewSegments } from '../../components/primaryroute'
import { highlightedNetnsId, NetnsOverview, useFilteredNetnses } from '../common'


const MarkableNetnsDetailCard = styled(NetnsDetailCard)(({ theme }) => ({
    '&.highlight': {
        border: `1px solid ${theme.palette.routing.selected}`,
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


/**
 * Renders a full, detailed view of all discovered network namespaces.
 */
export const Everything = React.forwardRef<HTMLDivElement, React.BaseHTMLAttributes<HTMLDivElement>>((_props, ref) => {

    const showLoopbacks = useSettingValue(showLoopbackSetting)
    const showMAC = useSettingValue(showMACSetting)
    const [families] = useAtom(showIpFamiliesAtom)

    // Did the user navigate to a specific network namespace...?
    const location = useLocation()
    const netnsid = highlightedNetnsId(location.hash)
    // The cards get the route segment of this view for their maximize
    // buttons, as they don't use React Router's hooks, see PrimaryRoute.
    const view = viewSegments(location.pathname).base

    // The project groups cover only the network namespaces to show, without
    // any further dropping downstream. The project groups stay the same as
    // long as the discovery and the settings stay the same, as the project
    // cards provide their projects to their descendants, which otherwise would
    // all re-render when this view re-renders upon a location change.
    const netnses = useFilteredNetnses()
    const netnsesAndProjs = useMemo(() => sortedNetnsProjects(netnses.shown), [netnses.shown])

    return (
        <NetnsOverview ref={ref} netnses={netnses}>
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
        </NetnsOverview>
    )
})
Everything.displayName = "Everything"
