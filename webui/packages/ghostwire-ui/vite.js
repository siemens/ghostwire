// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

// Vite preset for building apps from the Ghostwire UI library sources; plain
// JavaScript, as Node doesn't strip types from modules inside node_modules.

import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

// Imports the named build-time dependency. When the library is linked from
// outside the app, such as via "portal:" to a sibling checkout, its
// dependencies are installed in the app's node_modules instead, so then
// resolve them from the app's directory.
const importDependency = async (name) => {
    try {
        return await import(name)
    } catch (err) {
        if (err?.code !== 'ERR_MODULE_NOT_FOUND') {
            throw err
        }
        const require = createRequire(path.join(process.cwd(), 'package.json'))
        return await import(pathToFileURL(require.resolve(name)).href)
    }
}

// Imports the default export of the named build-time dependency.
const load = async (name) => {
    const def = (await importDependency(name)).default
    return typeof def === 'function' || typeof def?.default !== 'function' ? def : def.default
}

const [
    mdx, svgr,
    remarkGfm, remarkImages, remarkTextr, remarkGEmoji,
    textrTypoApos, textrTypoQuotes, textrTypoPossPluralsApos, textrTypoEllipses, textrTypoNumberEnDashes,
    rehypeSlug,
] = await Promise.all([
    '@mdx-js/rollup', 'vite-plugin-svgr',
    'remark-gfm', 'remark-images', 'remark-textr', 'remark-gemoji',
    'typographic-apostrophes', 'typographic-quotes', 'typographic-apostrophes-for-possessive-plurals',
    'typographic-ellipses', 'typographic-en-dashes',
    'rehype-slug',
].map(load))

// There's only typographic-em-dashes that covers US typographic style, but no
// need for a full-blown npm module just to get European en dash typography.
const textrTypoEnDashes = (input) => {
    return input
        .replace(/ -- /gim, ' – ')
}

/** @type {Readonly<import('@mdx-js/rollup').Options>} */
export const mdxConfiguration = {
    remarkPlugins: [
        remarkGfm,
        remarkImages,
        remarkGEmoji,
        [remarkTextr, {
            plugins: [
                textrTypoApos,
                textrTypoQuotes,
                textrTypoPossPluralsApos,
                textrTypoEllipses,
                textrTypoNumberEnDashes,
                textrTypoEnDashes,
            ],
            options: {
                locale: 'en-us'
            }
        }],
    ],
    rehypePlugins: [
        rehypeSlug,
    ],
}

// Packages that must be present only once in an app, even when the library
// gets linked from outside the app, such as via "portal:".
const singletons = [
    'react',
    'react-dom',
    'react-router-dom',
    '@emotion/react',
    '@emotion/styled',
    '@siemens/ix',
    '@siemens/ix-icons',
    '@siemens/ix-react',
    'jotai',
]

/**
 * Returns the MDX plugin compiling the help and about contents, but not the
 * MDX sources imported verbatim using Vite's "?raw" suffix, such as for
 * searching the help; @mdx-js/rollup otherwise ignores the query.
 *
 * @returns {import('vite').Plugin}
 */
const mdxPlugin = () => {
    const plugin = mdx(mdxConfiguration)
    const transform = plugin.transform
    return {
        enforce: 'pre',
        ...plugin,
        transform(value, id) {
            return /\?(?:.*&)?raw(?:&|$)/.test(id) ? undefined : transform.call(this, value, id)
        },
    }
}

// The library's root directory, with symbolic links resolved.
const libraryRoot = path.dirname(fileURLToPath(import.meta.url))

// Whether the specified source file of the library, relative to its root and
// using "/" separators, gets imported at runtime, by apps or Storybooks. These
// are the sources included in the library's package, see "files" in
// package.json.
const isRuntimeSource = (file) =>
    /\.(?:tsx?|mdx)$/.test(file)
    && !file.endsWith('.d.ts')
    && !file.endsWith('.stories.tsx')
    && !/^src\/[^/]*\.mdx$/.test(file)
    && !file.startsWith('src/stories/')

// Whether the specified source file belongs to the Storybook harness, which
// only Storybooks import, but never apps.
const isHarnessSource = (file) => file.startsWith('src/storybook/')

// Returns the ESM import and export statements of the specified MDX source,
// that is, its paragraphs starting with "import" or "export" outside of fenced
// code blocks. scanLibrary uses this to find the runtime imports of the
// library's MDX sources, such as the help chapters and about content: Vite's
// JavaScript parser can't parse MDX's Markdown and JSX content, but can parse
// these statements on their own, and dependencies imported only from MDX
// sources need pre-bundling, too.
const mdxESM = (source) => {
    const statements = []
    let fence = null
    let paragraph = null
    for (const line of source.split(/\r?\n/)) {
        const fenceStart = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1]
        if (fence) {
            if (fenceStart?.[0] === fence[0] && fenceStart.length >= fence.length) {
                fence = null
            }
        } else if (fenceStart) {
            fence = fenceStart
            paragraph = null
        } else if (paragraph) {
            if (line.trim() === '') {
                statements.push(paragraph.join('\n'))
                paragraph = null
            } else {
                paragraph.push(line)
            }
        } else if (/^(?:import|export)\b/.test(line)) {
            paragraph = [line]
        }
    }
    if (paragraph) {
        statements.push(paragraph.join('\n'))
    }
    return statements.join('\n\n')
}

// Whether the specified import specifier is a bare import of JavaScript from a
// dependency, unlike relative imports, imports with queries, such as "?raw",
// and imports of other assets, such as CSS.
const isBareJSImport = (specifier) =>
    !/^(?:[./]|[a-z][a-z\d+.-]*:)/i.test(specifier)
    && !specifier.includes('?')
    && !/\.(?:css|less|sass|scss|styl|stylus|pcss|postcss|sss|json|svg)$/.test(specifier)

