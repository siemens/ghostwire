// (c) Siemens AG 2023, 2026
//
// SPDX-License-Identifier: MIT

import { glob } from 'glob'
import fs from 'fs'
import { createRequire } from 'module'
import path from 'path'
import { transform } from '@svgr/core'
import { 
    identifier, 
    importDeclaration,
    importSpecifier,
    jsxAttribute,
    jsxClosingElement,
    jsxElement,
    jsxIdentifier,
    jsxOpeningElement,
    jsxSpreadAttribute,
    stringLiteral,
} from '@babel/types'

// generates Typescript <SvgIcon>s from icons/**/*.svg and writes them to
// packages/ghostwire-ui/src/icons/**/*.tsx files. Additionally, generates
// <SvgIcon>s from the Siemens iX icons listed below and writes them to
// packages/ghostwire-ui/src/icons/ix/*.tsx files. Finally, generates the
// packages/ghostwire-ui/src/icons/index.ts module exporting all icons, which
// is the "ghostwire-ui/icons" export of the library.
const sourcedir = 'icons'
const destdir = 'packages/ghostwire-ui/src/icons'
const ixdestdir = path.join(destdir, 'ix')
// the module with the <SvgIcon> component the generated icons use.
const svgIconModule = 'packages/ghostwire-ui/src/components/svgicon'

// The (MIT-licensed) Siemens iX icons used by Ghostwire, see also:
// https://ix.siemens.io/docs/icons/icon-library
const ixIcons = [
    'about',
    'arrow-down',
    'bookmark',
    'chevron-down',
    'chevron-right',
    'chevron-up',
    'clear',
    'cogwheel',
    'command-line',
    'double-chevron-left',
    'double-chevron-right',
    'error-filled',
    'filter',
    'full-screen',
    'hourglass-start',
    'info',
    'label',
    'light-dark',
    'more-menu',
    'open-external',
    'question',
    'question-filled',
    'radio-waves',
    'refresh',
    'refresh-cancelled',
    'reload',
    'runtime-settings',
    'search',
    'success-filled',
]

/**
 * Returns the Typescript source of an <SvgIcon> component with the specified
 * name, rendering the specified SVG, to be written to the specified
 * destination file.
 *
 * The component renders its icon with a "data-icon" attribute naming the icon
 * by its destination path relative to the icons directory and without
 * extension, such as "groups/AppProject", so that tests can locate icons
 * independent of their SVG shapes.
 *
 * As Siemens iX icons come in different sizes, their SvgIcon components keep
 * the original viewBox. And as the iX icon component colors all iX icon
 * shapes using the current color, their SvgIcon components drop all fill
 * colors, so that they inherit the current color too.
 */
const svgIcon = (svgicon, { componentName, comment, dsticon, ix = false, url }) => transform(svgicon, {
    dimensions: false,
    typescript: true,
    plugins: [
        '@svgr/plugin-svgo',
        '@svgr/plugin-jsx',
    ],
    // Additionally drop the iX icon descriptions, which are just the icon names.
    ...(ix ? {
        svgoConfig: {
            plugins: [{
                name: 'preset-default',
                params: {
                    overrides: {
                        removeViewBox: false,
                        removeDesc: { removeAny: true },
                    },
                },
            }],
        },
    } : {}),
    // Apply custom transformations, to get rid of some path attributes
    // we don't want to ever show up in our icons; for the general
    // configuration, see also:
    // https://github.com/gregberge/svgr/tree/master/packages/plugin-jsx
    jsx: {
        babelConfig: {
            plugins: [
                [
                    '@svgr/babel-plugin-remove-jsx-attribute', ix ? {
                        'elements': ['svg', 'g', 'circle', 'ellipse', 'rect', 'path', 'polygon'],
                        'attributes': ['width', 'height', 'color', 'overflow', 'style', 'fill'],
                    } : {
                        'elements': ['svg', 'circle', 'rect', 'path'],
                        'attributes': ['width', 'height', 'color', 'overflow', 'style'],
                    }
                ],
            ],
        },
    },
    template: ({ componentName, jsx }, { tpl }) => {
        // This is our template function for specifically rendering to
        // our needs:
        // - only "inner" SVG elements, without the outer <svg> element;
        //   we're going to use <SvgIcon> to wrap everything.
        // - we're passing the properties to the <SvgIcon>.
        const viewBox = ix && jsx.openingElement.attributes.find(
            attr => attr.type === 'JSXAttribute' && attr.name.name === 'viewBox')?.value?.value
        const iconName = path.relative(destdir, dsticon).replace(/\.tsx$/, '').split(path.sep).join('/')
        const wrappedJSX = jsxElement(
            jsxOpeningElement(jsxIdentifier('SvgIcon'), [
                jsxAttribute(jsxIdentifier('data-icon'), stringLiteral(iconName)),
                ...(viewBox ? [jsxAttribute(jsxIdentifier('viewBox'), stringLiteral(viewBox))] : []),
                jsxSpreadAttribute(identifier('props')),
            ]),
            jsxClosingElement(jsxIdentifier('SvgIcon')),
            jsx.children, // skips the outer <svg> on purpose!
            false)
        const svgIconPropsSpecifier = importSpecifier(identifier('SvgIconProps'), identifier('SvgIconProps'))
        svgIconPropsSpecifier.importKind = 'type'
        const svgIconImport = importDeclaration([
            importSpecifier(identifier('SvgIcon'), identifier('SvgIcon')),
            svgIconPropsSpecifier,
        ], stringLiteral(path.relative(path.dirname(dsticon), svgIconModule).split(path.sep).join('/')))
        if (!url) {
            return tpl`${comment}
${svgIconImport}

export const ${componentName} = (props: SvgIconProps) => ${wrappedJSX}
`
        }
        return tpl`${comment}
${svgIconImport}

export const ${componentName} = (props: SvgIconProps) => ${wrappedJSX}

/** SVG data URL of this icon, such as for use in Siemens iX components. */
export const ${componentName + 'Url'} = ${stringLiteral(url)}
`
    },
}, {
    componentName,
})

