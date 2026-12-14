// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { ComponentType } from 'react'

import { routeKeyedItemsProblem } from '../utils/routekeys'
import {
    plainSettingsSections, type SettingsSection, upstreamSettingsSectionKeys,
} from '../views/settings/sections'
import type { GhostwireSettingsExtension, GhostwireSettingsSection, GhostwireSettingsTab } from './config'
import { type Placement, placementOrder } from './menuorder'

// Additional sections without placement go after the upstream sections, in
// the order given.
const defaultPlacement: Placement = { after: upstreamSettingsSectionKeys.at(-1)! }

const reservedKeys = new Set(upstreamSettingsSectionKeys)

const isComponent = (component: unknown) =>
    typeof component === 'function' || (typeof component === 'object' && component !== null)

const tabProblem = ({ key, title, tab, component }: GhostwireSettingsTab) =>
    reservedKeys.has(key) ? 'is reserved'
        : typeof title !== 'string' ? 'lacks a title'
            : typeof tab !== 'string' ? 'lacks a tab label'
                : !isComponent(component) ? 'lacks a component'
                    : undefined

const isExtension = (section: GhostwireSettingsSection): section is GhostwireSettingsExtension =>
    typeof section === 'object' && section !== null && section.extends !== undefined

// Returns the additional sections in their order, together with the upstream
// sections, or throws an error describing the first misconfiguration.
const resolve = (sections: readonly GhostwireSettingsSection[]): SettingsSection[] => {
    if (!Array.isArray(sections)) {
        throw new Error('not a list of sections')
    }
    const tabs = sections.filter(section => !isExtension(section)) as GhostwireSettingsTab[]
    const extensions = sections.filter(isExtension)
    if (tabs.length > 0) {
        const problem = routeKeyedItemsProblem(tabs, tab => tab.key, tabProblem)
        if (problem) {
            throw new Error(problem)
        }
    }
    const order = placementOrder(upstreamSettingsSectionKeys, tabs, defaultPlacement, 'section')
    const extended = new Map<string, ComponentType[]>(order.map(key => [key, []]))
    for (const { extends: key, component } of extensions) {
        if (!extended.has(key)) {
            throw new Error(`extension of unknown section ${JSON.stringify(key)}`)
        }
        if (!isComponent(component)) {
            throw new Error(`extension of "${key}" lacks a component`)
        }
        extended.get(key)!.push(component)
    }
    const known = new Map<string, Omit<SettingsSection, 'extensions'>>([
        ...plainSettingsSections.map((section): [string, SettingsSection] => [section.key, section]),
        ...tabs.map(({ key, title, tab, component }): [string, SettingsSection] =>
            [key, { key, title, tab, component, extensions: [] }]),
    ])
    return order.map(key => ({ ...known.get(key)!, extensions: extended.get(key)! }))
}

/**
 * Returns the sections of the settings overlay, in their order: the upstream
 * sections and the configured additional sections, together with the
 * configured further fields of the sections. Misconfigured sections, such as
 * with duplicate, reserved, or not URL-safe keys, missing titles, tab labels,
 * or components, extending unknown sections, or with placements relative to
 * unknown sections, get logged as a console error, falling back to the
 * upstream sections only.
 */
export const resolveSettingsSections = (sections?: readonly GhostwireSettingsSection[]): readonly SettingsSection[] => {
    if (sections === undefined || (Array.isArray(sections) && sections.length === 0)) {
        return plainSettingsSections
    }
    try {
        return resolve(sections)
    } catch (error) {
        console.error(`invalid settings configuration: ${(error as Error).message}; `
            + 'showing no additional settings instead')
        return plainSettingsSections
    }
}
