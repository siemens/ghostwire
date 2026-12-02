// (c) Siemens AG 2023
//
// SPDX-License-Identifier: MIT

import { styled } from '@mui/material'

import { type PrimitiveContainee, type NetworkNamespace, sortContaineesByName, containeesOfNetns, isPod, type Containee, groupContainees } from '../../models/gw'
import { ContaineeBadge } from '../containeebadge'


// default maximum number of containee badges to show when the limit property
// of the NamespaceContainees component is left unspecified.
const defaultBadgeLimit = 3

const Containees = styled('span')(({ theme }) => ({
    verticalAlign: 'top',
    marginLeft: theme.spacing(1),

    '& .separator': {
        color: theme.palette.text.disabled,
        fontSize: '90%',
        paddingLeft: '0.2em',
        paddingRight: '0.2em',
    }
}))


export interface NamespaceContaineesProps {
    /** 
     * network namespace object with information about the containees attached
     * to the namespace, such as containers, stand-alone processes and
     * bind-mounts. 
     */
    netns: NetworkNamespace
    /** maximum number of containees shown. */
    limit?: number
    /**
     * callback triggering when the user wants to navigate to one of the
     * containees of a network interface.
     */
    onNavigation?: (containee: PrimitiveContainee) => void
}

/**
 * Component `NamespaceContainees` renders the set of boxed entity badges
 * (`ContaineeBadge`s) for the given network namespace. In case there are
 * multiple containees inside the same namespace, this component limits the
 * number of badges shown. This avoiding "container snakes" on systems with
 * busy (host) network namespaces, such as certain Kubernetes configurations
 * with lots of system containers.
 *
 * Please note that the containee (badges) are always rendered as buttons, and
 * that same-named stand-alone processes render as single badges.
 */
export const NamespaceContainees = ({ netns, limit, onNavigation }: NamespaceContaineesProps) => {
    const groups = groupContainees(containeesOfNetns(netns).sort(sortContaineesByName))
    const shownGroups = groups.slice(0, limit || defaultBadgeLimit)

    // Did we need to cut the list of boxed entities short? Then later show the
    // usual ellipsis indication when rendering the badge list...
    const optionalEllipsis = (groups.length > shownGroups.length &&
        <span className="separator">…</span>) || ''

    // trigger the callback for navigating to a specific containee.
    const handleBadgeClick = (containee: PrimitiveContainee) => {
        if (onNavigation) {
            onNavigation(containee)
        }
    }

    return (
        <Containees>
            {shownGroups.map((members, idx) => (
                <span
                    key={`${isPod(members[0]) ? members[0].containers[0].netns : members[0].netns}-${members[0].name}`}
                >
                    {idx > 0 && <span className="separator">+</span>}
                    <ContaineeBadge
                        key={members[0].name}
                        containee={members[0]}
                        members={members}
                        button
                        onClick={handleBadgeClick as (_: Containee) => void}
                    />
                </span>))}{optionalEllipsis}
        </Containees>
    )
}
