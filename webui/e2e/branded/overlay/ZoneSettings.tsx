// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { RadioField, ToggleField, useSettingValue } from 'ghostwire-ui'

import { showZoneProcessesSetting, zoneName, zoneNameCases, zoneNameCaseSetting } from './settings'

/** The fields of the example "Zones" settings section with its own tab. */
export const ZoneSettings = () =>
    <RadioField label="Zone names" setting={zoneNameCaseSetting} options={zoneNameCases} row />

/** The example field extending the upstream "Industrial Edge" settings section. */
export const ZoneIndustrialEdgeSettings = () =>
    <ToggleField
        setting={showZoneProcessesSetting}
        label="Zone processes"
        helperText="processes of the zoned apps in the zone table"
    />

/** Shows a zone name in the case of the zone name setting, such as in help chapters. */
export const ZoneName = ({ zone }: { zone: string }) => {
    const nameCase = useSettingValue(zoneNameCaseSetting)
    return <q>{zoneName(zone, nameCase)}</q>
}
