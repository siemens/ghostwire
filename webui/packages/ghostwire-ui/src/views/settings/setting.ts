// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import type { Dispatch, SetStateAction } from 'react'

import { atom, createStore, type PrimitiveAtom, useAtom, useAtomValue, type WritableAtom } from 'jotai'
import { atomWithStorage } from 'jotai/utils'

/**
 * Settings changes are persisted to local storage only in stores where this is
 * true; the help viewer turns it off for its own deterministic settings, where
 * settings start with their help values, if any, instead of the stored values.
 */
export const persistSettingsAtom = atom(true)

/**
 * Returns a new jotai store with well-defined settings that aren't persisted,
 * as for rendering the help examples and stories: in this store, all
 * downstream settings as well as the upstream settings affecting the examples
 * start with their help values, including settings defined only later, such as
 * by lazily loaded modules, and any changes stay inside the store.
 */
export const newDeterministicStore = () => {
    const store = createStore()
    store.set(persistSettingsAtom, false)
    return store
}

// Brands settings, so that only defineSetting creates them, while keeping
// their value types invariant.
declare const settingType: unique symbol

/**
 * A setting defined using `defineSetting`, persisted in the browser's local
 * storage. Components get its value using `useSettingValue`, or additionally
 * change it using `useSetting`.
 */
export interface Setting<T> {
    /** key of the setting in the browser's local storage. */
    readonly key: string
    readonly [settingType]: (value: T) => T
}

/** Options of a setting, see `defineSetting`. */
export interface SettingOptions<T> {
    /**
     * value of the setting inside the help, defaulting to the setting's initial
     * value, so that living examples look the same for everyone.
     */
    helpValue?: T
}

// The jotai atoms of the settings, keeping the settings themselves opaque.
const settingAtoms = new WeakMap<object, object>()

/** Returns the jotai atom of the specified setting. */
export const atomOf = <T>(setting: Setting<T>): PrimitiveAtom<T> => {
    const settingAtom = settingAtoms.get(setting)
    if (!settingAtom) {
        throw new Error('not a setting defined using defineSetting')
    }
    return settingAtom as PrimitiveAtom<T>
}

/**
 * Returns a new setting persisted under the specified key, or not persisted at
 * all for a null key. In stores not persisting settings, changes stay in the
 * store, and the setting starts with its help value, if any, otherwise with
 * its stored value.
 */
const newSetting = <T>(key: string, storageKey: string | null, initialValue: T, help?: { value: T }): Setting<T> => {
    // getOnInit, as otherwise unmounted settings read in other atoms' write
    // methods would always yield the initial value instead of the stored one.
    const persisted: WritableAtom<T, [T], void> = storageKey === null
        ? atom(initialValue)
        : atomWithStorage(storageKey, initialValue, undefined, { getOnInit: true })
    const transient = atom<{ value: T } | null>(null)
    const settingAtom: PrimitiveAtom<T> = atom(
        (get) => {
            const t = get(transient)
            if (t) {
                return t.value
            }
            return help && !get(persistSettingsAtom) ? help.value : get(persisted)
        },
        (get, set, update: SetStateAction<T>) => {
            const value = typeof update === 'function'
                ? (update as (prev: T) => T)(get(settingAtom))
                : update
            if (get(persistSettingsAtom)) {
                set(persisted, value)
            } else {
                set(transient, { value })
            }
        })
    const setting = Object.freeze({ key }) as Setting<T>
    settingAtoms.set(setting, settingAtom)
    return setting
}

// The keys of the upstream settings, including the historic "gw." prefix.
const reservedPrefixes = ['ghostwire.', 'gw.']

// The keys of the defined settings.
const definedKeys = new Set<string>()

// Vite's hot module replacement re-evaluates the updated modules in "yarn dev",
// which then define their settings once more; these must keep being persisted
// settings. So while Vite applies a hot update, that is, between its
// "vite:beforeUpdate" and "vite:afterUpdate" events, defining an already
// defined key re-registers that key, returning a new setting persisted under
// the same key. As each updated module gets evaluated only once per update,
// defining the same key twice during an update still is a duplicate.
let hotUpdateKeys: Set<string> | null = null
if (import.meta.hot) {
    import.meta.hot.on('vite:beforeUpdate', () => { hotUpdateKeys = new Set() })
    import.meta.hot.on('vite:afterUpdate', () => { hotUpdateKeys = null })
}

// Registers the specified key of a setting, returning a description of the
// problem with it, if any.
const registerKey = (key: string, upstream: boolean): string | undefined => {
    if (typeof key !== 'string' || key === '') {
        return 'empty key'
    }
    if (!upstream && reservedPrefixes.some(prefix => key.startsWith(prefix))) {
        return `key "${key}" is reserved for upstream settings`
    }
    if (definedKeys.has(key) && (!hotUpdateKeys || hotUpdateKeys.has(key))) {
        return `key "${key}" is already defined`
    }
    definedKeys.add(key)
    hotUpdateKeys?.add(key)
    return undefined
}

/**
 * Defines an upstream setting with a key using a reserved prefix. Without a
 * help value, the setting starts with the user's stored value in the help.
 */
export const defineUpstreamSetting = <T>(key: string, initialValue: T, options?: SettingOptions<T>): Setting<T> => {
    const problem = registerKey(key, true)
    if (problem) {
        throw new Error(`invalid upstream setting: ${problem}`)
    }
    return newSetting(key, key, initialValue,
        options?.helpValue !== undefined ? { value: options.helpValue } : undefined)
}

/**
 * Defines a setting with the specified unique key, persisting its value in
 * the browser's local storage under that key, and with the specified initial
 * value until the user changes it. Define settings only once, such as at
 * module level, as the returned setting identifies them. Their values must be
 * JSON-serializable.
 *
 * Inside the help, the setting has its help value instead, defaulting to its
 * initial value, and changes stay inside the help without being persisted.
 *
 * The keys of the upstream settings, starting with "ghostwire." or "gw.", are
 * reserved, so downstream settings should use their own prefix, such as
 * "example.". Empty, reserved, and already defined keys get logged as a
 * console error, returning a setting that isn't persisted instead.
 */
export const defineSetting = <T>(key: string, initialValue: T, options?: SettingOptions<T>): Setting<T> => {
    const help = { value: options?.helpValue !== undefined ? options.helpValue : initialValue }
    const problem = registerKey(key, false)
    if (problem) {
        console.error(`invalid setting: ${problem}; using a setting that isn't persisted instead`)
        return newSetting(String(key), null, initialValue, help)
    }
    return newSetting(key, key, initialValue, help)
}

/**
 * Returns the current value of the specified setting together with a function
 * to change it, like `useState`, such as for the fields of settings sections.
 */
export const useSetting = <T>(setting: Setting<T>): [T, Dispatch<SetStateAction<T>>] => {
    const [value, setValue] = useAtom(atomOf(setting))
    return [value as T, setValue]
}

/** Returns the current value of the specified setting, such as for views and help chapters. */
export const useSettingValue = <T>(setting: Setting<T>): T => useAtomValue(atomOf(setting)) as T
