// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import type { JSX } from 'react'

import styled from '@emotion/styled'
import { AppProjectIcon } from '../../icons/groups/AppProject'
import { ComposerProjectIcon } from '../../icons/groups/ComposerProject'
import { ProcessDetails } from "../procdetails"
import { useEnclosingProject } from '../projectcard'
import { type PrimitiveContainee, containeeDisplayName, isContainer, ProjectFlavors } from "../../models/gw"
import { ContaineeTypeIcon } from "../../utils/containeetypeicon"

const Details = styled('span')(({ theme }) => ({
    whiteSpace: 'nowrap',

    '& .svgicon': {
        marginRight: '0.1em',
        verticalAlign: 'baseline',
        position: 'relative',
        top: '0.2ex',
        color: theme.palette.text.disabled,
    },
    // Unlike the other icons, app icons have no inset in their view box, and
    // their solid shapes need more room in order to not crowd their neighbors.
    '& .svgicon.appicon': {
        marginLeft: '0.1em',
        marginRight: '0.25em',
    },
}))

const DetailsOfProcess = styled('span')(() => ({
    display: 'inline-block',
    whiteSpace: 'nowrap',
}))


export interface ProcessInfoProps {
    /** command line of the process using the port. */
    cmdline: string[]
    /** the containee this process belongs to, if known. */
    containee?: PrimitiveContainee
    /** PID of process using the port. */
    pid: number
}

/**
 * Renders a process, together with its group (pod, ...) and container
 * information, if any.
 */
export const ProcessInfo = ({ cmdline, containee, pid }: ProcessInfoProps) => {
    const info: (string | JSX.Element | (string | JSX.Element)[])[] = []
    const enclosingProject = useEnclosingProject()

    // Good gracious! That took a long time to figure out that this seemingly
    // function is a source of non-unique keys, grmpf. Adding keys to each and
    // every array item finally silences the warnings.

    if (containee) {
        if (isContainer(containee)) {
            if (containee.project && containee.project.name !== enclosingProject?.name) {
                const ProjectIcon = containee.project.flavor === ProjectFlavors.IEAPP
                    ? AppProjectIcon : ComposerProjectIcon
                info.push([<ProjectIcon key="project" fontSize="inherit" />, containee.project.name])
            }
            if (containee.pod) {
                // This is a "pot'ed" container...
                info.push([<ContaineeTypeIcon key="pod" containee={containee.pod} fontSize="inherit" />, containee.pod.name])
            }
        }
        // Add the container details...
        info.push([<ContaineeTypeIcon key="containee" containee={containee} fontSize="inherit" />, containeeDisplayName(containee)])
    }
    // And finally: the process details ... cmdline and PID.
    info.push(
        <DetailsOfProcess key="process"><ProcessDetails cmdline={cmdline} pid={pid} /></DetailsOfProcess>
    )
    // Finally return the detail elements, separated by commas; and no, we can't
    // use Array.join() here, as we face JSX elements.
    return <Details>
        {info.reduce((list, element, index) => {
            if (index) {
                list.push(<span key={index}> · </span>)
            }
            list.push(element)
            return list
        }, [] as (string | JSX.Element | (string | JSX.Element)[])[]).flat()}
    </Details>

} 