/**
 * Returns the specified (Ghostwire) SVG icon as an optimized SVG data URL,
 * as Siemens iX components expect icons in form of names or data URLs. The
 * same attributes get dropped as from the SvgIcon components. As iX icons fill
 * all paths with the icon color, invisible unstroked paths without any fill,
 * such as bounding boxes, get dropped.
 */
const svgDataUrl = async (svgicon) => {
    const svg = await transform(svgicon, {
        dimensions: false,
        icon: true,
        plugins: ['@svgr/plugin-svgo'],
    })
    const markup = svg.trim()
        .replace(/\s(width|height)="[^"]*"/g, (attr, name, offset) =>
            offset < svg.trim().indexOf('>') ? '' : attr)
        .replace(/\s(color|overflow|style)="[^"]*"/g, '')
        .replace(/<path(?=[^>]*\sfill="none")(?![^>]*\sstroke=)[^>]*\/>/g, '')
    return `data:image/svg+xml;utf8,${markup}`
}

const writeIcon = (dsticon, tsxicon) => {
    fs.mkdirSync(path.dirname(dsticon), { recursive: true })
    fs.writeFileSync(dsticon, tsxicon)
}

const svgs = await glob(path.join(sourcedir, '**/*.svg'))
for (const srcicon of svgs) {
    const dsticon = path.join(destdir, path.relative(sourcedir, srcicon))
        .replace(/\.svg$/, '.tsx')
    console.log(srcicon, '-->', dsticon)
    // Give more sensible component names, directly derived from the
    // original .svg filename in CamelCase (and as opposed to svgr's
    // very opinionated camelCasing).
    const svgicon = fs.readFileSync(srcicon)
    writeIcon(dsticon, await svgIcon(svgicon, {
        componentName: path.basename(srcicon, '.svg') + 'Icon',
        comment: `// autogenerated from icon svg file "${srcicon}", do not edit`,
        dsticon,
        url: await svgDataUrl(svgicon),
    }))
}

// The iX icons directory contains only generated icons, so start afresh in
// order to not keep icons that aren't used anymore.
fs.rmSync(ixdestdir, { recursive: true, force: true })
const require = createRequire(import.meta.url)
const ixsvgdir = path.dirname(require.resolve(`@siemens/ix-icons/svg/${ixIcons[0]}.svg`))
const ixversion = JSON.parse(fs.readFileSync(path.join(ixsvgdir, '..', 'package.json'), 'utf8')).version
for (const name of ixIcons) {
    const basename = name.split('-').map(part => part[0].toUpperCase() + part.slice(1)).join('')
    const dsticon = path.join(ixdestdir, `${basename}.tsx`)
    console.log(`iX icon ${name} -->`, dsticon)
    writeIcon(dsticon, await svgIcon(fs.readFileSync(path.join(ixsvgdir, `${name}.svg`)), {
        componentName: `${basename}Icon`,
        comment: `// autogenerated from Siemens iX icon "${name}" (@siemens/ix-icons ${ixversion}, MIT), do not edit`,
        dsticon,
        ix: true,
    }))
}

// Exports all icons from the icons index module; icons with the same names in
// different directories, such as containees/ComposerProject and
// groups/ComposerProject, get exported only from the first directory.
const iconModules = (await glob(path.join(destdir, '**/*.tsx'), { posix: true }))
    .map(icon => path.posix.relative(destdir.split(path.sep).join('/'), icon).replace(/\.tsx$/, ''))
    .sort()
const exportedIcons = new Map()
const iconExports = iconModules.map(icon => {
    const name = path.posix.basename(icon)
    const exportedFrom = exportedIcons.get(name)
    if (exportedFrom) {
        return `// ${icon}: same icon names as ${exportedFrom}`
    }
    exportedIcons.set(name, icon)
    return `export * from './${icon}'`
})
const indexModule = path.join(destdir, 'index.ts')
console.log('icon exports -->', indexModule)
fs.writeFileSync(indexModule, [
    '// autogenerated by genicons.js, do not edit;',
    '// all icons of the Ghostwire UI library, the "ghostwire-ui/icons" export.',
    ...iconExports,
    '',
].join('\n'))
