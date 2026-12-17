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

// Components and hooks for living examples, the same as for views; IdContext
// scopes the DOM element identifiers of custom example compositions outside
// an Example.
export * from './buildingblocks'

// The discovery model, such as for turning discovery JSON data into living
// examples using fromjson, as well as the mock data of the default help
// chapters.
export * from './models/gw'
export * from './views/help/mockdata'
