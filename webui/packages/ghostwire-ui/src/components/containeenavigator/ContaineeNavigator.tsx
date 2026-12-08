// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { type ComponentType, useEffect, useId, useMemo, useRef, useState } from 'react'
import clsx from 'clsx'
import { useAtom } from 'jotai'

import { Link as RouterLink, type LinkProps as RouterLinkProps } from 'react-router-dom'
import { Avatar, List, ListItem, ListItemAvatar, ListItemButton, ListSubheader, styled, type SvgIconProps } from '@mui/material'
import { IxTypography } from '@siemens/ix-react'
import { Tooltip } from '../tooltip'
import { Collapse } from '../collapse'

import { containeeDescription, containeeDisplayName, containeeFullName, containeeState, ContainerFlavors, ContainerState, containerStateString, isBusybox, isElevatedContainer, isPod, isPrivilegedContainer, isProcessGroup, netnsId, type NetworkNamespaces, processContaineeName, processGroupDescription } from '../../models/gw'
import { ContaineeIcon } from '../../utils/containeeicon'
import { useContextualId } from '../idcontext'
import { viewSegments } from '../primaryroute'
import { ProcessGroupList } from '../containeebadge'
import PrivilegedIcon from '../../icons/containeestates/Privileged'
import { ElevatedIcon } from '../../icons/containeestates/Elevated'
import AppProjectIcon from '../../icons/groups/AppProject'
import ComposerProjectIcon from '../../icons/groups/ComposerProject'
import K8sPodIcon from '../../icons/containees/K8sPod'
import InitialIcon from '../../icons/containees/Initial'
import ContainerIcon from '../../icons/containees/Container'
import NetnsIcon from '../../icons/containees/Netns'
import CommandLineIcon from '../../icons/ix/CommandLine'
import ChevronRightIcon from '../../icons/ix/ChevronRight'
import { navigatorCollapsedSectionsAtom } from '../../views/settings'
import { type FilterPattern } from '../filterinput'

import { containeeNavigatorSections, type ContaineeEntry, type GroupEntry, type NavigatorSection, type NavigatorSectionKind, podNamespaceAndName } from './entries'


