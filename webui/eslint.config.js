import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

// The CSS named colors, see https://www.w3.org/TR/css-color-4/#named-colors.
const cssNamedColors = `
    aliceblue antiquewhite aqua aquamarine azure beige bisque black
    blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse
    chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan
    darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta
    darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen
    darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink
    deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen
    fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey
    honeydew hotpink indianred indigo ivory khaki lavender lavenderblush
    lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow
    lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen
    lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime
    limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid
    mediumpurple mediumseagreen mediumslateblue mediumspringgreen
    mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin
    navajowhite navy oldlace olive olivedrab orange orangered orchid
    palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff
    peru pink plum powderblue purple rebeccapurple red rosybrown royalblue
    saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue
    slateblue slategray slategrey snow springgreen steelblue tan teal thistle
    tomato turquoise violet wheat white whitesmoke yellow yellowgreen
`.trim().split(/\s+/)

// Selector regexps matching raw colors in strings: hex colors, color functions
// with literal components, and CSS named colors. As esquery ends regexps at the
// first "/", they must not contain any.
const hexOrFunctionColor = '/' + String.raw`(?:^|[\s(,:])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])`
    + '|' + String.raw`\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(\s*[-+.\d]` + '/'
const namedColor = `/^(?:${cssNamedColors.join('|')})$/i`
const rawColorMessage = 'Use the colors of the theme palette instead of raw colors;'
    + ' Ghostwire\'s own colors go into packages/ghostwire-ui/src/styles/themes/colors.ts.'

export default defineConfig([
    globalIgnores(['**/dist', 'build', 'build-branded', '**/coverage', '**/storybook-static', '.yarn']),
    {
        files: ['**/*.{ts,tsx}'],
        extends: [
            js.configs.recommended,
            tseslint.configs.recommended,
            reactHooks.configs.flat.recommended,
            reactRefresh.configs.vite,
        ],
        languageOptions: {
            ecmaVersion: 2020,
            globals: globals.browser,
        },
    },
    {
        // All colors come from the theme, which derives them from the iX design
        // tokens, except for Ghostwire's few own colors. Stories may use raw
        // colors, such as for theme overrides as in downstream builds.
        files: ['packages/*/src/**/*.{ts,tsx}', 'packages/*/.storybook/**/*.{ts,tsx}'],
        ignores: ['**/*.stories.tsx', 'packages/ghostwire-ui/src/styles/themes/colors.ts'],
        rules: {
            'no-restricted-syntax': ['error',
                { selector: `Literal[value=${hexOrFunctionColor}]`, message: rawColorMessage },
                { selector: `TemplateElement[value.raw=${hexOrFunctionColor}]`, message: rawColorMessage },
                { selector: `Literal[value=${namedColor}]`, message: rawColorMessage },
            ],
        },
    },
    {
        // Named exports only, so that modules and their users name things the
        // same, except for the default exports Storybook requires of stories.
        files: ['packages/ghostwire-ui/src/**/*.{ts,tsx}'],
        ignores: ['**/*.stories.tsx', '**/*.d.ts'],
        rules: {
            'no-restricted-exports': ['error', {
                restrictDefaultExports: {
                    direct: true, named: true, defaultFrom: true, namedFrom: true, namespaceFrom: true,
                },
            }],
        },
    },
    {
        // Playwright fixtures call "use", which isn't React's use hook.
        files: ['e2e/**/*.ts', 'playwright*.config.ts'],
        languageOptions: {
            globals: globals.node,
        },
        rules: {
            'react-hooks/rules-of-hooks': 'off',
        },
    },
])