// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { type ComponentType, useEffect, useId, useMemo, useRef, useState } from 'react'
import clsx from 'clsx'
import { useAtom } from 'jotai'

import styled from '@emotion/styled'
import type { SvgIconProps } from '../svgicon'
import { IxTypography } from '@siemens/ix-react'
import { Tooltip } from '../tooltip'
import { Avatar } from '../avatar'
import { Collapse } from '../collapse'
import { NavList, NavListButton, NavListItem, NavListLink } from '../navlist'

import { type Containee, containeeDescription, containeeDisplayName, containeeFullName, containeeState, ContainerFlavors, ContainerState, containerStateString, devContainerName, isBusybox, isElevatedContainer, isIndustrialEdgeDevice, isPod, isPrivilegedContainer, isProcessGroup, netnsId, type NetworkNamespaces, processContaineeName, processGroupDescription } from '../../models/gw'
import { ContaineeTypeIcon } from '../../utils/containeetypeicon'
import { useContextualId } from '../idcontext'
import { containeeRoute, viewSegments } from '../primaryroute'
import { ProcessGroupList } from '../containeebadge'
import { PrivilegedIcon } from '../../icons/containeestates/Privileged'
import { ElevatedIcon } from '../../icons/containeestates/Elevated'
import { AppProjectIcon } from '../../icons/groups/AppProject'
import { ComposerProjectIcon } from '../../icons/groups/ComposerProject'
import { K8sPodIcon } from '../../icons/containees/K8sPod'
import { InitialIcon } from '../../icons/containees/Initial'
import { ContainerIcon } from '../../icons/containees/Container'
import { DevContainerIcon } from '../../icons/containees/DevContainer'
import { NetnsIcon } from '../../icons/containees/Netns'
import { CommandLineIcon } from '../../icons/ix/CommandLine'
import { ChevronRightIcon } from '../../icons/ix/ChevronRight'
import { navigatorCollapsedSectionsAtom } from '../../views/settings'
import { type FilterPattern } from '../filterinput'

import { containeeNavigatorSections, type ContaineeEntry, type ContaineeNavigatorEntry, type DevContainerEntry, type GroupEntry, type NavigatorSection, type NavigatorSectionKind, podNamespaceAndName } from './entries'


