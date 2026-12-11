// (c) Siemens AG 2023
//
// SPDX-License-Identifier: MIT

import type { Process } from './process'
import type { NetworkNamespace, NetworkNamespaces } from './netns'
import type { IpAddress } from './address'
import { GHOSTWIRE_LABEL_ROOT } from './model'
import { notDockerDefaultCaps } from '../../utils/capabilities'


/**
 * A "Containee" is "something" confined ("contained") in a particular network
 * namespace. It can be either a "primitive" containee, such as a container or a
 * stand-alone process. Or it can be a "pod" where all its grouped containers
 * share the same network namespace.
 */
export type Containee = PrimitiveContainee | Pod

/** Type guard for any containee. */
export const isContainee = (containee: unknown): containee is Containee => (
    !!containee && (
        isPod(containee as Containee)
        || isSandbox(containee as Containee)
        || isBusybox(containee as Containee)
        || isContainer(containee as Containee)
    )
)

/**
 * A "PrimitiveContainee" is an element confined ("contained") by a particular
 * (network) namespace, but not necessarily a container. "Primitive" here is
 * meant as opposed to "grouped" or "composite".
 */
export type PrimitiveContainee = Sandbox | Busybox | Container

/**
 * A "Sandbox" is "something" that is attached to a specific network namespace.
 * In its most basic form, it is just a bind-mount that keeps the referenced
 * network namespace alive. Derived interfaces then bring in further types of
 * "containees", such as Busyboxes with processes, as well as Containers.
 */
export interface Sandbox {
    /** 
     * Name of a "sandbox" which is attached to a specific network namespace.
     */
    name: string
    /** Hierarchy */
    turtleNamespace: string
    /** Network namespace the sandbox is attached to. */
    netns: NetworkNamespace
}

/**
 * Type guard for `Sandbox` containees. Returns true only if the given containee
 * is a Sandbox object, but not anything else, not even a derived type such as a
 * Busybox.
 *
 * @param containee the containee to be Sandbox-type guarded.
 */
export const isSandbox = (containee: Containee): containee is Sandbox => {
    return (containee as Sandbox).netns !== undefined
        && (containee as Busybox).ealdorman === undefined
}

/**
 * A "Busybox" is a "Sandbox", but with at least one process attached to the
 * referenced network namespace. However, a Busybox in itself isn't yet a
 * Container.
 */
export interface Busybox extends Sandbox {
    /**
     * The most senior leader process attached to this Busybox (namespace).
     * Note that there might be no ealdorman in case the container is still
     * undergoing start configuration and its initial container process hasn't
     * been started yet.
     */
    ealdorman: Process
    /** 
     * Set of topmost "leader" processes attached a busy sandbox, according to
     * the process tree. Please note that there might be no leader processes
     * during the initialization phase of a container, before its initial
     * container process starts to run.
     */
    leaders: Process[]
    /** 
     * DNS "client" settings, such as hostname (both from /etc/hostname as well
     * as per the attached UTS namespace), /etc/hosts, and some other things
     * relevant to DNS "clients". And just for the record: officially, DNS
     * clients are actually termed "stub resolvers".
     */
    dns: DNSSettings
}

/**
 * Type guard for `Busybox` containees. Returns true only if the given containee
 * is a Busybox object, but not anything else, not even a derived type such as a
 * Container.
 *
 * @param containee the containee to be Sandbox-type guarded.
 */
export const isBusybox = (containee: Containee): containee is Busybox => {
    return (containee as Busybox).ealdorman !== undefined
        && (containee as Container).engineType === undefined
}

export interface HostAddressBinding {
    name: string
    address: IpAddress
}

export interface DNSSettings {
    utsHostname: string
    etcDomainname: string
    etcHostname: string
    etcHosts: HostAddressBinding[]
    nameservers: IpAddress[]
    searchlist: string[]
}

/**
 * A "Container" is a Busybox managed by some container engine/runtime. And with
 * lots of user-space information required for the user-space "lie" that
 * containers are.
 */
export interface Container extends Busybox {
    /**
     * type of container, such as "docker", "ie-app",... Please note that the
     * flavor might deviate or be further refined from the engine type. For
     * instance, a "docker" engine type container might have the type "ie-app"
     * if it is part of an Industrial Edge application deployment.
     */
    flavor: string
    /** type of container engine/runtime, such as "docker", "containerd", ... */
    engineType: string
    /** 
     * the container's ID as opposed to its name; not every container
     * engine/runtime differentiates between the ID and name of a container; if
     * not, then id and name are the same.
     */
    id: string
    /** container state. */
    state: ContainerState
    /** discovery-related attributes for this container. */
    attrs: { [key: string]: string }
    /** container labels. */
    labels: { [key: string]: string }
    /** grouping pod, if any. */
    pod?: Pod
    /** is it the pod's sandbox? */
    sandbox?: boolean
    /** part of a project? */
    project?: Project
}

