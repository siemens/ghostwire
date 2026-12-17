// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import type { JSX } from 'react'
import clsx from 'clsx'

import { SvgIcon, type SvgIconProps } from '../components/svgicon'
import { ContainerFlavors, devContainerName, GHOSTWIRE_LABEL_ROOT, isBusybox, isContainer, isPod, PodFlavors, processComm, type Containee } from '../models/gw'

import { NetnsIcon } from '../icons/containees/Netns'
import { DevContainerIcon } from '../icons/containees/DevContainer'
import { DockerIcon } from '../icons/containees/Docker'
import { ContainerdIcon } from '../icons/containees/Containerd'
import { IERuntimeIcon } from '../icons/containees/IERuntime'
import { IEAppIcon } from '../icons/containees/IEApp'
import { KindIcon } from '../icons/containees/Kind'
import { PodIcon } from '../icons/containees/Pod'
import { K8sPodIcon } from '../icons/containees/K8sPod'
import { DockerManagedPluginIcon } from '../icons/containees/DockerManagedPlugin'
import { InitialIcon } from '../icons/containees/Initial'
import { PodmanIcon } from '../icons/containees/Podman'
import { CRIIcon } from '../icons/containees/CRI'
import { CommandLineIcon } from '../icons/ix/CommandLine'
import { CaptureIcon } from '../icons/Capture'


type TypeIcon = (props: SvgIconProps) => JSX.Element

const podIcons: { [flavor: string]: TypeIcon } = {
    [PodFlavors.K8SPOD]: K8sPodIcon,
}

const containerIcons: { [flavor: string]: TypeIcon } = {
    [ContainerFlavors.DOCKER]: DockerIcon,
    [ContainerFlavors.DOCKERPLUGIN]: DockerManagedPluginIcon,
    [ContainerFlavors.CONTAINERD]: ContainerdIcon,
    [ContainerFlavors.IERUNTIME]: IERuntimeIcon,
    [ContainerFlavors.IEAPP]: IEAppIcon,
    [ContainerFlavors.KIND]: KindIcon,
    [ContainerFlavors.PODMAN]: PodmanIcon,
    [ContainerFlavors.CRI]: CRIIcon,
}

const busyboxIcons: { [comm: string]: TypeIcon } = {
    ['ash']: CommandLineIcon,
    ['bash']: CommandLineIcon,
    ['csh']: CommandLineIcon,
    ['dash']: CommandLineIcon,
    ['fish']: CommandLineIcon,
    ['ksh']: CommandLineIcon,
    ['sh']: CommandLineIcon,
    ['tsh']: CommandLineIcon,
    ['zsh']: CommandLineIcon,

    ['dumpcap']: CaptureIcon,
}

export interface ContaineeTypeIconProps extends SvgIconProps {
    containee: Containee
    /** force generic IE runtime/app icons instead of app-specific icons. */
    forceStdIcon?: boolean
}

/**
 * Renders the type icon of the specified containee, based on its type and
 * flavor. IE app containers get their app-specific icon, if available and
 * unless `forceStdIcon` is set; app-specific icons additionally have the CSS
 * class "appicon". Devcontainers, including GitHub codespaces, get the
 * devcontainer icon instead of the icons of their container engines. Stand-alone processes get
 * specific icons for shells and packet capturing.
 */
export const ContaineeTypeIcon = ({ containee, forceStdIcon, className, ...props }: ContaineeTypeIconProps) => {
    const appIcon = !forceStdIcon && isContainer(containee)
        && containee.labels[GHOSTWIRE_LABEL_ROOT + 'icon']
    if (appIcon) {
        return <SvgIcon className={clsx('appicon', className)} {...props}>
            <image href={appIcon} width="24px" height="24px" />
        </SvgIcon>
    }
    const Icon = devContainerName(containee) ? DevContainerIcon
        : isPod(containee) ? podIcons[containee.flavor] ?? PodIcon
            : isContainer(containee) ? containerIcons[containee.flavor] ?? NetnsIcon
                : containee.netns?.isInitial ? InitialIcon
                    : isBusybox(containee) ? busyboxIcons[processComm(containee)] ?? NetnsIcon
                        : NetnsIcon
    return <Icon className={className} {...props} />
}
