// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

/**
 * Focuses the specified element as soon as it becomes visible, such as after
 * expanding a collapsed pane, trying for about one second.
 *
 * @param element element to focus.
 */
export const focusWhenVisible = (element: HTMLElement | null | undefined) => {
    let frames = 60
    const attempt = () => {
        if (!element) {
            return
        }
        if (element.checkVisibility()) {
            element.focus()
            return
        }
        if (--frames > 0) {
            requestAnimationFrame(attempt)
        }
    }
    attempt()
}
