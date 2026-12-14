// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { GhostwireView } from './config'

/** Placement of an item directly before or after another item. */
export type Placement =
    | { before: string, after?: never }
    | { after: string, before?: never }

/** An additional item with its key and optional placement. */
export interface PlacedItem {
    key: string
    placement?: Placement
}

/**
 * Returns the keys of the upstream items and the specified additional items in
 * their order, according to the placements of the additional items relative
 * to upstream items or other additional items. Additional items placed
 * relative to the same item keep their configured order, and additional items
 * placed relative to another additional item move together with it. The
 * upstream items keep their order.
 *
 * Throws an error for invalid placements, placements relative to unknown
 * items, and circular placements.
 *
 * @param upstreamKeys the keys of the upstream items, in order.
 * @param items the additional items.
 * @param defaultPlacement the placement of additional items without placement.
 * @param noun what the items are, such as "view", for the error messages.
 */
export const placementOrder = (
    upstreamKeys: readonly string[],
    items: readonly PlacedItem[],
    defaultPlacement: Placement,
    noun: string,
): string[] => {
    const known = new Set<string>([...upstreamKeys, ...items.map(item => item.key)])
    const befores = new Map<string, string[]>()
    const afters = new Map<string, string[]>()
    for (const { key, placement = defaultPlacement } of items) {
        const before = (placement as { before?: unknown })?.before
        const after = (placement as { after?: unknown })?.after
        if ((typeof before === 'string') === (typeof after === 'string')) {
            throw new Error(`"${key}" needs to be placed either before or after another ${noun}`)
        }
        const [anchor, placed] = typeof before === 'string' ? [before, befores] : [after as string, afters]
        if (anchor === key) {
            throw new Error(`"${key}" is placed relative to itself`)
        }
        if (!known.has(anchor)) {
            throw new Error(`"${key}" is placed relative to unknown ${noun} "${anchor}"`)
        }
        placed.set(anchor, [...(placed.get(anchor) ?? []), key])
    }
    const order: string[] = []
    const add = (key: string) => {
        befores.get(key)?.forEach(add)
        order.push(key)
        afters.get(key)?.forEach(add)
    }
    upstreamKeys.forEach(add)
    // Items placed in a circle can't be reached from the upstream items.
    const circular = items.map(item => item.key).filter(key => !order.includes(key))
    if (circular.length > 0) {
        throw new Error(`${circular.map(key => `"${key}"`).join(', ')} placed in a circle`)
    }
    return order
}

/** The keys of the upstream views in the application menu, in menu order. */
export const upstreamMenuKeys = ['w', 'lochla', 'n', 'help'] as const

/** The key of an upstream view in the application menu. */
export type UpstreamMenuKey = typeof upstreamMenuKeys[number]

// Additional views without placement go before the help, in the order given.
const defaultMenuPlacement: Placement = { before: 'help' }

/**
 * Returns the keys of the upstream views and the specified additional views
 * in their application menu order, according to the placements of the
 * additional views, see `placementOrder`.
 */
export const menuOrder = (views: readonly GhostwireView[]): string[] =>
    placementOrder(upstreamMenuKeys, views, defaultMenuPlacement, 'view')
