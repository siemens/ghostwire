// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { type ComponentType, createContext, useContext } from 'react'

/** the upstream sections of the settings, in their order, with titles and short tab labels. */
export const settingsSections = [
    { key: 'network', title: 'Display Filters Network Layer', tab: 'Network Layer' },
    { key: 'datalink', title: 'Display Filters Data Link Layer', tab: 'Data Link Layer' },
    { key: 'containees', title: 'Containee Details', tab: 'Containees' },
    { key: 'expansion', title: 'Detail Sections Default Expansion', tab: 'Detail Sections' },
    { key: 'industrialedge', title: 'Siemens Industrial Edge', tab: 'Industrial Edge' },
] as const

/** The key of an upstream settings section. */
export type UpstreamSettingsSectionKey = typeof settingsSections[number]['key']

/** The keys of the upstream settings sections, in their order. */
export const upstreamSettingsSectionKeys: readonly string[] = settingsSections.map(({ key }) => key)

/**
 * A section of the settings overlay, either an upstream or an additional
 * section, together with the further fields extending it.
 */
export interface SettingsSection {
    /** key of the section, as in the route `/settings/<key>` of its tab. */
    key: string
    /** heading of the section when showing all sections. */
    title: string
    /** short label of the section's tab. */
    tab: string
    /**
     * component rendering the fields of an additional section; the upstream
     * sections render their own fields.
     */
    component?: ComponentType
    /** components rendering further fields after the section's own fields, in order. */
    extensions: readonly ComponentType[]
}

/** The upstream sections of the settings overlay, without further fields. */
export const plainSettingsSections: readonly SettingsSection[] =
    settingsSections.map(section => ({ ...section, extensions: [] }))

const SettingsSectionsContext = createContext<readonly SettingsSection[]>(plainSettingsSections)
SettingsSectionsContext.displayName = 'SettingsSections'

/** Provides the sections of the settings overlay, in their order. */
export const SettingsSectionsProvider = SettingsSectionsContext.Provider

/** Returns the sections of the settings overlay, in their order. */
export const useSettingsSections = () => useContext(SettingsSectionsContext)