// Returns the bare runtime imports of the specified module, skipping type-only
// import and export declarations as well as comments. It keeps imports with
// only inline type specifiers, such as "import { type Foo } from 'foo'", as
// with "verbatimModuleSyntax" these still import their module.
const runtimeImports = (parseSync, filename, source) => {
    const lang = filename.endsWith('.mdx') ? 'jsx' : filename.endsWith('.tsx') ? 'tsx' : 'ts'
    const { program, module, errors } = parseSync(filename, source, { lang })
    const specifiers = []
    for (const node of program.body) {
        if ((node.type === 'ImportDeclaration' && node.importKind !== 'type')
            || ((node.type === 'ExportNamedDeclaration' || node.type === 'ExportAllDeclaration')
                && node.source && node.exportKind !== 'type')) {
            specifiers.push(node.source.value)
        }
    }
    for (const { moduleRequest: { start, end } } of module.dynamicImports) {
        const literal = /^(['"`])([^'"`$]*)\1$/.exec(source.slice(start, end))
        if (literal) {
            specifiers.push(literal[2])
        }
    }
    return { imports: specifiers.filter(isBareJSImport), errors }
}

// Returns the paths of all files below the specified directory, relative to
// the library's root and using "/" separators, in a well-defined order.
const libraryFiles = async (dir) => {
    const entries = await readdir(path.join(libraryRoot, dir), { recursive: true, withFileTypes: true })
    return entries
        .filter(entry => entry.isFile())
        .map(entry => path.relative(libraryRoot, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
        .sort()
}

/**
 * Returns the library's version, a hash of its package.json and sources, and
 * the bare runtime imports of its sources imported by apps as well as of its
 * Storybook harness, together with any sources that couldn't be parsed.
 */
const scanLibrary = async () => {
    const { parseSync } = await importDependency('vite')
    const hash = createHash('sha256')
    const imports = new Set()
    const harnessImports = new Set()
    const unparsable = []
    const packageJSON = await readFile(path.join(libraryRoot, 'package.json'))
    hash.update(packageJSON)
    for (const file of await libraryFiles('src')) {
        const content = await readFile(path.join(libraryRoot, file))
        hash.update(`\0${file}\0`).update(content)
        if (!isRuntimeSource(file)) {
            continue
        }
        const source = content.toString('utf8')
        const result = runtimeImports(parseSync, file, file.endsWith('.mdx') ? mdxESM(source) : source)
        const found = isHarnessSource(file) ? harnessImports : imports
        result.imports.forEach(specifier => found.add(specifier))
        if (result.errors.length) {
            unparsable.push(file)
        }
    }
    return {
        version: JSON.parse(packageJSON.toString('utf8')).version,
        hash: hash.digest('hex').slice(0, 12),
        imports: [...imports].sort(),
        harnessImports: [...harnessImports].filter(specifier => !imports.has(specifier)).sort(),
        unparsable,
    }
}

/**
 * Returns the Vite plugin configuring the resolution and pre-bundling of the
 * library and its dependencies.
 *
 * When apps link the library from outside their workspace, such as via
 * "portal:" with "resolve.preserveSymlinks", or install it, it resolves inside
 * their node_modules. Then the dev server must not pre-bundle the library
 * itself, as the bundling would fail on its MDX and "?raw" imports, but needs to
 * pre-bundle all of the library's dependencies, as it serves the dependencies
 * imported from node_modules otherwise as they are, which fails for CommonJS
 * modules. And as the dev server serves the library's sources as immutable,
 * with the hash of the app's lockfile and Vite configuration, the plugin's name
 * then includes the library's version and the hash of its sources, so that
 * browsers get its new sources after upgrades or other changes.
 *
 * Storybooks additionally pre-bundle the dependencies of the library's
 * Storybook harness, as otherwise the harness would get Storybook modules of its
 * own, unlike the pre-bundled Storybook addons; ghostwireStorybook() in
 * storybook-main.js switches this on using the plugin's "api.storybook".
 *
 * @returns {import('vite').Plugin}
 */
const libraryPlugin = () => {
    const plugin = {
        name: 'ghostwire-ui',
        api: { storybook: false },
        async config(config, { command }) {
            const resolve = { dedupe: singletons }
            const inNodeModules = libraryRoot.split(path.sep).includes('node_modules')
            if (command !== 'serve' || (!inNodeModules && config.resolve?.preserveSymlinks !== true)) {
                return { resolve }
            }
            const { version, hash, imports, harnessImports, unparsable } = await scanLibrary()
            if (unparsable.length) {
                this.warn(`cannot determine all dependencies to pre-bundle from: ${unparsable.join(', ')}`)
            }
            plugin.name = `ghostwire-ui@${version}+${hash}`
            return {
                resolve,
                optimizeDeps: {
                    exclude: ['ghostwire-ui'],
                    include: plugin.api.storybook ? [...imports, ...harnessImports] : imports,
                },
            }
        },
    }
    return plugin
}

/**
 * Returns the Vite plugins required for building apps using the Ghostwire UI
 * library: compiling the MDX help and about contents, SVG React components,
 * deduplicating singleton dependencies, and pre-bundling the library's
 * dependencies when serving apps with the library in their node_modules, see
 * libraryPlugin. Apps additionally need to use the React plugin from
 * @vitejs/plugin-react.
 *
 * @returns {import('vite').PluginOption[]}
 */
export const ghostwireUI = () => [
    mdxPlugin(),
    svgr({
        svgrOptions: {
            icon: true,
        },
    }),
    libraryPlugin(),
]

export default ghostwireUI
