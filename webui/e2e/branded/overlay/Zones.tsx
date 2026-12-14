// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import {
    CardTray, ContaineeBadge, containeeRoute, firstContainee, type GhostwireViewProps, Link, NetnsDetailCard,
    netnsName, NifBadge, NothingDiscovered, TargetCapture, useContaineeFilter, useDiscovery, useDiscoveryExtension,
    useParams, useShowContainee,
} from 'ghostwire-ui'

import { zonesExtension } from './zonesextension'

/**
 * Shows the zones of the example discovery extension, filtered by the
 * containee filter of the navigator; at /zones/<zone>, it shows only the
 * network namespaces in that zone, together with their detail cards.
 */
export const Zones = ({ ref }: GhostwireViewProps) => {
    const discovery = useDiscovery()
    const data = useDiscoveryExtension(zonesExtension)
    const filter = useContaineeFilter()
    const showContainee = useShowContainee()
    const zone = useParams()['*'] || undefined

    if (Object.keys(discovery.networkNamespaces).length === 0) {
        return <NothingDiscovered ref={ref} />
    }
    const entries = [...(data?.zones ?? [])]
        .filter(([netns, netnsZone]) => filter.matches(netns) && (!zone || netnsZone === zone))
        .flatMap(([netns, netnsZone]) => {
            const containee = firstContainee(netns)
            return containee ? [{ netns, containee, zone: netnsZone, name: netnsName(netns) }] : []
        })
        .sort((a, b) => a.name.localeCompare(b.name))
    return <div ref={ref} style={{ margin: 16 }}>
        <h1>{zone ? `Zone ${zone}` : 'Zones'}</h1>
        {entries.length > 0
            ? <ul aria-label="zones">
                {entries.map(({ netns, containee, zone }) => {
                    const nif = Object.values(netns.nifs).find(nif => nif.name !== 'lo')
                    return <li key={netns.netnsid}>
                        <ContaineeBadge containee={containee} button onClick={showContainee} /> {zone}{' '}
                        <Link to={containeeRoute(containee, 'w')}>wiring</Link>{' '}
                        {nif && <NifBadge nif={nif} />}
                        <TargetCapture target={netns} size="small" />
                    </li>
                })}
            </ul>
            : <p>No zone information.</p>}
        {zone && <CardTray>
            {entries.map(({ netns }) => <NetnsDetailCard key={netns.netnsid} netns={netns} />)}
        </CardTray>}
    </div>
}
