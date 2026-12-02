// (c) Siemens AG 2023
//
// SPDX-License-Identifier: MIT

import scrollIntoView from 'scroll-into-view-if-needed'

export const scrollIdIntoView = (id: string) => {
    const node = document.getElementById(id)
    if (!node) {
        return
    }
    // Apply the computed scroll actions ourselves, as scroll-into-view-if-needed
    // 3.1 otherwise applies the target's scroll margins a second time on top of
    // the scroll positions compute-scroll-into-view already accounted the
    // scroll margins for.
    scrollIntoView(node, {
        scrollMode: 'if-needed',
        block: 'start',
        inline: 'start',
        behavior: (actions) => actions.forEach(({ el, top, left }) =>
            el.scroll({ top, left, behavior: 'smooth' })),
    })
}