const ContaineeItem = styled(ListItemButton)<RouterLinkProps>(({ theme }) => ({
    gap: theme.spacing(0.5),
    // indent the members of a group, with a guide line marking the group.
    '&.grouped': {
        marginLeft: theme.spacing(3),
        paddingLeft: theme.spacing(1.5),
        borderLeft: `2px solid ${theme.palette.divider}`,
    },
    '& .MuiListItemAvatar-root': {
        minWidth: theme.spacing(5),
    },
    '&.privileged > .MuiSvgIcon-root': {
        fill: theme.palette.containee.privileged.main,
    },
    '&.elevated > .MuiSvgIcon-root': {
        fill: theme.palette.containee.elevated.main,
    },
    '& > .name': {
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
})) as unknown as typeof ListItemButton

const StatefulAvatar = styled(Avatar)(({ theme }) => {
    // Only the ring signals the state of a container or process, while the
    // icon keeps the normal text color.
    const stateful = (color: string) => ({
        color: theme.palette.text.primary,
        backgroundColor: "inherit",
        borderColor: color,
        borderWidth: 2,
        borderStyle: "solid",
    })

    return {
        width: theme.spacing(4),
        height: theme.spacing(4),

        backgroundColor: theme.palette.containee.bindmount,

        // filled avatars of bind mounts and pods need icon colors contrasting
        // with their fill colors, which can be light or dark, depending on theme.
        '&.MuiAvatar-colorDefault': {
            color: theme.palette.getContrastText(theme.palette.containee.bindmount),
        },

        [`&.${containerStateString(ContainerState.Running)}`]: stateful(theme.palette.containee.running),
        [`&.${containerStateString(ContainerState.Restarted)}`]: stateful(theme.palette.containee.running),
        [`&.${containerStateString(ContainerState.Paused)}`]: stateful(theme.palette.containee.paused),
        [`&.${containerStateString(ContainerState.Exited)}`]: stateful(theme.palette.containee.exited),

        '&.pod': {
            backgroundColor: theme.palette.containee.pod,
            color: theme.palette.getContrastText(theme.palette.containee.pod),
        },
    }
})

const GroupHeader = styled(ListSubheader)(({ theme }) => ({
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    lineHeight: 'normal',
    paddingTop: theme.spacing(1),
    paddingBottom: theme.spacing(1),
    ...theme.typography.subtitle2,
    color: theme.palette.text.secondary,
    // not sticky, so let the background of the pane or card show through.
    backgroundColor: 'transparent',

    '& .MuiSvgIcon-root': {
        fontSize: '1.25rem',
    },
    '& .name': {
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
    },
}))

const SectionHeader = styled(ListItemButton)(({ theme }) => ({
    gap: theme.spacing(1),
    paddingTop: theme.spacing(1),
    paddingBottom: theme.spacing(1),
    paddingLeft: theme.spacing(1),
    ...theme.typography.subtitle2,

    '& .MuiSvgIcon-root': {
        fontSize: '1.25rem',
        color: theme.palette.text.secondary,
    },
    '& .chevron': {
        transition: theme.transitions.create('transform', {
            duration: theme.transitions.duration.shortest,
        }),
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
    processes: 'Processes',
    bindmounts: 'Bind Mounts',
}

const sectionIcons: Record<NavigatorSectionKind, ComponentType<SvgIconProps>> = {
    host: InitialIcon,
    projects: ComposerProjectIcon,
    pods: K8sPodIcon,
    containers: ContainerIcon,
    processes: CommandLineIcon,
    bindmounts: NetnsIcon,
}

const entryHasContainee = (entry: ContaineeEntry, name: string) =>
    entry.members.some(containee => containee.name === name)

const hasContainee = (section: NavigatorSection, name: string) =>
    section.entries.some(entry => entry.kind === 'containee'
        ? entryHasContainee(entry, name)
        : entry.entries.some(member => entryHasContainee(member, name)))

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
 * projects and apps, Kubernetes pods, standalone containers, processes, and
 * bind mounts. Inside the sections, the containees are in the same order as
 * the wiring and details views show them, grouped by projects and Kubernetes
 * namespaces. Same-named stand-alone processes attached to the same network
 * namespace share a single entry, such as "bash ×3". The collapsed sections
 * are remembered; while filtering, as well as for the containee of the
 * current view, collapsed sections temporarily expand.
 *
 * The containee names are adorned by their containee type icons. The icons
 * indicate the containee states by their background color. In views of a
 * single network namespace, the navigator highlights the containee of the
 * current view.
 *
 * When filtering out empty network namespaces is specified, then the navigator
 * will not show any containees of such empty network namespaces.
 */
export const ContaineeNavigator = ({ allnetns, filterEmpty, filter, nolink, onNavigate, pathname }: ContaineeNavigatorProps) => {

    const domIdBase = useContextualId('')

    const { base: view, detail: current } = viewSegments(pathname ?? '')
    const inDetails = !!current

    const sections = useMemo(
        () => containeeNavigatorSections(allnetns, filterEmpty, filter),
        [allnetns, filterEmpty, filter])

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

    const containeeItem = ({ members }: ContaineeEntry, grouped: boolean = false) => {
        const containee = members[0]
        const processes = isProcessGroup(members) ? members : undefined
        const CeeIcon = ContaineeIcon(containee)
        const netns = isPod(containee) ? containee.containers[0].netns : containee.netns
        const path = view && !nolink ? (inDetails ?
            `/${view}/${encodeURIComponent(containee.name)}` :
            `/${view}#${domIdBase + netnsId(netns)}`)
            : (nolink ? undefined : '.')
        const name = processes ? `${processContaineeName(processes[0])} ×${processes.length}`
            : isPod(containee) && grouped ? podNamespaceAndName(containee, true)[1]
                : isPod(containee) ? podNamespaceAndName(containee)[1]
                    : isBusybox(containee) ? containeeDisplayName(containee)
                        : containee.name
        const privileged = isPrivilegedContainer(containee)
            ? <PrivilegedIcon />
            : isElevatedContainer(containee) ? <ElevatedIcon /> : ''
        const isCurrent = inDetails && members.some(member => member.name === current)

        return <ListItem key={`${netns.netnsid}${containee.name}`} disablePadding>
            <Tooltip
                placement="right"
                title={processes
                    ? <>{name}<br />{processGroupDescription(processes)}<ProcessGroupList processes={processes} /></>
                    : <>{containeeFullName(containee)}<br />{containeeDescription(containee)}</>}
            >
                <ContaineeItem
                    dense
                    to={path || ''}
                    component={RouterLink}
                    selected={isCurrent}
                    aria-current={isCurrent ? 'page' : undefined}
                    onClick={onNavigate}
                    className={clsx(
                        grouped && 'grouped',
                        (isPrivilegedContainer(containee) && 'privileged') ||
                        (isElevatedContainer(containee) && 'elevated'),
                    )}
                >
                    <ListItemAvatar>
                        <StatefulAvatar
                            className={clsx(
                                containeeState(containee),
                                isPod(containee) && 'pod',
                            )}
                        ><CeeIcon /></StatefulAvatar>
                    </ListItemAvatar>
                    {privileged}
                    <IxTypography className="name" format="body-paragraph">{name}</IxTypography>
                </ContaineeItem>
            </Tooltip>
        </ListItem>
    }

    const groupItem = (entry: GroupEntry) =>
        <ListItem key={entry.key} disablePadding sx={{ display: 'block' }}>
            <List dense disablePadding aria-label={entry.name}>
                <GroupHeader disableSticky>
                    {groupIcon(entry)}
                    <span className="name">{entry.kind === 'podnamespace' ? `${entry.name}/` : entry.name}</span>
                </GroupHeader>
                {entry.entries.map(member => containeeItem(member, true))}
            </List>
        </ListItem>

    return <List ref={listRef} dense disablePadding aria-label="containees">
        {sections.map(section => {
            const SectionIcon = sectionIcons[section.kind]
            const label = sectionLabels[section.kind]
            const expanded = isExpanded(section.kind)
            const id = `${sectionId}-${section.kind}`
            return <ListItem key={section.kind} disablePadding sx={{ display: 'block' }}>
                <SectionHeader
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
                    {/* indent the section's entries to line up with the
                        section's type icon after the chevron. */}
                    <List id={id} dense disablePadding aria-label={label} sx={{ pl: 2.5 }}>
                        {section.entries.map(entry => entry.kind === 'containee'
                            ? containeeItem(entry)
                            : groupItem(entry))}
                    </List>
                </Collapse>
            </ListItem>
        })}
    </List>
}
