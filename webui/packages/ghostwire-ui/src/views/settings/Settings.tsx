// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import type { ComponentType, ReactNode } from 'react'
import { ErrorBoundary } from 'react-error-boundary'
import { useAtomValue } from 'jotai'

import { IxLayoutAuto, IxTypography } from '@siemens/ix-react'

import { AddressFamily, dualStack } from '../../models/gw'
import { CutoffSelector } from '../../components/cutoffselector'
import { ErrorNotice } from '../../components/errorfallback'
import {
    containeesCutoffSetting, forwardedPortsCutoffSetting, neighborhoodCutoffSetting,
    nifsCutoffSetting, portsCutoffSetting, routesCutoffSetting,
    showEmptyNetnsSetting, showIEAppIconsSetting, showIpFamiliesAtom, showIpv4Setting,
    showIpv6Setting, showLoopbackSetting, showMACSetting, showMultiBroadcastRoutesSetting,
    showNamespaceIdsSetting, showSandboxesSetting,
} from './atoms'
import { RadioField, ToggleField } from './fields'
import { type UpstreamSettingsSectionKey, useSettingsSections } from './sections'
import { useSetting } from './setting'

const IPV4 = [AddressFamily.IPv4].toString()
const IPV4_IPV6 = dualStack.toString()
const IPV6 = [AddressFamily.IPv6].toString()


export interface SettingsProps {
    /**
     * optionally renders only the section with the specified key, without its
     * title; otherwise, renders all sections with their titles.
     */
    section?: string
}

// Renders the fields contributed by an additional section or extension; as
// these render inside the app shell, failing to render them must not take
// down the app.
const Contributed = ({ fields: Fields }: { fields: ComponentType }) =>
    <ErrorBoundary
        fallbackRender={({ error, resetErrorBoundary }) =>
            <ErrorNotice title="These settings couldn't be shown" error={error} onRetry={resetErrorBoundary} />}
    >
        <Fields />
    </ErrorBoundary>

/**
 * Renders the "settings" page (view) of the Ghostwire client browser app,
 * using Siemens iX form fields: the upstream sections as well as the
 * additional sections and fields of downstream builds.
 */
export const Settings = ({ section }: SettingsProps) => {
    const sections = useSettingsSections()
    const showIpFamilies = useAtomValue(showIpFamiliesAtom)
    const [, setIpv4] = useSetting(showIpv4Setting)
    const [, setIpv6] = useSetting(showIpv6Setting)

    // The IP address families to show are a single choice, so that it is
    // impossible to show no family at all; each choice maps onto the
    // individual IPv4 and IPv6 settings.
    const handleFamilyChange = (value: string) => {
        const families = value.split(',').map(fam => parseInt(fam, 10))
        setIpv4(families.includes(AddressFamily.IPv4))
        setIpv6(families.includes(AddressFamily.IPv6))
    }

    const upstreamContents: Record<UpstreamSettingsSectionKey, ReactNode> = {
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
                setting={showMultiBroadcastRoutesSetting}
                label="Multicast and broadcast routes"
            />
        </>,
        datalink: <>
            <ToggleField
                setting={showEmptyNetnsSetting}
                label="Isolated network namespaces"
                helperText='non-container network namespaces with only a "lo" network interface'
            />
            <ToggleField
                setting={showLoopbackSetting}
                label='"lo" network interfaces'
            />
            <ToggleField
                setting={showMACSetting}
                label="MAC addresses"
                helperText="00:00:00:00:00:00 MAC addresses are always hidden"
            />
        </>,
        containees: <>
            <ToggleField
                setting={showSandboxesSetting}
                label="Sandbox containers"
                helperText="containers created by container engines to share a network namespace among the containers of a pod"
            />
            <ToggleField
                setting={showNamespaceIdsSetting}
                label="Namespace identifiers"
                helperText="Linux kernel identifiers of network and PID namespaces"
            />
        </>,
        expansion: <>
            <CutoffSelector setting={containeesCutoffSetting} element="containee" label="Containees" />
            <CutoffSelector setting={neighborhoodCutoffSetting} element="service" label="Neighborhood services" />
            <CutoffSelector setting={forwardedPortsCutoffSetting} element="port" label="Forwarded transport ports" />
            <CutoffSelector setting={portsCutoffSetting} element="port" label="Transport ports" />
            <CutoffSelector setting={routesCutoffSetting} element="route" label="Routes" />
            <CutoffSelector setting={nifsCutoffSetting} element="interface" label="Network interfaces" />
        </>,
        industrialedge: <>
            <ToggleField
                setting={showIEAppIconsSetting}
                label="IE app icons and titles"
                helperText="experimental: queries the Industrial Edge device for the app icons and titles"
            />
        </>,
    }

    return (
        <div style={{ paddingBlock: 'var(--si-sys-sizing-spacing-y-60, 16px)' }}>
            {sections
                .filter(({ key }) => !section || key === section)
                .map(({ key, title, component, extensions }) =>
                    <section key={key} aria-label={title}>
                        {!section &&
                            <IxTypography format="h4" style={{ marginBlock: 'var(--si-sys-sizing-spacing-y-60, 16px)' }}>
                                {title}
                            </IxTypography>}
                        <IxLayoutAuto>
                            {component
                                ? <Contributed fields={component} />
                                : upstreamContents[key as UpstreamSettingsSectionKey]}
                            {extensions.map((extension, index) =>
                                <Contributed key={index} fields={extension} />)}
                        </IxLayoutAuto>
                    </section>)}
        </div>
    )
}
