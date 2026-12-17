// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

// Consumers type-checking the library sources need the ambient MDX module
// declarations, which cannot be imported.
/// <reference types="vite/client" />
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./mdx.d.ts" />

// The public API of the Ghostwire UI library.

export * from './app'
export * from './components/brand'
export * from './components/brandicon'
export * from './components/branding'
export { useDiscovery, useDiscoveryExtension } from './components/discovery'
export * from './components/dynvars'
export type { RefresherInterval } from './components/refresher'
export * from './components/svgicon'
export * from './models/gw'
export * from './styles/themes'
export { defaultAboutContent, defaultAboutTabs } from './views/about/abouttabs'

// Building blocks of additional views, see also GhostwireAppConfig.views.
export * from './buildingblocks'

// Navigation from additional views, using the app's router.
export { containeeRoute, type ContaineeView, useShowContainee } from './components/primaryroute'
export { Link, type LinkProps, useLocation, useNavigate, useParams } from 'react-router-dom'
