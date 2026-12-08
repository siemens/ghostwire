// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React from 'react'
import clsx from 'clsx'

import { Card, CardContent, CardHeader, getLuminance, styled, type Theme, useTheme } from '@mui/material'
import { Tooltip } from '../tooltip'
import { Avatar } from '../avatar'

import AppProjectIcon from '../../icons/groups/AppProject'
import ComposerProjectIcon from '../../icons/groups/ComposerProject'

import { ContainerFlavors, GHOSTWIRE_LABEL_ROOT, type Project, projectDescription } from '../../models/gw'
import { useImageLuminance } from '../../hooks/imageluminance'

import { ProjectContext } from './context'


// Minimum contrast ratio between an app icon and its avatar background; see
// also WCAG 2.x "non-text contrast".
const MIN_ICON_CONTRAST = 3

/**
 * Returns true if the specified icon luminance doesn't sufficiently contrast
 * with the theme's default background.
 */
const hasLowIconContrast = (theme: Theme, iconLuminance: number | undefined) => {
    if (iconLuminance === undefined) {
        return false
    }
    const bgLuminance = getLuminance(theme.palette.background.default)
    const contrast = (Math.max(iconLuminance, bgLuminance) + 0.05)
        / (Math.min(iconLuminance, bgLuminance) + 0.05)
    return contrast < MIN_ICON_CONTRAST
}


const ProjCard = styled(Card)(({ theme }) => ({
    backgroundColor: theme.palette.background.default,
    borderStyle: 'dashed',
    borderWidth: 2,

    '& .project-avatar': {
        backgroundColor: theme.palette.project.avatar,
        color: theme.palette.project.avataricon,
    },
    '&.flavor-ie-app .project-avatar': {
        backgroundColor: theme.palette.project.ieappavatar,
        color: theme.palette.project.ieappavataricon,
    },
    '&.flavor-ie-app .project-avatar.ieapp-icon': {
        borderColor: theme.palette.divider,
        borderWidth: 1,
        borderStyle: "solid",
        backgroundColor: theme.palette.background.default,
    },
    // App icons too dark for the dark background get a light background
    // instead, and app icons too light for the light background a dark one,
    // sufficiently contrasting with these icons.
    '&.flavor-ie-app .project-avatar.ieapp-icon.low-contrast': {
        backgroundColor: theme.palette.mode === 'dark'
            ? theme.palette.grey[300]
            : theme.palette.grey[900],
    },
    '& > .MuiCardContent-root': {
        paddingTop: 0,
        paddingBottom: theme.spacing(2),
        paddingLeft: theme.spacing(2),
        paddingRight: theme.spacing(2),
    },
    '& > .MuiCardContent-root > *': {
        margin: `${theme.spacing(2)} 0`,
    },
    '& > .MuiCardContent-root > div:first-of-type': {
        marginTop: 0,
    },
    '& > .MuiCardContent-root > div:last-of-type': {
        marginBottom: 0,
    },
}))

const AppTitle = styled("span")(()=>({
    fontStyle: "italic",
    paddingRight: "0.1em",
}))


export interface ProjectCardProps {
    /** the project. */
    project: Project
    /** children to render within the content pane. */
    children: React.ReactNode
}

/**
 * `Project` renders a (Docker) composer project group.
 *
 * Docker composer projects group sets of containers. This grouping is indicated
 * using `ProjectCard` components. The avatar icon depends on the flavor of the
 * project.
 */
const ProjectCard = ({ project, children }: ProjectCardProps) => {

    const isIEApp = project.flavor === ContainerFlavors.IEAPP
    const ProjectIcon = isIEApp ? AppProjectIcon : ComposerProjectIcon
    const iconData = (isIEApp && project.containers[0].labels[GHOSTWIRE_LABEL_ROOT+'icon']) || null
    const appTitle = project.containers[0].labels[GHOSTWIRE_LABEL_ROOT+'ieapp/title']
    const theme = useTheme()
    const lowContrast = hasLowIconContrast(theme, useImageLuminance(iconData))

    return (
        <ProjCard
            variant="outlined"
            className={clsx(project.flavor !== '' && `flavor-${project.flavor}`)}
        >
            <CardHeader
                title={<>{project.name}{appTitle ? <> (<AppTitle>{appTitle}</AppTitle>)</> : ""}</>}
                avatar={
                    <Tooltip title={projectDescription(project)}>
                        {(isIEApp && iconData)
                            ? <Avatar
                                className={clsx('project-avatar', 'ieapp-icon', lowContrast && 'low-contrast')}
                                variant="rounded"
                                src={iconData}
                            />
                            : <Avatar className="project-avatar" variant="rounded"><ProjectIcon /></Avatar>
                        }
                    </Tooltip>
                }
            />
            <CardContent>
                <ProjectContext.Provider value={project}>
                    {children}
                </ProjectContext.Provider>
            </CardContent>
        </ProjCard>
    )

}

export default ProjectCard