/**
 * Type guard for `Container` containees.
 *
 * @param containee the containee to be Sandbox-type guarded.
 */
export const isContainer = (containee: Containee): containee is Container => {
    return containee && (containee as Container).engineType !== undefined
}

/**
 * Returns true if the specified containee is a (Docker) privileged container.
 *
 * @param containee the containee to check for being a privileged twat.
 */
export const isPrivilegedContainer = (containee: Containee): boolean => {
    return isContainer(containee)
        && (GHOSTWIRE_LABEL_ROOT + 'container/privileged' in containee.labels)
}

/**
 * Returns true if the specified containee is a container with "elevated"
 * bounded capabilities beyond the Docker default set of capabilities.
 *
 * @param containee the containee to check for being a privileged twat.
 */
export const isElevatedContainer = (containee: Containee): boolean => {
    return isContainer(containee)
        && !!containee.ealdorman && notDockerDefaultCaps(containee.ealdorman.capbnd)
}

export const ContaineeTypes = {
    /** bind-mounted Sandbox */
    BINDMOUNT: 'bindmount',
    /** stand-alone (un-containerized) process Busybox */
    PROCESS: 'proc', // sic!

    /** Docker engine */
    DOCKER: "docker",
    /** containerd engine */
    CONTAINERD: "containerd",
} as const

export type ContaineeTypes = (typeof ContaineeTypes)[keyof typeof ContaineeTypes]

// Not identical to the decorator type and flavor definition, so take care. This
// has some Ghostwire v1 legacy...
export const ContainerFlavors = {
    DOCKER: 'docker',
    DOCKERPLUGIN: 'dockerplugin',
    CONTAINERD: 'containerd',
    IERUNTIME: 'ie-runtime',
    IEAPP: 'ie-app',
    KIND: 'kind',
    PODMAN: 'podman',
    CRI: 'CRI',
} as const

export type ContainerFlavors = (typeof ContainerFlavors)[keyof typeof ContainerFlavors]

/**
 * Returns the type of container (engine type), ContaineeTypes.PROCESS, or
 * ContaineeTypes.BINDMOUNT.
 *
 * @param box containee object
 */
export const containeeType = (containee: PrimitiveContainee) => {
    // Type guards to our rescue... ;)
    return (isContainer(containee) && containee.engineType)
        || (isBusybox(containee) && ContaineeTypes.PROCESS)
        || ContaineeTypes.BINDMOUNT
}

/**
 * Returns the sort precedence of a containee by its kind: pods and containers
 * first, then stand-alone processes, and finally bind-mounts.
 */
const containeeKindRank = (containee: Containee) =>
    isPod(containee) || isContainer(containee) ? 0
        : isBusybox(containee) ? 1
            : 2

/**
 * Sort function ordering containees first by their kind (containers and pods,
 * processes, bind-mounts), then by their names, yet ensuring that the
 * "init(1)" entity will always be first. Even if it's systemd.
 * 
 * Turtle namespaces are taken into account for sorting order.
 * 
 * @param containeeA a containee object
 * @param containeeB another containee object
 */
export const sortContaineesByName = (containeeA: Containee, containeeB: Containee) => {
    const aIsInit = isBusybox(containeeA) && containeeA.ealdorman.pid === 1
    const bIsInit = isBusybox(containeeB) && containeeB.ealdorman.pid === 1
    if (aIsInit !== bIsInit) {
        return aIsInit ? -1 : 1
    }
    const rankDiff = containeeKindRank(containeeA) - containeeKindRank(containeeB)
    if (rankDiff !== 0) {
        return rankDiff
    }
    if (isBusybox(containeeA) && isBusybox(containeeB)) {
        return processContaineeName(containeeA).localeCompare(processContaineeName(containeeB))
            || containeeA.ealdorman.pid - containeeB.ealdorman.pid
    }
    return `${isContainer(containeeA) ? containeeA.turtleNamespace : ''}:${containeeA.name}`
        .localeCompare(`${isContainer(containeeB) ? containeeB.turtleNamespace : ''}:${containeeB.name}`)
}

/**
 * Returns a sufficiently unique and stable key string, to be used for
 * identifying React components.
 * 
 * @param containee containee object
 */
export const containeeKey = (containee: Containee) => {
    return isPod(containee) ? `${containee.name}`
        : `${containee.turtleNamespace}:${containee.name}`
}

