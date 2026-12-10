// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React from 'react'

import { useAtom } from 'jotai'

import styled from '@emotion/styled'
import { IxTypography } from '@siemens/ix-react'

import { useDiscovery } from '../../components/discovery'
import Metadata from '../../components/metadata'
import { OpenPortTable } from '../../components/porttable'
import { showIpFamiliesAtom } from '../settings'
import { NothingDiscovered } from '../common'

import OpenHouseIcon from '../../icons/views/OpenHouse'

const OpenHouseView = styled('div')(({ theme }) => ({
    margin: theme.spacing(1),
    flex: 1,
}))

/**
 * Renders the discovered port forwardings and open ports from the host's
 * (=initial) network namespace.
 */
export const OpenHouse = React.forwardRef<HTMLDivElement, React.BaseHTMLAttributes<HTMLDivElement>>((_props, ref) => {

    const [showIpFamilies] = useAtom(showIpFamiliesAtom)

    const discovery = useDiscovery()
    const netnses = Object.values(discovery.networkNamespaces)
    const netns = netnses.filter(netns => netns.isInitial).shift()

    return (
        <OpenHouseView>
            {(netnses.length !== 0 &&
                <div ref={ref} /* so we can take a snapshot */>
                    <Metadata />
                    <IxTypography format="body-paragraph" textColor="secondary">
                        <OpenHouseIcon color="inherit" style={{ verticalAlign: 'middle' }} />&nbsp;
                        Open & Forwarding Host Ports
                    </IxTypography>
                    {netns &&
                        <OpenPortTable netns={netns} families={showIpFamilies} />
                    }
                </div>)
                || <NothingDiscovered ref={ref} />}
        </OpenHouseView>
    )
})
OpenHouse.displayName = "OpenHouse"

export default OpenHouse
