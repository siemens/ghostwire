// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { GhostwireView, GhostwireViewPlacement } from './config'

/** The keys of the upstream views in the application menu, in menu order. */
export const upstreamMenuKeys = ['w', 'lochla', 'n', 'help'] as const

/** The key of an upstream view in the application menu. */
export type UpstreamMenuKey = typeof upstreamMenuKeys[number]

// Additional views without placement go before the help, in the order given.
const defaultPlacement: GhostwireViewPlacement = { before: 'help' }

/**
 * Returns the keys of the upstream views and the specified additional views
 * in their application menu order, according to the placements of the
 * additional views. Additional views placed relative to the same view keep
 * their configured order, and additional views placed relative to another
 * additional view move together with it.
 *
 * Throws an error for invalid placements, placements relative to unknown
 * views, and circular placements.
 */
export const menuOrder = (views: readonly GhostwireView[]): string[] => {
    const known = new Set<string>([...upstreamMenuKeys, ...views.map(view => view.key)])
    const befores = new Map<string, string[]>()
    const afters = new Map<string, string[]>()
    for (const { key, placement = defaultPlacement } of views) {
        const before = (placement as { before?: unknown })?.before
        const after = (placement as { after?: unknown })?.after
        if ((typeof before === 'string') === (typeof after === 'string')) {
            throw new Error(`"${key}" needs to be placed either before or after another view`)
        }
        const [anchor, placed] = typeof before === 'string' ? [before, befores] : [after as string, afters]
        if (anchor === key) {
            throw new Error(`"${key}" is placed relative to itself`)
        }
        if (!known.has(anchor)) {
            throw new Error(`"${key}" is placed relative to unknown view "${anchor}"`)
        }
        placed.set(anchor, [...(placed.get(anchor) ?? []), key])
    }
    const order: string[] = []
    const add = (key: string) => {
        befores.get(key)?.forEach(add)
        order.push(key)
        afters.get(key)?.forEach(add)
    }
    upstreamMenuKeys.forEach(add)
    // Views placed in a circle can't be reached from the upstream views.
    const circular = views.map(view => view.key).filter(key => !order.includes(key))
    if (circular.length > 0) {
        throw new Error(`${circular.map(key => `"${key}"`).join(', ')} placed in a circle`)
    }
    return order
}