export const ContainerState = {
  Exited: 0,
  Running: 1,
  Paused: 2,
  Restarted: 3,
} as const

export type ContainerState = (typeof ContainerState)[keyof typeof ContainerState]

// containerState converts a textual container state, such as "running" or
// "paused" into its corresponding enumeration value.
export const containerState = (cs: string) => {
    switch (cs) {
        case "exited":
            return ContainerState.Exited
        case "running":
            return ContainerState.Running
        case "pausing":
        case "paused":
            return ContainerState.Paused
        case "restarted":
            return ContainerState.Restarted
    }
    return ContainerState.Running
}

const containerStateStrings = {
    [ContainerState.Exited]: "exited",
    [ContainerState.Running]: "running",
    [ContainerState.Paused]: "paused",
    [ContainerState.Restarted]: "restarted",
}

export const containerStateString = (cs: ContainerState) => containerStateStrings[cs]

// The container type description map only needs entries for container flavors
// which cannot be covered generically.
const containerFlavorDescriptions: { [key: string]: string } = {
    [ContainerFlavors.DOCKERPLUGIN]: 'Managed Docker Plugin',
    [ContainerFlavors.IERUNTIME]: 'Industrial Edge Runtime',
    [ContainerFlavors.IEAPP]: 'Industrial Edge App',
    [ContainerFlavors.KIND]: 'KinD Kuhbernetes node',
    [ContainerFlavors.CRI]: 'k8s CRI-API',
    [ContainerFlavors.PODMAN]: 'Podman',
}

export const PodFlavors = {
    K8SPOD: 'pod',
} as const

export type PodFlavors = (typeof PodFlavors)[keyof typeof PodFlavors]

const podFlavorDescriptions: { [key: string]: string } = {
    [PodFlavors.K8SPOD]: 'Kuhbernetes pod',
}

/**
 * Returns a short textual description of a containee based on its type or
 * container flavor, suitable for use in tooltips, et cetera.
 * 
 * @param containee containee object
 */
export const containeeDescription = (containee: Containee) => {
    if (!containee) {
        return '???' // ...always play safe.
    }
    if (isPod(containee)) {
        return podFlavorDescriptions[containee.flavor]
            || `${containee.flavor.charAt(0).toUpperCase()}${containee.flavor.slice(1)} pod`
    }
    if (!isContainer(containee)) {
        return isBusybox(containee) ?
            (containee.ealdorman.pid === 1 ?
                'the initial system process with PID 1'
                : 'running stand-alone process')
            : 'bind-mounted network namespace'
    }
    // It's a ... container!
    const flavor = containerFlavorDescriptions[containee.flavor]
        || (containee.flavor.charAt(0) + containee.flavor.slice(1))
    const privileged = isPrivilegedContainer(containee) ? 'privileged ' : ''
    const elevated = !privileged && isElevatedContainer(containee) ? ' with additional non-default capabilities' : ''
    const kind = isCodespace(containee) ? 'GitHub codespace'
        : devContainerName(containee) ? 'devcontainer' : 'container'
    return `${containerStateString(containee.state)} ${privileged}${flavor} ${kind}${elevated}`
}

/**
 * Returns the state of a container, or '' if the given containee is a
 * bind-mount. Thus, stand-alone processes as well as pods will always be
 * considered to be in the running state.
 *
 * @param containee containee object
 */
export const containeeState = (containee: Containee) => {
    if (isContainer(containee)) {
        return containerStateString(containee.state)
    }
    return isBusybox(containee) ?
        containerStateString(ContainerState.Running) : ''
}

/**
 * Returns the "display name" of a containee: this is the name of a sandbox,
 * but in case of containers this isn't always the container name as reported
 * by the responsible container engine. For CRI-managed containers this is the
 * name as set via CRI, not the container ID (name). For stand-alone processes
 * this is the process name (see `processContaineeName`) with the PID appended.
 *
 * @param containee containee object
 */
export const containeeDisplayName = (containee: Containee) => {
    if (isBusybox(containee)) {
        const name = processContaineeName(containee)
        return name === processComm(containee) ? containee.name
            : `${name}(${containee.ealdorman.pid})`
    }
    if (!isContainer(containee)) {
        return containee.name
    }
    return containee.labels['io.kubernetes.container.name'] || containee.name
}

/**
 * label of devcontainers with the name of their local workspace folder, as set
 * by the lxkns devcontainer decorator.
 */
export const DEVCONTAINER_NAME_LABEL = 'lxkns.devcontainer.name'

/**
 * label of GitHub codespaces with their codespace name, as set by the lxkns
 * devcontainer decorator.
 */
