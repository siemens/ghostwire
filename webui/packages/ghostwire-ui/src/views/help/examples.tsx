// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { useMemo } from 'react'

import { useAtom } from 'jotai'

import styled from '@emotion/styled'
import { SvgIcon, type SvgIconProps } from '../../components/svgicon'

import { Breadboard } from '../../components/breadboard'
import { CardTray } from '../../components/cardtray'
import { ContaineeNavigator } from '../../components/containeenavigator'
import { FilterInput, type FilterPattern } from '../../components/filterinput'
import { IdContext } from '../../components/idcontext'
import { NetnsPlainCard } from '../../components/netnsplaincard'
import { ProjectCard } from '../../components/projectcard'
import { ContainerIcon } from '../../icons/containees/Container'
import {
    type AddressFamilySet, ContainerState, emptyNonContainerNetns, GHOSTWIRE_LABEL_ROOT, isProject, loFiNetns,
    type NetworkNamespace, type NetworkNamespaces, orderNetnsByContainees, sortedNetnsProjects,
} from '../../models/gw'
import {
    filterCaseSensitiveSetting, filterPatternSetting, filterRegexpSetting, showEmptyNetnsSetting, showIpFamiliesAtom,
    showLoopbackSetting, useSetting, useSettingValue,
} from '../settings'
import { containerBox, containerBoxProcess, initNetns, morbidNetns, pod, podBox, processNetns } from './mockdata'

// Example network namespaces with a selection of containees.
const exampleNetns: NetworkNamespaces = [
    initNetns,
    morbidNetns,
    {
        ...morbidNetns, containers: [{
            ...containerBox,
            ealdorman: { ...containerBoxProcess, capbnd: 1n << 21n },
            state: ContainerState.Paused,
            name: 'Patient_Penguin_1',
        }],
    },
    { ...morbidNetns, pods: [pod], containers: [podBox] },
    {
        ...morbidNetns, containers: [{
            ...containerBox,
            name: 'Privileged_Pinhead_1',
            labels: { [GHOSTWIRE_LABEL_ROOT + 'container/privileged']: 'True' },
        }],
    },
    processNetns,
]

const NavigatorHeading = styled('div')(({ theme }) => ({
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    padding: theme.spacing(1.5, 2, 0),
    ...theme.typography.subtitle2,
}))

const NavigatorFilter = styled('div')(({ theme }) => ({
    padding: theme.spacing(0, 2, 1),
}))

export interface NavigatorExampleProps {
    /**
     * the network namespaces with the containees to show, such as the network
     * namespaces of a discovery; defaults to a selection of example
     * containees.
     */
    netns?: NetworkNamespaces | NetworkNamespace[]
}

/**
 * Renders a live example of the containee navigator with its filter, for use
 * in the help. The example gets its own DOM element identifier context, also
 * outside an `Example`.
 */
export const NavigatorExample = ({ netns = exampleNetns }: NavigatorExampleProps) => {
    const [pattern, setPattern] = useSetting(filterPatternSetting)
    const [isCaseSensitive, setCaseSensitive] = useSetting(filterCaseSensitiveSetting)
    const [isRegexp, setRegexp] = useSetting(filterRegexpSetting)
    const filter: FilterPattern = { pattern, isCaseSensitive, isRegexp }

    const handleFilterChange = (fp: FilterPattern) => {
        setPattern(fp.pattern)
        setCaseSensitive(fp.isCaseSensitive)
        setRegexp(fp.isRegexp)
    }

    return <IdContext>
        <div>
            <NavigatorHeading>
                <ContainerIcon fontSize="small" /> Containees
            </NavigatorHeading>
            <NavigatorFilter>
                <FilterInput filterPattern={filter} onChange={handleFilterChange} />
            </NavigatorFilter>
            <ContaineeNavigator nolink allnetns={netns} filter={filter} />
        </div>
    </IdContext>
}

export interface WiringExampleProps {
    /**
     * the network namespaces to show with their wiring, such as the network
     * namespaces of a discovery.
     */
    netns: NetworkNamespaces | NetworkNamespace[]
    /**
     * the IP address families to show; defaults to the help's settings,
     * showing both IPv4 and IPv6.
     */
    families?: AddressFamilySet
}

/**
 * Renders a live example of the wiring of the specified network namespaces,
 * grouped into their projects, such as composer projects and Industrial Edge
 * apps, like the wiring view does, but without navigating to the details of
 * network namespaces and containees. As in the wiring view, the help's
 * settings hide loopback network interfaces as well as network namespaces
 * without any containers and only a loopback network interface.
 *
 * The example gets its own DOM element identifier context, also outside an
 * `Example`, so that several wiring examples on the same page can show the
 * same network namespaces.
 */
export const WiringExample = ({ netns, families }: WiringExampleProps) => {
    const showLoopbacks = useSettingValue(showLoopbackSetting)
    const showEmptyNetns = useSettingValue(showEmptyNetnsSetting)
    const [showIpFamilies] = useAtom(showIpFamiliesAtom)

    const { netnses, netnsesAndProjs } = useMemo(() => {
        const netnses = Object.values(netns)
            .filter(netns => showEmptyNetns || !emptyNonContainerNetns(netns))
        return { netnses, netnsesAndProjs: sortedNetnsProjects([...netnses]) }
    }, [netns, showEmptyNetns])

    const card = (netns: NetworkNamespace) =>
        <NetnsPlainCard
            key={netns.netnsid}
            netns={loFiNetns(netns, !showLoopbacks)}
            families={families ?? showIpFamilies}
        />

    return (
        <IdContext>
            <Breadboard netns={netnses}>
                <CardTray>
                    {netnsesAndProjs.map(netnsOrProj => isProject(netnsOrProj)
                        ? <ProjectCard key={netnsOrProj.name} project={netnsOrProj}>
                            {Object.values(netnsOrProj.netnses).sort(orderNetnsByContainees).map(card)}
                        </ProjectCard>
                        : card(netnsOrProj))}
                </CardTray>
            </Breadboard>
        </IdContext>
    )
}

/**
 * Renders the "burger" icon of the button for opening the Siemens iX
 * application menu on small screens, which isn't part of the iX icons.
 */
export const MenuBurgerIcon = (props: SvgIconProps) =>
    <SvgIcon viewBox="0 0 20 20" {...props}>
        <rect x="2" y="4" width="16" height="2" />
        <rect x="2" y="9" width="10" height="2" />
        <rect x="2" y="14" width="16" height="2" />
    </SvgIcon>
