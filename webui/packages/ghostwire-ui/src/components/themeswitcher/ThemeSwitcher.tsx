// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { useEffect, useRef } from 'react'

import { useAtom } from 'jotai'

import { IxMenuItem } from '@siemens/ix-react'
import { iconLightDark, iconMoon, iconSun } from '@siemens/ix-icons/icons'

import { THEME_DARK, THEME_LIGHT, THEME_USERPREF, themeAtom } from '../../views/settings'

const themes = [
    { theme: THEME_USERPREF, label: 'System', icon: iconLightDark },
    { theme: THEME_LIGHT, label: 'Light', icon: iconSun },
    { theme: THEME_DARK, label: 'Dark', icon: iconMoon },
]

const themeIndex = (theme: number) => Math.max(0, themes.findIndex(t => t.theme === theme))

/**
 * Renders a Siemens iX application menu item for the menu's bottom section
 * that cycles through the themes: following the system preference, light, and
 * dark. Following the iX application menu guide, it is labelled "Toggle
 * theme", while its icon, tooltip, and accessible name tell the current theme.
 * The theme switcher changes the same theme setting as the appearance
 * settings, so both always stay in sync and the choice gets remembered.
 *
 * As the theme switcher must be placed into the application menu's bottom
 * slot, it must be a direct child of the application menu.
 */
export const ThemeSwitcher = () => {
    const [theme, setTheme] = useAtom(themeAtom)
    const current = themes[themeIndex(theme)]
    const description = `Toggle theme (currently ${current.label.toLowerCase()})`

    // ix-menu closes its overlays and collapses itself when clicking items in
    // its bottom section, but switching the theme should do neither, like
    // ix-menu's built-in theme toggle. As React handles events only after they
    // bubbled up to the root, handle the clicks natively on the item itself in
    // order to stop them before they reach ix-menu.
    const itemRef = useRef<HTMLIxMenuItemElement>(null)
    useEffect(() => {
        const item = itemRef.current
        if (!item) {
            return
        }
        const onClick = (event: Event) => {
            event.stopPropagation()
            setTheme(theme => themes[(themeIndex(theme) + 1) % themes.length].theme)
        }
        item.addEventListener('click', onClick)
        return () => item.removeEventListener('click', onClick)
    }, [setTheme])

    // An explicit accessible name, as ix-menu-item otherwise names the item by
    // its label followed by its distinct tooltip text.
    return <IxMenuItem
        ref={itemRef}
        slot="bottom"
        icon={current.icon}
        tooltipText={description}
        aria-label={description}
    >
        Toggle theme
    </IxMenuItem>
}

export default ThemeSwitcher