export const CODESPACE_NAME_LABEL = 'lxkns.codespace.name'

/**
 * Returns the name of a devcontainer or GitHub codespace; otherwise, returns
 * undefined. The name of a devcontainer is the name of its local workspace
 * folder.
 *
 * @param containee containee object
 */
export const devContainerName = (containee: Containee): string | undefined =>
    (isContainer(containee)
        && (containee.labels[CODESPACE_NAME_LABEL] || containee.labels[DEVCONTAINER_NAME_LABEL]))
    || undefined

/**
 * Returns true if the containee is a GitHub codespace.
 *
 * @param containee containee object
 */
export const isCodespace = (containee: Containee) =>
    isContainer(containee) && !!containee.labels[CODESPACE_NAME_LABEL]

/**
 * Returns the command name ("comm") of the leader process of a stand-alone
 * process containee, without the "(PID)" suffix of the containee name.
 *
 * @param busybox stand-alone process containee object
 */
export const processComm = (busybox: Busybox) => {
    const suffix = `(${busybox.ealdorman.pid})`
    return busybox.name.endsWith(suffix)
        ? busybox.name.slice(0, -suffix.length).trimEnd()
        : busybox.name
}

/**
 * Returns the name of a process, based on its command name ("comm") and its
 * program name, that is, the base name of its first command line argument
 * without the leading "-" of login shells. Shows only a single name when the
 * command and program names are the same, or when one name contains the
 * other, such as a command name truncated by the kernel to 15 characters; then
 * the longer name. Otherwise, returns "program: command", such as
 * "node: MainThread". Processes that rewrote their command lines to show a
 * title, such as "nginx: worker process", are named by their titles, but
 * without any arguments: a title ends before its first option, path, or
 * repetition of the program name. For instance, "nginx: master process nginx
 * -g daemon off;" becomes "nginx: master process", and "sshd: /usr/sbin/sshd
 * -D" just "sshd".
 *
 * @param comm command name of the process.
 * @param cmdline command line of the process.
 */
export const processName = (comm: string, cmdline: string[]) => {
    const argv0 = cmdline[0] ?? ''
    if (argv0.endsWith(':')) {
        const program = argv0.slice(0, -1)
        const words = cmdline.slice(1).filter(word => word)
        const end = words.findIndex(word =>
            word.startsWith('-') || word.includes('/') || word === program)
        const title = (end < 0 ? words : words.slice(0, end)).join(' ')
        return title ? `${program}: ${title}` : program
    }
    const program = argv0.slice(argv0.lastIndexOf('/') + 1).replace(/^-/, '')
    if (!program || comm.includes(program)) {
        return comm
    }
    if (program.includes(comm)) {
        return program
    }
    return `${program}: ${comm}`
}

/**
 * Returns the process name of a stand-alone process containee (see
 * `processName`), without the PID. The initial process with PID 1 always
 * keeps its command name, such as "systemd" instead of "init: systemd".
 *
 * @param busybox stand-alone process containee object
 */
export const processContaineeName = (busybox: Busybox) =>
    busybox.ealdorman.pid === 1 || !busybox.ealdorman.cmdline
        ? processComm(busybox)
        : processName(processComm(busybox), busybox.ealdorman.cmdline)

/**
 * Returns the containees in groups: stand-alone processes with the same process
 * name (see `processContaineeName`) that are attached to the same network
 * namespace form a single group, while all other containees form groups of
 * their own. The groups are in the order of their first members.
 *
 * @param containees list of containees
 */
export const groupContainees = (containees: Containee[]): Containee[][] => {
    const groups: Containee[][] = []
    const processGroups = new Map<string, Containee[]>()
    containees.forEach(containee => {
        if (!isBusybox(containee)) {
            groups.push([containee])
            return
        }
        const key = `${containee.netns.netnsid}:${processContaineeName(containee)}`
        const group = processGroups.get(key)
        if (group) {
            group.push(containee)
            return
        }
        const newGroup = [containee]
        processGroups.set(key, newGroup)
        groups.push(newGroup)
    })
    return groups
}

/**
 * Returns true if the specified containees are a group of more than one
 * same-named stand-alone processes, such as returned by `groupContainees`.
 *
 * @param containees optional list of containees
 */
export const isProcessGroup = (containees?: Containee[]): containees is Busybox[] =>
    !!containees && containees.length > 1 && containees.every(isBusybox)

/**
 * Returns a short textual description of a group of stand-alone processes,
 * suitable for use in tooltips, et cetera.
 *
 * @param processes list of stand-alone process containees
 */
export const processGroupDescription = (processes: Busybox[]) =>
    `${processes.length} running stand-alone processes`

