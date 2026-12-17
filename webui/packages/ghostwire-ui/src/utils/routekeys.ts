// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

// URL-safe route segments, such as "nifs" or "oss-notices".
const urlSafeKey = /^[A-Za-z0-9_-]+$/

/**
 * Returns a description of the first problem with the specified configured
 * items, each identified by a key that becomes a route segment, such as the
 * slugs of help chapters; returns undefined if there's no problem. Problems
 * are no items at all, keys that aren't URL-safe, duplicate keys, and items
 * failing the specified item check.
 *
 * @param items the configured items.
 * @param keyOf returns the key of an item.
 * @param itemProblem optionally returns a description of a problem with an
 * item, if any.
 */
export const routeKeyedItemsProblem = <T>(
    items: readonly T[],
    keyOf: (item: T) => unknown,
    itemProblem?: (item: T) => string | undefined,
): string | undefined => {
    if (!Array.isArray(items) || items.length === 0) {
        return 'no items'
    }
    const seen = new Set<string>()
    for (const item of items) {
        const key = item ? keyOf(item) : undefined
        if (typeof key !== 'string' || !urlSafeKey.test(key)) {
            return `key ${JSON.stringify(key)} is not URL-safe`
        }
        if (seen.has(key)) {
            return `duplicate key "${key}"`
        }
        seen.add(key)
        const problem = itemProblem?.(item)
        if (problem) {
            return `"${key}" ${problem}`
        }
    }
    return undefined
}
