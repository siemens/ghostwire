// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React from 'react'

/**
 * Returns a help chapter component lazily importing the chapter's MDX module
 * only when the chapter is shown, such as
 * `lazyHelpChapter(() => import('./Foo.mdx'))`.
 *
 * As `React.lazy()` caches a failed import forever, there's a separate lazy
 * component for each `attempt` as passed in by `Markdown`, so that retrying
 * after an error boundary reset actually attempts to import again.
 *
 * @param load function importing a chapter .mdx file. It must import using a
 * literal path, as bundlers don't resolve dynamic imports with variable paths
 * in libraries installed as packages.
 */
export const lazyHelpChapter = (load: () => Promise<{ default: React.ComponentType<Record<string, unknown>> }>) => {
    const attempts = new Map<number, React.ComponentType<Record<string, unknown>>>()
    const lazyChapter = (attempt: number) => {
        if (!attempts.has(attempt)) {
            attempts.set(attempt, React.lazy(load))
        }
        return attempts.get(attempt)!
    }
    return ({ attempt = 0, ...props }: Record<string, unknown>) => {
        const Chapter = lazyChapter(attempt as number)
        return <Chapter {...props} />
    }
}
