// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

import type { Ref, RefCallback } from 'react'

/**
 * Returns a callback ref for Siemens iX inputs that switches off their spell
 * checking, and additionally sets the optionally specified ref. The iX inputs
 * don't pass on a spellcheck property to their native input elements, but
 * these inherit the spellcheck attribute of the iX input elements.
 *
 * @param ref optional ref to additionally set to the iX input element.
 */
export const noSpellcheckRef = <T extends HTMLElement>(ref?: Ref<T>): RefCallback<T> =>
    (element) => {
        element?.setAttribute('spellcheck', 'false')
        if (typeof ref === 'function') {
            ref(element)
        } else if (ref) {
            ref.current = element
        }
    }
