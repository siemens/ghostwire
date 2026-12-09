// (c) Siemens AG 2023
//
// SPDX-License-Identifier: MIT

import React from 'react'

import { useAtom } from 'jotai'

import InfoIcon from '../../icons/ix/Info'
import { styled } from '@mui/material'
import { IxTypography } from '@siemens/ix-react'

import { useDiscovery } from '../../components/discovery'
import { Ghost } from '../../components/ghost'
import RefreshButton from '../../components/refreshbutton'
import Metadata from '../../components/metadata'
import { OpenPortTable } from '../../components/openporttable/OpenPortTable'
import { showIpFamiliesAtom } from '../settings'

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
                || (<Ghost m={1}>
                    <div ref={ref}>
                        <IxTypography format="body-paragraph" textColor="secondary">
                            <InfoIcon color="inherit" style={{ verticalAlign: 'middle' }} />&nbsp;
                            nothing discovered yet, please refresh <RefreshButton />
                        </IxTypography>
                    </div>
                </Ghost>)}
        </OpenHouseView>
    )
})
OpenHouse.displayName = "OpenHouse"

export default OpenHouse
