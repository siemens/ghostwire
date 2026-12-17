// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

// The example settings of the zones view, defined once at module level. Their
// keys use their own "example." prefix, as the "ghostwire." and "gw." prefixes
// are reserved for the upstream settings.

import { defineSetting, type RadioFieldOption } from 'ghostwire-ui'

/** How to show zone names. */
export type ZoneNameCase = 'asis' | 'upper' | 'capitalized'

/** The choices of how to show zone names. */
export const zoneNameCases: RadioFieldOption<ZoneNameCase>[] = [
    { value: 'asis', label: 'as is' },
    { value: 'upper', label: 'upper case' },
    { value: 'capitalized', label: 'capitalized' },
]

/**
 * How the zones view shows zone names, as is by default; the help instead
 * shows them capitalized, regardless of the user's setting.
 */
export const zoneNameCaseSetting = defineSetting<ZoneNameCase>('example.zones.namecase', 'asis', {
    helpValue: 'capitalized',
})

/** Whether the zone table shows the processes of the zoned network namespaces. */
export const showZoneProcessesSetting = defineSetting('example.zones.processes', true)

/** Returns the specified zone name in the specified case. */
export const zoneName = (zone: string, nameCase: ZoneNameCase) =>
    nameCase === 'upper' ? zone.toUpperCase()
        : nameCase === 'capitalized' ? zone.charAt(0).toUpperCase() + zone.slice(1)
            : zone
