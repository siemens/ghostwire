// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import React from 'react'

import styled from '@emotion/styled'
import { IxDivider, IxIcon, IxTypography } from '@siemens/ix-react'
import { iconInfo } from '@siemens/ix-icons/icons'
import { ChapterSkeleton } from '../chapterskeleton'
import { LoadErrorFallback } from '../errorfallback'
import { SmartA } from '../smarta'
import type { MDXComponents, MDXContent } from 'mdx/types'
import { ErrorBoundary } from 'react-error-boundary'


// Defines how to map the elements emitted by MDX onto Siemens iX components
// where applicable, and otherwise onto plain HTML elements styled after iX. All
// these elements get "md-" class names, so that their styling doesn't leak into
// the components embedded in the MDX, such as tables and lists. See also:
// https://mdxjs.com/advanced/components
const markdownComponents: MDXComponents = {
    // As MDX happily nests block elements, such as embedded components, inside
    // paragraphs, use iX typography elements instead of <p>s to avoid invalid
    // HTML.
    p: ({ children }) => (<IxTypography format="body-paragraph" className="md-p">{children}</IxTypography>),

    // Keep the semantic heading levels, as the table of contents, search, and
    // section links rely on them, while styling them with the typography
    // better suited to the (smaller) spaces of views.
    h1: (props) => (<h1 {...props} className="md-h1" />),
    h2: (props) => (<h2 {...props} className="md-h2" />),
    h3: (props) => (<h3 {...props} className="md-h3" />),
    h4: (props) => (<h4 {...props} className="md-h4" />),
    h5: (props) => (<h5 {...props} className="md-h5" />),
    h6: (props) => (<h6 {...props} className="md-h6" />),

    // Notes, such as "> **Note:** ...", look like Siemens iX information
    // message bars, but without their alert role, as they're static content.
    blockquote: ({ children }) => (
        <div className="md-note" role="note">
            <IxIcon name={iconInfo} aria-hidden="true" />
            <div>{children}</div>
        </div>
    ),

    // Relative links are app-internal routes, while absolute links open in a
    // new tab or window.
    a: SmartA as MDXComponents['a'],

    ul: (props) => (<ul {...props} className="md-list" />),
    ol: (props) => (<ol {...props} className="md-list" />),

    // Tables look like iX tables; their cells keep any column alignment.
    table: (props) => (<table {...props} className="md-table" />),

    hr: () => (<IxDivider className="md-hr" />),
}


// Styles the markdown elements in the Siemens iX look: headings and links use
// the primary color, notes look like iX information message bars, and tables
// like iX tables. Additionally styles SVG icons to fit into the overall
// styling.
const MarkdownArea = styled('div')(({ theme }) => ({
    // Make sure to properly reset the text color according to the primary
    // text color.
    color: theme.palette.text.primary,
    // ...and now for the details...
    '& :is(.md-h1, .md-h2, .md-h3, .md-h4, .md-h5, .md-h6)': {
        color: theme.palette.primary.main,
    },
    '& .md-h1, & .md-h2, & .md-h3': {
        margin: theme.spacing(3, 0, 2),
    },
    '& .md-h1': { ...theme.typography.h4 },
    '& .md-h1:first-of-type': {
        marginTop: theme.spacing(1),
    },
    '& .md-h2': { ...theme.typography.h5 },
    '& .md-h3': { ...theme.typography.h6 },
    '& .md-h4, & .md-h5, & .md-h6': {
        margin: theme.spacing(2, 0, 1),
    },
    '& .md-h4': { ...theme.typography.subtitle1 },
    '& .md-h5, & .md-h6': { ...theme.typography.subtitle2 },
    // Lay out iX typography paragraphs already before iX has initialized
    // them, so that the layout doesn't shift afterwards, such as after
    // scrolling to a section.
    '& .md-p': {
        display: 'block',
        ...theme.typography.body1,
    },
    '& :is(.md-p, .md-list) + :is(.md-p, .md-list)': {
        marginTop: theme.spacing(1),
    },
    '& .md-list': {
        ...theme.typography.body1,
        margin: 0,
        '& > li + li': {
            marginTop: theme.spacing(1),
        },
    },
    '& .md-note': {
        display: 'flex',
        alignItems: 'flex-start',
        gap: theme.spacing(1.5),
        margin: theme.spacing(2, 0),
        // the same border and padding as the iX message bar.
        '--md-note-border-width': 'var(--si-sys-sizing-border-width-selected)',
        padding: [
            'calc(var(--si-sys-sizing-spacing-y-50) - var(--md-note-border-width))',
            'var(--si-sys-sizing-spacing-x-50)',
            'calc(var(--si-sys-sizing-spacing-y-50) - var(--md-note-border-width))',
            'var(--si-sys-sizing-spacing-x-60)',
        ].join(' '),
        border: `var(--md-note-border-width) solid ${theme.palette.info.main}`,
        borderRadius: theme.shape.borderRadius,
        '& > ix-icon': {
            flexShrink: 0,
            color: theme.palette.info.main,
        },
    },
    '& .md-table': {
        ...theme.typography.body1,
        width: '100%',
        borderCollapse: 'collapse',
        margin: theme.spacing(1, 0, 3),
        '& > * > tr > :is(th, td)': {
            padding: theme.spacing(1),
            borderBottom: '1px solid var(--si-sys-color-border-4)',
        },
        '& > * > tr > th': {
            fontWeight: theme.typography.subtitle2.fontWeight,
        },
        '& > * > tr > th:not([align])': {
            textAlign: 'left',
        },
    },
    '& .md-hr': {
        margin: theme.spacing(2, 0),
    },
    '& .svgicon.icon': {
        verticalAlign: 'middle',
        fontSize: 'calc(100% + 2px)',
        border: `1px solid ${theme.palette.text.disabled}`,
        padding: 1,
        borderRadius: theme.shape.borderRadius,
    },
    '& a, & a:visited': {
        color: theme.palette.primary.main,
    },
    '& code': {
        fontFamily: theme.typography.fontFamilyMono,
    },
    // while we allow badges to wrap in the views, we don't want that to happen
    // in our exemplary tables.
    '& div[class*="-badge-"]': {
        whiteSpace: 'nowrap',
    },
}))


