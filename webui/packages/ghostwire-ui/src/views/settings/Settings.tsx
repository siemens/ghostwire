// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import type { ReactNode } from 'react'
import { useAtom, useSetAtom } from 'jotai'

import { IxLayoutAuto, IxTypography } from '@siemens/ix-react'

import { AddressFamily } from '../../models/gw'
import { CutoffSelector } from '../../components/cutoffselector'
import {
    THEME_DARK, THEME_LIGHT, THEME_USERPREF, themeAtom,
    containeesCutoffAtom, forwardedPortsCutoffAtom, neighborhoodCutoffAtom,
    nifsCutoffAtom, portsCutoffAtom, routesCutoffAtom,
    showEmptyNetnsAtom, showIEAppIconsAtom, showIpFamiliesAtom, showIpv4Atom,
    showIpv6Atom, showLoopbackAtom, showMACAtom, showMultiBroadcastRoutesAtom,
    showNamespaceIdsAtom, showSandboxesAtom,
} from './atoms'
import { RadioField, ToggleField } from './fields'
import { type SettingsSection, settingsSections } from './sections'

const IPV4 = [AddressFamily.IPv4].toString()
const IPV4_IPV6 = [AddressFamily.IPv4, AddressFamily.IPv6].toString()
const IPV6 = [AddressFamily.IPv6].toString()


export interface SettingsProps {
    /**
     * optionally renders only the specified section, without its title;
     * otherwise, renders all sections with their titles.
     */
    section?: SettingsSection
}

/**
 * Renders the "settings" page (view) of the Ghostwire client browser app,
 * using Siemens iX form fields.
 */
export const Settings = ({ section }: SettingsProps) => {
    const [theme, setTheme] = useAtom(themeAtom)
    const [showIpFamilies] = useAtom(showIpFamiliesAtom)
    const setIpv4 = useSetAtom(showIpv4Atom)
    const setIpv6 = useSetAtom(showIpv6Atom)

    // The IP address families to show are a single choice, so that it is
    // impossible to show no family at all; each choice maps onto the
    // individual IPv4 and IPv6 settings.
    const handleFamilyChange = (value: string) => {
        const families = value.split(',').map(fam => parseInt(fam, 10))
        setIpv4(families.includes(AddressFamily.IPv4))
        setIpv6(families.includes(AddressFamily.IPv6))
    }

    const sectionContents: Record<SettingsSection, ReactNode> = {
        appearance: <>
            <RadioField
                label="Theme"
                helperText="user preference follows the light or dark preference of your browser or operating system"
                value={theme.toString()}
                options={[
                    { value: THEME_USERPREF.toString(), label: 'user preference' },
                    { value: THEME_LIGHT.toString(), label: 'light' },
                    { value: THEME_DARK.toString(), label: 'dark' },
                ]}
                row
                onChange={(value) => setTheme(Number(value))}
            />
        </>,
        network: <>
            <RadioField
                label="IP address families"
                value={showIpFamilies.toString()}
                options={[
                    { value: IPV4, label: 'IPv4 only' },
                    { value: IPV4_IPV6, label: 'IPv4 and IPv6' },
                    { value: IPV6, label: 'IPv6 only' },
                ]}
                row
                onChange={handleFamilyChange}
            />
            <ToggleField
                atom={showMultiBroadcastRoutesAtom}
                label="Multicast and broadcast routes"
            />
        </>,
        datalink: <>
            <ToggleField
                atom={showEmptyNetnsAtom}
                label="Isolated network namespaces"
                helperText='non-container network namespaces with only a "lo" network interface'
            />
            <ToggleField
                atom={showLoopbackAtom}
                label='"lo" network interfaces'
            />
            <ToggleField
                atom={showMACAtom}
                label="MAC addresses"
                helperText="00:00:00:00:00:00 MAC addresses are always hidden"
            />
        </>,
        containees: <>
            <ToggleField
                atom={showSandboxesAtom}
                label="Sandbox containers"
                helperText="containers created by container engines to share a network namespace among the containers of a pod"
            />
            <ToggleField
                atom={showNamespaceIdsAtom}
                label="Namespace identifiers"
                helperText="Linux kernel identifiers of network and PID namespaces"
            />
        </>,
        expansion: <>
            <CutoffSelector atom={containeesCutoffAtom} element="containee" label="Containees" />
            <CutoffSelector atom={neighborhoodCutoffAtom} element="service" label="Neighborhood services" />
            <CutoffSelector atom={forwardedPortsCutoffAtom} element="port" label="Forwarded transport ports" />
            <CutoffSelector atom={portsCutoffAtom} element="port" label="Transport ports" />
            <CutoffSelector atom={routesCutoffAtom} element="route" label="Routes" />
            <CutoffSelector atom={nifsCutoffAtom} element="interface" label="Network interfaces" />
        </>,
        industrialedge: <>
            <ToggleField
                atom={showIEAppIconsAtom}
                label="IE app icons and titles"
                helperText="experimental: queries the Industrial Edge device for the app icons and titles"
            />
        </>,
    }

    return (
        <div style={{ paddingBlock: 'var(--si-sys-sizing-spacing-y-60, 16px)' }}>
            {settingsSections
                .filter(({ key }) => !section || key === section)
                .map(({ key, title }) =>
                    <section key={key} aria-label={title}>
                        {!section &&
                            <IxTypography format="h4" style={{ marginBlock: 'var(--si-sys-sizing-spacing-y-60, 16px)' }}>
                                {title}
                            </IxTypography>}
                        <IxLayoutAuto>
                            {sectionContents[key]}
                        </IxLayoutAuto>
                    </section>)}
        </div>
    )
}

export default Settings
