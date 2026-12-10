// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

/**
 * Focuses the specified element as soon as it becomes visible, such as after
 * expanding a collapsed pane, trying for about one second.
 *
 * @param element element to focus.
 * @param focus optional function focusing the element, such as an iX input's
 * `focusInput()` method, as the iX inputs don't delegate their focus to their
 * native input elements; defaults to the element's `focus()` method.
 */
export const focusWhenVisible = <T extends HTMLElement>(
    element: T | null | undefined,
    focus: (element: T) => void = (element) => element.focus(),
) => {
    let frames = 60
    const attempt = () => {
        if (!element) {
            return
        }
        if (element.checkVisibility()) {
            focus(element)
            return
        }
        if (--frames > 0) {
            requestAnimationFrame(attempt)
        }
    }
    attempt()
}