const ContaineeItem = styled(NavListLink)(({ theme }) => ({
    gap: theme.spacing(0.5),
    // indent the members of a group, with a guide line marking the group.
    '&.grouped': {
        marginLeft: theme.spacing(3),
        paddingLeft: theme.spacing(1.5),
        borderLeft: `2px solid ${theme.palette.divider}`,
    },
    '& > .avatar': {
        minWidth: theme.spacing(5),
        flexShrink: 0,
    },
    '&.privileged > .svgicon': {
        fill: theme.palette.containee.privileged.main,
    },
    '&.elevated > .svgicon': {
        fill: theme.palette.containee.elevated.main,
    },
    '& > .name': {
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
    // the container names of devcontainers step back behind their devcontainer
    // names.
    '& > .name .containername': {
        color: theme.palette.text.secondary,
    },
}))

const AVATAR_SIZE = 'var(--si-sys-sizing-avatar-sm)'
// width of the state ring, in px.
const RING_WIDTH = 2
// minimum gap between the state ring and an app icon, in px.
const APP_ICON_GAP = 2

const StatefulAvatar = styled(Avatar)(({ theme }) => {
    // Only the ring signals the state of a container or process, while the
    // icon keeps the normal text color.
    const stateful = (color: string) => ({
        color: theme.palette.text.primary,
        backgroundColor: "inherit",
        borderColor: color,
        borderWidth: RING_WIDTH,
        borderStyle: "solid",
    })

    return {
        width: AVATAR_SIZE,
        height: AVATAR_SIZE,

        // App icons often fill their whole square, so their corners would
        // touch the state ring; clip them to a circle keeping a small gap to
        // the ring instead, independent of the icon size.
        '& > .appicon': {
            clipPath: `circle(calc(${AVATAR_SIZE} / 2 - ${RING_WIDTH + APP_ICON_GAP}px))`,
        },

        // filled avatars of bind mounts and pods need icon colors contrasting
        // with their fill colors, which can be light or dark, depending on theme.
        backgroundColor: theme.palette.containee.bindmount,
        color: theme.palette.getContrastText(theme.palette.containee.bindmount),

        [`&.${containerStateString(ContainerState.Running)}`]: stateful(theme.palette.containee.running),
        [`&.${containerStateString(ContainerState.Restarted)}`]: stateful(theme.palette.containee.running),
        [`&.${containerStateString(ContainerState.Paused)}`]: stateful(theme.palette.containee.paused),
        [`&.${containerStateString(ContainerState.Exited)}`]: stateful(theme.palette.containee.exited),

        '&.pod': {
            backgroundColor: theme.palette.containee.pod,
            color: theme.palette.containee.podicon,
        },
    }
})

const GroupHeader = styled('li')(({ theme }) => ({
    boxSizing: 'border-box',
    listStyle: 'none',
    paddingLeft: theme.spacing(2),
    paddingRight: theme.spacing(2),
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    paddingTop: theme.spacing(1),
    paddingBottom: theme.spacing(1),
    ...theme.typography.subtitle2,
    color: theme.palette.text.secondary,
    // not sticky, so let the background of the pane or card show through.
    backgroundColor: 'transparent',

    '& .svgicon': {
        fontSize: '1.25rem',
    },
    '& .name': {
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
}))

// Indents the entries of a section to line up with the section's type icon
// after the chevron.
const SectionList = styled(NavList)(({ theme }) => ({
    paddingLeft: theme.spacing(2.5),
}))

const SectionHeader = styled(NavListButton)(({ theme }) => ({
    gap: theme.spacing(1),
    paddingTop: theme.spacing(1),
    paddingBottom: theme.spacing(1),
    paddingLeft: theme.spacing(1),
    ...theme.typography.subtitle2,

    '& .svgicon': {
        fontSize: '1.25rem',
        color: theme.palette.text.secondary,
    },
    '& .chevron': {
        transition: theme.transitions.create('transform'),
    },
    '&[aria-expanded="true"] .chevron': {
        transform: 'rotate(90deg)',
    },
    '& .name': {
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
    '& .count': {
        ...theme.typography.caption,
        color: theme.palette.text.secondary,
        marginLeft: 'auto',
    },
}))

const sectionLabels: Record<NavigatorSectionKind, string> = {
    host: 'Host',
    projects: 'Compose Projects & Apps',
    pods: 'Kubernetes Pods',
    containers: 'Standalone Containers',
    devcontainers: 'Devcontainers',
    processes: 'Processes',
    bindmounts: 'Bind Mounts',
}

const sectionIcons: Record<NavigatorSectionKind, ComponentType<SvgIconProps>> = {
    host: InitialIcon,
    projects: ComposerProjectIcon,
    pods: K8sPodIcon,
    containers: ContainerIcon,
    devcontainers: DevContainerIcon,
    processes: CommandLineIcon,
    bindmounts: NetnsIcon,
}

// On Industrial Edge devices, the composer projects are the Industrial Edge
// apps.
const ieSectionLabels: Partial<Record<NavigatorSectionKind, string>> = {
    projects: 'Apps',
}

const ieSectionIcons: Partial<Record<NavigatorSectionKind, ComponentType<SvgIconProps>>> = {
    projects: AppProjectIcon,
}

// Returns the individual containee entries of a navigator entry, including the
// devcontainer of a devcontainer entry.
const containeeEntries = (entry: ContaineeNavigatorEntry): ContaineeEntry[] =>
    entry.kind === 'containee' ? [entry]
        : entry.kind === 'devcontainer' ? [entry.devcontainer, ...entry.entries]
            : entry.entries

const entryHasContainee = (entry: ContaineeEntry, name: string) =>
    entry.members.some(containee => containee.name === name)

const hasContainee = (section: NavigatorSection, name: string) =>
    section.entries.some(entry => containeeEntries(entry).some(member => entryHasContainee(member, name)))

const containeeNetns = (containee: Containee) =>
    isPod(containee) ? containee.containers[0].netns : containee.netns

const entryKey = ({ members }: ContaineeEntry) =>
    `${containeeNetns(members[0]).netnsid}${members[0].name}`

const groupIcon = (entry: GroupEntry) =>
    entry.kind === 'podnamespace' ? <K8sPodIcon />
        : entry.flavor === ContainerFlavors.IEAPP ? <AppProjectIcon /> : <ComposerProjectIcon />


export interface ContaineeNavigatorProps {
    /** all discovered network namespace with their attached containees. */
    allnetns: NetworkNamespaces
    /** 
     * if `true`, the component doesn't render any network namespaces with
     * only loopback interfaces in order to reduce clutter.
     */
    filterEmpty?: boolean
    /**
     * optional filter pattern; if specified, the navigator lists only the
     * containees of network namespaces matching the filter, using the same
     * rules as the wiring and details views.
     */
    filter?: FilterPattern
    /** disables links; for help usage only */
    nolink?: boolean
    /**
     * links to the detail views of the containees instead of linking to the
     * containees within the current view, such as in the additional views of
     * downstream builds.
     */
    linkToDetails?: boolean
    /** optional callback after the user navigated to a containee. */
    onNavigate?: () => void
    /**
     * pathname of the route of the current view, such as "/n" or
     * "/n/mock_bar_1": the navigator links to the containees within the same
     * view, and in a single network namespace view highlights its containee.
     * Without a pathname, the navigator links to the current route.
     *
     * The pane passes the pathname in, instead of the navigator taking it
     * from the current route itself: with React Router's hooks, the navigator
     * with all its entries would re-render upon every location change, such
     * as when opening an overlay or navigating to a hash, see `PrimaryRoute`.
     */
    pathname?: string
}

/**
 * The `ContaineeNavigator` renders navigation links to all discovered
 * containees, in collapsible sections by the kind of containee: host, composer
 * projects and apps, Kubernetes pods, standalone containers, devcontainers,
 * processes, and bind mounts. On Industrial Edge devices, the section of the
 * composer projects is named "Apps" and shows the app icon. Inside the
 * sections, the containees are in the same order as the wiring and details
 * views show them, grouped by projects and Kubernetes namespaces. Same-named
 * stand-alone processes attached to the same network namespace share a single
 * entry, such as "bash ×3". The collapsed sections are remembered; while
 * filtering, as well as for the containee of the current view, collapsed
 * sections temporarily expand.
 *
 * Devcontainers are sorted by their devcontainer names, which precede their
 * dimmed container names. The other containers of a devcontainer's composer
 * project, such as sidecar services, are nested below the devcontainer, while
 * the tooltip of the devcontainer tells the project.
 *
 * The containee names are adorned by their containee type icons. The icons
 * indicate the containee states by their background color. In views of a
 * single network namespace, the navigator highlights the containee of the
 * current view.
 *
 * When filtering out empty network namespaces is specified, then the navigator
 * will not show any containees of such empty network namespaces.
 */
export const ContaineeNavigator = ({ allnetns, filterEmpty, filter, nolink, linkToDetails, onNavigate, pathname }: ContaineeNavigatorProps) => {

    const domIdBase = useContextualId('')

    const { base: view, detail } = viewSegments(pathname ?? '')
    // Below the routes of views linking to the detail views, the detail is no
    // containee.
    const current = linkToDetails ? undefined : detail
    const inDetails = !!current

    const sections = useMemo(
        () => containeeNavigatorSections(allnetns, filterEmpty, filter),
        [allnetns, filterEmpty, filter])
    const onIED = useMemo(() => isIndustrialEdgeDevice(allnetns), [allnetns])

    // Collapsed sections temporarily expand while filtering, as well as when
    // containing the containee of the current view, unless the user collapses
    // them again for the same filter pattern and current containee.
    const [collapsedKinds, setCollapsedKinds] = useAtom(navigatorCollapsedSectionsAtom)
    const filtering = !!filter?.pattern
    const currentKind = inDetails
        ? sections.find(section => hasContainee(section, current))?.kind
        : undefined
    const forceKey = `${filter?.pattern ?? ''}\n${current ?? ''}`
    const [dismissed, setDismissed] = useState({ key: forceKey, kinds: [] as NavigatorSectionKind[] })
    const dismissedKinds = dismissed.key === forceKey ? dismissed.kinds : []
    const isForced = (kind: NavigatorSectionKind) => filtering || kind === currentKind
    const isExpanded = (kind: NavigatorSectionKind) => !collapsedKinds.includes(kind)
        || (isForced(kind) && !dismissedKinds.includes(kind))
    const toggle = (kind: NavigatorSectionKind) => {
        if (!isExpanded(kind)) {
            setCollapsedKinds(kinds => kinds.filter(k => k !== kind))
            return
        }
        setCollapsedKinds(kinds => kinds.includes(kind) ? kinds : [...kinds, kind])
        if (isForced(kind)) {
            setDismissed({ key: forceKey, kinds: [...dismissedKinds, kind] })
        }
    }
    const sectionId = useId()

    // Keep the containee of the current view visible in the navigator.
    const listRef = useRef<HTMLUListElement>(null)
    useEffect(() => {
        listRef.current?.querySelector('[aria-current="page"]')
            ?.scrollIntoView({ block: 'nearest' })
    }, [current, sections])

    // Returns the link to a containee, or to the same-named stand-alone
    // processes of a network namespace, indented if grouped; the tooltip of a
    // devcontainer additionally tells its composer project, if any.
    const containeeLink = ({ members }: ContaineeEntry, grouped: boolean = false, project?: string) => {
        const containee = members[0]
        const processes = isProcessGroup(members) ? members : undefined
        const netns = containeeNetns(containee)
        const devName = devContainerName(containee)
        const path = linkToDetails ? containeeRoute(containee) : view && !nolink ? (inDetails ?
            `/${view}/${encodeURIComponent(containee.name)}` :
            `/${view}#${domIdBase + netnsId(netns)}`)
            : (nolink ? undefined : '.')
        const name = processes ? `${processContaineeName(processes[0])} ×${processes.length}`
            : isPod(containee) && grouped ? podNamespaceAndName(containee, true)[1]
                : isPod(containee) ? podNamespaceAndName(containee)[1]
                    : isBusybox(containee) ? containeeDisplayName(containee)
                        : devName ? <>«{devName}» <span className="containername">{containee.name}</span></>
                            : containee.name
        const privileged = isPrivilegedContainer(containee)
            ? <PrivilegedIcon />
            : isElevatedContainer(containee) ? <ElevatedIcon /> : ''
        const isCurrent = inDetails && members.some(member => member.name === current)

        return <Tooltip
            placement="right"
            title={processes
                ? <>{name}<br />{processGroupDescription(processes)}<ProcessGroupList processes={processes} /></>
                : <>
                    {containeeFullName(containee)}<br />{containeeDescription(containee)}
                    {project && <><br />in compose project {project}</>}
                </>}
        >
            <ContaineeItem
                to={path || ''}
                aria-current={isCurrent ? 'page' : undefined}
                onClick={onNavigate}
                className={clsx(
                    grouped && 'grouped',
                    (isPrivilegedContainer(containee) && 'privileged') ||
                    (isElevatedContainer(containee) && 'elevated'),
                )}
            >
                <span className="avatar">
                    <StatefulAvatar
                        className={clsx(
                            containeeState(containee),
                            isPod(containee) && 'pod',
                        )}
                    ><ContaineeTypeIcon containee={containee} /></StatefulAvatar>
                </span>
                {privileged}
                <IxTypography className="name" format="body-paragraph">{name}</IxTypography>
            </ContaineeItem>
        </Tooltip>
    }

    const containeeItem = (entry: ContaineeEntry, grouped: boolean = false) =>
        <NavListItem key={entryKey(entry)}>{containeeLink(entry, grouped)}</NavListItem>

    // A devcontainer with the other containees of its composer project nested
    // below it.
    const devContainerItem = (entry: DevContainerEntry) =>
        <NavListItem key={entryKey(entry.devcontainer)}>
            {containeeLink(entry.devcontainer, false, entry.project)}
            {entry.entries.length > 0 && <NavList aria-label={entry.project}>
                {entry.entries.map(member => containeeItem(member, true))}
            </NavList>}
        </NavListItem>

    const groupItem = (entry: GroupEntry) =>
        <NavListItem key={entry.key}>
            <NavList aria-label={entry.name}>
                <GroupHeader>
                    {groupIcon(entry)}
                    <span className="name">{entry.kind === 'podnamespace' ? `${entry.name}/` : entry.name}</span>
                </GroupHeader>
                {entry.entries.map(member => containeeItem(member, true))}
            </NavList>
        </NavListItem>

    return <NavList ref={listRef} aria-label="containees">
        {sections.map(section => {
            const SectionIcon = (onIED && ieSectionIcons[section.kind]) || sectionIcons[section.kind]
            const label = (onIED && ieSectionLabels[section.kind]) || sectionLabels[section.kind]
            const expanded = isExpanded(section.kind)
            const id = `${sectionId}-${section.kind}`
            return <NavListItem key={section.kind}>
                <SectionHeader
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={id}
                    onClick={() => toggle(section.kind)}
                >
                    <ChevronRightIcon className="chevron" />
                    <SectionIcon />
                    <span className="name">{label}</span>
                    <span className="count">{section.count}</span>
                </SectionHeader>
                <Collapse in={expanded} unmountOnExit>
                    <SectionList id={id} aria-label={label}>
                        {section.entries.map(entry => entry.kind === 'containee' ? containeeItem(entry)
                            : entry.kind === 'devcontainer' ? devContainerItem(entry)
                                : groupItem(entry))}
                    </SectionList>
                </Collapse>
            </NavListItem>
        })}
    </NavList>
}