/**
 * A "Pod" is a group of containers, all sharing the same network namespace. The
 * term "pod" here refers to the general concept, not a particular flavor such
 * as Kubernetes pods.
 *
 * **Note:** nothing prevents multiple pods sharing the same network namespace,
 * as can be seen from Kubernetes-in-Docker ("KinD").
 */
export interface Pod {
    /** name of pod. */
    name: string
    /** pod flavor. */
    flavor: string
    /** tightly grouped containers. */
    containers: Container[]
}

export const isPod = (containee: Containee): containee is Pod => (
    (containee as Pod).containers !== undefined
)

/**
 * Returns true if containee is a container that is part of a Kubernetes pod,
 * false otherwise.
 *
 * @param containee containee object
 * @returns true if containee is a container that is part of a Kubernetes pod.
 */
export const isPodContainer = (containee: Containee) => (
    isContainer(containee) && containee.pod !== undefined
)

/**
 * A "Project" is a group of containers all belonging the same (Docker) composer
 * group. Please note that
 */
export interface Project {
    /** project name. */
    name: string
    /** project flavor. */
    flavor: string
    /** 
     * losely "composed" containers, which might even be in other shared network
     * namespaces.
     */
    containers: Container[]
    /** network namespaces used by the composed containers. */
    netnses: NetworkNamespaces
}

export type NetworkNamespaceOrProject = NetworkNamespace | Project

/**
 * Returns true if project is a project (and not a network namespace).
 * 
 * @param project project object.
 * @returns true if project is a project.
 */
export const isProject = (project: NetworkNamespaceOrProject): project is Project => (
    // didn't we told you that namespaces do not have names???
    (project as Project).name !== undefined
)

export const ProjectFlavors = {
    COMPOSER: ContainerFlavors.DOCKER,
    IEAPP: ContainerFlavors.IEAPP,
} as const

export type ProjectFlavors = (typeof ProjectFlavors)[keyof typeof ProjectFlavors]

const projectFlavorDescriptions: { [key: string]: string } = {
    [ProjectFlavors.COMPOSER]: 'Docker composer project',
    [ProjectFlavors.IEAPP]: 'Industrial Edge app project',
}

/**
 * Returns a description of the type of project specified, or an empty
 * description if not known.
 * 
 * @param project project object.
 * @returns descriptive text.
 */
export const projectDescription = (project: Project) => {
    if (!project) {
        return '???'
    }
    return projectFlavorDescriptions[project.flavor] || `${project.flavor} project`
}

/**
 * Returns the name of the (Docker) composer project the containee belongs to,
 * if any, or "".
 * 
 * @param containee containee object
 * @returns name of (Docker) composer project, if any, or "".
 */
export const inProject = (containee: Containee) => (
    (containee && isContainer(containee)
        && containee.labels && containee.labels['com.docker.compose.project'])
    || ""
)

/**
 * Returns almost all containees, except for containers that are part of pods.
 *
 * @param netns network namespace object
 */
export const containeesOfNetns = (netns: NetworkNamespace) => (
    (netns.pods as Containee[])
        .concat(netns.containers
            .filter(containee => !isPodContainer(containee)))
)

/**
 * Returns the full name of a containee, as shown on containee badges and in
 * tooltips; unlike `containeeDisplayName`, the full name of a container or pod
 * isn't its CRI name, but its engine name.
 *
 * - stand-alone processes: the process name with the PID, such as
 *   "node: MainThread(1395)" or "bash(2203)", see `containeeDisplayName`.
 * - containers and pods: the name prefixed by the turtle namespace in
 *   brackets in case of containers managed by a container engine inside
 *   another container, such as the pod
 *   "[kindlymock-control-plane]:kube-system/coredns-f9fd979d6-bz2tc" inside a
 *   KinD node container, otherwise just the name. Devcontainers and GitHub
 *   codespaces are additionally prefixed by their devcontainer name in
 *   guillemets, such as "«ghostwire» nostalgic_shannon".
 * - bind mounts: the bind-mount path(s).
 *
 * @param containee containee object
 */
export const containeeFullName = (containee: Containee) => {
    if (isBusybox(containee)) {
        return containeeDisplayName(containee)
    }
    // Pods do not have a turtle namespace, only their pod'ed containers have,
    // so we go for the first container in a pod.
    const turtleNamespace =
        (isPod(containee) && containee.containers[0].turtleNamespace)
        || (isContainer(containee) && containee.turtleNamespace)
    const name = turtleNamespace ? `[${turtleNamespace}]:${containee.name}` : containee.name
    const devName = devContainerName(containee)
    return devName ? `«${devName}» ${name}` : name
}
