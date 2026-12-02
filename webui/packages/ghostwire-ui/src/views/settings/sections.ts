// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

/** the sections of the settings, in their order, with titles and short tab labels. */
export const settingsSections = [
    { key: 'appearance', title: 'Appearance', tab: 'Appearance' },
    { key: 'network', title: 'Display Filters Network Layer', tab: 'Network Layer' },
    { key: 'datalink', title: 'Display Filters Data Link Layer', tab: 'Data Link Layer' },
    { key: 'containees', title: 'Containee Details', tab: 'Containees' },
    { key: 'expansion', title: 'Detail Sections Default Expansion', tab: 'Detail Sections' },
    { key: 'industrialedge', title: 'Siemens Industrial Edge', tab: 'Industrial Edge' },
] as const

export type SettingsSection = typeof settingsSections[number]['key']