export interface MarkdownProps {
    /** compiled MDX, which can also be lazy loaded. */
    mdx: MDXContent
    /**
     * shortcodes, that is, components available to the MDX without the need
     * to explicitly import them in the MDX; they can also override the
     * default mapping of MDX elements onto components.
     */
    shortcodes?: MDXComponents
    /** CSS class name(s). */
    className?: string
    /** fallback components to render when lazily loading the mdx. */
    fallback?: React.JSX.Element
}

/**
 * `Markdown` renders the given [MDX](https://mdxjs.com/) using Siemens iX
 * components where applicable, such as iX typography for paragraphs, and
 * otherwise plain HTML elements styled in the Siemens iX look.
 * Relative hyperlinks are considered app-internal and thus render as
 * react-router `Link`s, while absolute hyperlinks render as `ExtLink`s,
 * always opening in a new tab or window. The MDX can be either statically
 * imported beforehand or alternatively lazily imported when needed using
 * `React.lazy()`. This component will handle both use cases transparently: it
 * uses a `React.Suspense` child component and shows a
 * [ChapterSkeleton](?path=/docs/universal-chapterskeleton--description)
 * component while lazily loading MDX. If loading or rendering the MDX fails,
 * it shows an error notice together with a dialog offering to retry or to
 * reload the page. As `React.lazy()` caches a failed import, the MDX component
 * gets passed an `attempt` prop counting the retries; lazy loading wrappers
 * can use it to import anew.
 *
 * - uses [mdx.js](https://github.com/mdx-js/mdx).
 * - headings automatically get `id` slugs via
 *   [rehype-slug](https://github.com/rehypejs/rehype-slug).
 * - typography goodies:
 *   - turns `--` into _endashes_.
 *   - number range _endashes_,
 * - some more typography goodies via
 *   [remark-textr](https://github.com/remarkjs/remark-textr):
 *   - typographic ellipsis,
 *   - typgraphic quotes,
 *   - and more.
 *
 * Please see the [HelpViewer](?path=/docs/universal-helpviewer--description)
 * component for a no-frills help document viewer with multiple chapter support
 * and chapter navigation.
 * 
 * We recommend configuring your MDX integration as follows; pass
 * `mdxConfiguration` to your particular `mdx` setup like in
 * `mdx(mdxConfiguration)`.
 * 
 * ```ts
 * import remarkGfm from 'remark-gfm'
 * import remarkImages from 'remark-images'
 * import remarkTextr from 'remark-textr'
 * import remarkGEmoji from 'remark-gemoji'
 * 
 * import textrTypoApos from 'typographic-apostrophes'
 * import textrTypoQuotes from 'typographic-quotes'
 * import textrTypoPossPluralsApos from 'typographic-apostrophes-for-possessive-plurals'
 * import textrTypoEllipses from 'typographic-ellipses'
 * import textrTypoNumberEnDashes from 'typographic-en-dashes'
 * 
 * import rehypeSlug from 'rehype-slug'
 * import type { Options } from '@mdx-js/rollup'
 * 
 * const textrTypoEnDashes = (input: string) => {
 *     return input
 *         .replace(/ -- /gim, ' – ')
 * }
 * 
 * export const mdxConfiguration: Readonly<Options> = {
 *     remarkPlugins: [
 *         remarkGfm,
 *         remarkImages,
 *         remarkGEmoji,
 *         [remarkTextr, {
 *             plugins: [
 *                 textrTypoApos,
 *                 textrTypoQuotes,
 *                 textrTypoPossPluralsApos,
 *                 textrTypoEllipses,
 *                 textrTypoNumberEnDashes,
 *                 textrTypoEnDashes,
 *             ],
 *             options: {
 *                 locale: 'en-us'
 *             }
 *         }],
 *     ],
 *     rehypePlugins: [
 *         rehypeSlug,
 *     ],
 * }
 * ```
 */
export const Markdown = ({ mdx: Mdx, className, shortcodes, fallback }: MarkdownProps) => {
    // Counts the error boundary resets, so lazy loading wrappers can import
    // anew instead of being stuck with React.lazy's cached failed import.
    const [attempt, setAttempt] = React.useState(0)

    return (
        <ErrorBoundary
            FallbackComponent={LoadErrorFallback}
            resetKeys={[Mdx]}
            onReset={() => setAttempt(attempt => attempt + 1)}
        >
            <React.Suspense fallback={fallback || <ChapterSkeleton />}>
                <MarkdownArea className={className}>
                    <Mdx components={{ ...markdownComponents, ...shortcodes }} attempt={attempt} />
                </MarkdownArea>
            </React.Suspense>
        </ErrorBoundary>
    )
}

export default Markdown
