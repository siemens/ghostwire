// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import communityLight from '@siemens/ix/css/theme/community-light.css?raw'
import communityDark from '@siemens/ix/css/theme/community-dark.css?raw'

import { exampleAccents, exampleBackgrounds, exampleTheme } from './exampletheme'

/**
 * Loads the example iX theme, derived from the iX community theme by renaming
 * it and overriding its background and accent tokens, both for the app (see
 * config.tsx) and for the stories (see ../storybook). Like the Siemens Design
 * Language tokens, these tokens define both color schemas at once using
 * light-dark(), so they resolve according to the color scheme of the element
 * using them.
 */
export const loadExampleTheme = () => {
    const { light, dark } = exampleBackgrounds
    const exampleThemeStyle = document.createElement('style')
    exampleThemeStyle.textContent = [communityLight, communityDark]
        .map(css => css.replaceAll('data-ix-theme=community', `data-ix-theme=${exampleTheme}`))
        .concat(`[data-ix-theme=${exampleTheme}][data-ix-color-schema]{`
            + `--si-sys-color-background-0:light-dark(${light[0]},${dark[0]});`
            + `--si-sys-color-background-1:light-dark(${light[1]},${dark[1]});`
            + `--si-sys-color-background-accent:light-dark(${exampleAccents.light},${exampleAccents.dark})}`)
        .join('\n')
    document.head.appendChild(exampleThemeStyle)
}
