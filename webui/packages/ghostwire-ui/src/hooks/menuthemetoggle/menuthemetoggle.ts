// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import { type RefObject, useEffect } from 'react'
import { useAtom } from 'jotai'

import { iconLightDark, iconMoon, iconSun } from '@siemens/ix-icons/icons'

import { THEME_DARK, THEME_LIGHT, THEME_USERPREF, themeAtom } from '../../views/settings'

// The themes the toggle cycles through, in order.
const themes = [
    { theme: THEME_USERPREF, label: 'system', icon: iconLightDark },
    { theme: THEME_LIGHT, label: 'light', icon: iconSun },
    { theme: THEME_DARK, label: 'dark', icon: iconMoon },
]

const themeIndex = (theme: number) => Math.max(0, themes.findIndex(t => t.theme === theme))

// id of the built-in theme toggle item inside the shadow DOM of ix-menu.
const toggleThemeId = 'toggleTheme'

/**
 * Takes over the built-in theme toggle of the referenced Siemens iX
 * application menu, which needs to be enabled using its `enableToggleTheme`
 * property. Following the iX application menu guide, the built-in toggle sits
 * below the settings item, but only switches between light and dark. Instead,
 * clicking it now cycles the theme setting through following the system
 * preference, light, and dark; the theme setting then gets remembered.
 *
 * The toggle's icon shows the current theme. Returns the label to pass to the
 * menu's `i18nToggleTheme` property, telling the current theme, as the
 * built-in toggle shows its label also as its tooltip and accessible name.
 */
export const useMenuThemeToggle = (menuRef: RefObject<HTMLIxMenuElement | null>) => {
    const [theme, setTheme] = useAtom(themeAtom)
    const current = themes[themeIndex(theme)]

    // As ix-menu handles clicks on its built-in theme toggle inside its shadow
    // DOM, intercept these clicks while capturing them at the menu itself,
    // before they reach the toggle.
    useEffect(() => {
        const menu = menuRef.current
        if (!menu) {
            return
        }
        const onClick = (event: Event) => {
            const isToggle = event.composedPath().some(target =>
                target instanceof HTMLElement
                && target.tagName === 'IX-MENU-ITEM'
                && target.id === toggleThemeId)
            if (!isToggle) {
                return
            }
            event.stopPropagation()
            setTheme(theme => themes[(themeIndex(theme) + 1) % themes.length].theme)
        }
        menu.addEventListener('click', onClick, { capture: true })
        return () => menu.removeEventListener('click', onClick, { capture: true })
    }, [menuRef, setTheme])

    // As ix-menu always renders its built-in toggle with the same icon, it
    // sets the toggle's icon only when creating the toggle; so set the icon of
    // the current theme on the toggle, also whenever ix-menu (re)creates it.
    const icon = current.icon
    useEffect(() => {
        const menu = menuRef.current
        if (!menu) {
            return
        }
        const applyIcon = () => {
            const toggle = menu.shadowRoot?.querySelector<HTMLIxMenuItemElement>(`ix-menu-item#${toggleThemeId}`)
            if (toggle && toggle.icon !== icon) {
                toggle.icon = icon
            }
        }
        let cancelled = false
        let observer: MutationObserver | undefined
        applyIcon()
        // ix-menu has its shadow DOM only after its custom element has been
        // defined, and then renders its built-in toggle asynchronously.
        void customElements.whenDefined('ix-menu').then(() => {
            if (cancelled || !menu.shadowRoot) {
                return
            }
            applyIcon()
            observer = new MutationObserver(applyIcon)
            observer.observe(menu.shadowRoot, { childList: true, subtree: true })
        })
        return () => {
            cancelled = true
            observer?.disconnect()
        }
    }, [menuRef, icon])

    return `Toggle theme (${current.label})`
}

export default useMenuThemeToggle
