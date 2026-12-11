// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

// Consumers type-checking the library sources and their own help chapters
// need the ambient MDX and "?raw" module declarations, which cannot be
// imported.
/// <reference types="vite/client" />
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./mdx.d.ts" />

// The help kit of the Ghostwire UI library, for writing help chapters with
// living examples, as the default help chapters do. The icons are available
// from "ghostwire-ui/icons".

// Help chapters.
export { type HelpChapter, lazyHelpChapter } from './components/helpviewer'
export { defaultHelpChapters } from './views/help/chapters'

// Shortcodes and examples; the help viewer passes the Brand, BrandIcon,
// Example, and FakeAppBar shortcodes implicitly to all help chapters.
export { Brand } from './components/brand'
export { BrandIcon } from './components/brandicon'
export { Example, type ExampleProps, FakeAppBar } from './views/help/shortcodes'
export {
    MenuBurgerIcon, NavigatorExample, type NavigatorExampleProps, WiringExample, type WiringExampleProps,
} from './views/help/examples'

// Components for living examples; IdContext scopes the DOM element
// identifiers of custom example compositions outside an Example.
export { Breadboard, type BreadboardProps } from './components/breadboard'
export { Card, type CardProps } from './components/card'
export { CardTray, type CardTrayProps } from './components/cardtray'
export { ContaineeBadge, type ContaineeBadgeProps } from './components/containeebadge'
export { IdContext, type IdContextProps } from './components/idcontext'
export { NetnsDetailCard, type NetnsDetailCardProps } from './components/netnsdetailcard'
export { NetnsPlainCard, type NetnsPlainCardProps } from './components/netnsplaincard'
export { NifBadge, type NifBadgeProps } from './components/nifbadge/NifBadge'
export { ForwardPortTable, OpenPortTable, type PortTableProps, TransportPortTable } from './components/porttable'
export { ProjectCard, type ProjectCardProps } from './components/projectcard'
export { Route, type RouteProps } from './components/route'
export { TargetCapture, type TargetCaptureProps } from './components/targetcapture'

// The discovery model, such as for turning discovery JSON data into living
// examples using fromjson, as well as the mock data of the default help
// chapters.
export * from './models/gw'
export * from './views/help/mockdata'
