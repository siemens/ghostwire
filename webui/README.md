# Ghostwire Web App

The **new** Ghostwire UI incarnation "mark II", as a single-page web
application and using the discovery REST API directly.

- This iteration of the Ghostwire UI has been completely written from scratch
  and developed using the component-based [React](https://reactjs.org/) ("*A
  JavaScript* [sic!] *library for building user interfaces*").

- The UI uses [Siemens iX](https://ix.siemens.io) web components, in the open
  source "community" theme, for its application shell: the application header
  and menu, the containee navigator pane, the settings and about overlays, as
  well as the settings controls. The views use Ghostwire's own React
  components, styled with [Emotion](https://emotion.sh/) and themed from the
  same iX design tokens.

- Yet, the new UI bases on all the good stuff of Ghostwire's original ... *erm*
  ... "ghost" extendis on it. The wiring display is more prominent than ever, as
  is the overall structure of the communication detail information display.
  However, care has been taken to incorporate many lessons learnt while using
  the first-generation Ghostwire UI.

## User Features

- Ghostwire's trademark **wiring display finally is now the default view** for
  first-time visitors.

- **light and dark themes**: users can quickly switch between the system, light,
  and dark themes right from the application menu; the system theme follows the
  user's browser/OS preference, when available.

- detail views now list **container labels**.

- improved navigation using **"permanent" URLs** and **⛶ "zoom" buttons**: users
  can now focus on (zoom into) the communication details of a particular
  container or network namespace, even when stopping and restarting them without
  loosing their focused view. These URLs (specific displays) can be bookmarked.

- **containee navigator** listing the containees in collapsible sections by
  their kind: host, compose projects & apps, Kubernetes pods, standalone
  containers, stand-alone processes, and bind mounts.

- improved [KinD/Kubernetes IN Docker](https://kind.sigs.k8s.io/) support that shows
  and sorts Kubernetes namespaces by their KinD cluster names in the containee
  navigator. Also supports multiple KinD clusters simultaneously.

- stand-alone processes are named by their programs and command names, such as
  `node: MainThread`, and same-named processes get grouped, such as `bash ×3`,
  reducing the clutter especially from development containers.

- **discovery refresh without reloading the page** or application. Only those
  parts in the UI update when discovery information changes.

- either manual or **automatic refresh**; users can easily choose between
  different refresh intervals in the UI.

- **filtering** by containee and composer project names, using comma-separated
  substrings or regular expressions. **Filter settings are persistent.** They
  are stored in browser local storage and apply per Ghostwire service host.

- integrated **extensive help manual**.

- **Siemens iX design**, dynamically themable; downstream builds can use other
  iX themes and their own branding.

- **animations** ... rocking wires and bubbling capture buttons!

- many small UI improvements to reduce clutter and to make the amount of
  information displayed better manageable.

## Technical Merits

- the UI completely gets client-side rendered (as opposed to the v1
  server-side HTML rendering). It uses the server side only for reading the
  web app and for making discovery API REST calls. This offloads rendering to
  the clients, relieving "edgy" server systems and giving mobile device users
  pleasingly warm hands.

- UI components can be viewed and worked upon independently of the complete
  application in Storybook. Please see below for details.

- the component architecture of React improves development and maintenance of
  the Ghostwire UI. Additionally, the UI can now draw from several large eco
  systems, such as the React and Typescript eco systems.

## Eye Candy

### Wiring View

![Ghostwire Wiring UI](images/ghostwireui.png)

In case you still wonder: the number in the badge in the application header is
the number of discovered virtual IP stacks (that is, network namespaces). The
containee navigator at the left lists the containers, pods, stand-alone
processes, et cetera, using these IP stacks.

### Detail View

Users can now easily view the communication configuration of a single
container, for instance, by clicking on a container name in the wiring view or
in the containee navigator. These detail views possess their own (quasi)
permanent URLs, so they can even be bookmarked. Some day, we might even add
"like" buttons.

![Ghostwire Detail UI](images/ghostwireui-detail.png)

### Dark Mode

Switch the theme using the "Toggle theme" item at the bottom of the application
menu, right below the settings: it cycles through following the system
preference, light, and dark.

![Dark Mode](images/dark-theme.png)

## Serving from Different URLs (Paths)

The Ghostwire UI is...

1. an SPA – **S**ingle **P**age **A**pplication,
2. and uses (React) DOM routing, where the UI has multiple URL paths which
   select the particular view to be shown.

As the same SPA has multiple URL paths, this needs some help on the side of the
application server in order to correctly handle user bookmarking individual URL
paths and reloading from any view. Regardless of the URL path, the server must
serve the same `index.html` for kickstarting the app; yet at the same time, this
app must be able to correctly reference all its further assets, such as the app
Javascript code (chunks), browser favicon, et cetera – even from sub
directories.

In principle, this situation can be handled using the HTML `<base href="...">`
element: it specifies for all *relative* URLs the base URL – *basename* – to
address relative to. (Please watch pitfalls when using query-only and hash-only
URLs, as these are also subject to the base URL).

In case of the Ghostwire UI there are unfortunately an important complication:
the same UI must be deployable using different base URLs *at the same time*, so
it's not possible to create a fixed build. For instance, on an Industrial Edge
Device (IED) the Ghostwire UI should be reachable via:

1. directly at port `:5001` (Edgeshark packet capture service),
2. at `/edgeshark` behind an IED's reverse proxy.

The solution deployed by our Ghostwire UI is thus as follows:

- `package.json` declares `"homepage": "."`.
- `public/index.html` now references all assets...
  - ...*in the production build* using relative URLs, such as
    `./static/js/main.hash.chunk.js`. This is important in order to correctly
    reference assets behind different base URLs.
  - ...*during development* using absolute URL paths, such as
    `/static/js/main.hash.chunk.js`. This is fine for serving via `yarn start`
    with its development server.
- moreover, `public/index.html` sets the base URL of the app...
  - ...*in the production build* as `<base href="./" />`. While this looks, erm,
    counter-productive we'll fix this when serving `index.html` from the
    Ghostwire service by replacing it on-the-fly with the correct base URL.
    > The takeaway message here is that the Ghostwire server must dynamically
    > rewrite the base href settings depending on the (original!) URL on which
    > `index.html` gets served.
  - ...*during development* as `<base href="/" />`, where it matches with what
    the development server uses as the base URL.
- for our `<Router>` component (DOM router) we pick up the base ("basename") as
  defined in `index.html` and use it for correctly setting the `basename`
  property: this ensures that the router component correctly figures out the
  app-local view path from the current URL. See `utils/basename` for how the
  basename value gets derived from the `<base href="...">` element.

## Development

- `nodejs` and `yarn` 4 (via corepack) installed. And yes, you need `yarn` and
  not just plain `npm`, as this is a yarn workspace.

- to read and develop individual Ghostwire UI components outside the full-blown
  application: `yarn storybook`, then navigate to <http://localhost:6006>.

- to develop and serve the Ghostwire UI web app: `yarn dev`, make sure you
  have the Ghostwire service running on port 5000 and then navigate to
  <http://localhost:3400> to load the Ghostwire web app.

- to develop and test the static build serving with correct base href handling
  behind rewriting proxies, run both
  
  `python3 -m fakegw.server`
  
  `python3 -m fakegw.ingress`,
  
  then navigate to <http://localhost:5556> to see how things break – hopefully
  they do not!

- to build a static distributable in `build/`: `yarn build`.

- to build with different themes and branding: `VITE_APP_CONFIG=<config
  module> yarn build`, optionally with `VITE_APP_INDEX_HTML=<page shell>`;
  please see [Downstream
  Distributions](../docs/downstream.md#web-ui-themes-branding-and-extensions).

- to lint and type-check: `yarn lint` and `yarn typecheck`, which covers the
  packages, the end-to-end tests, as well as the app configuration overlay of
  the `branded` end-to-end tests; `yarn typecheck:e2e` checks only the
  end-to-end tests, and `yarn typecheck:overlay` only the overlay.

- to run the end-to-end tests: `yarn e2e` against a mocked discovery service,
  and `yarn e2e:live` against a real Ghostwire service; please see [End-to-End
  Tests](#end-to-end-tests) below.

- to regenerate the icon components from their SVG sources: `yarn icons`;
  please see [icons/README.md](icons/README.md). The SVG optimizer `svgo` used
  here depends on a `css-what` with security advisories, so `package.json`
  forces the fixed `css-what` 8.1 via `resolutions`. Drop this resolution as
  soon as `@svgr/plugin-svgo` brings an `svgo` depending on `css-what` 8.1 or
  later.

## End-to-End Tests

The [Playwright](https://playwright.dev) end-to-end tests in `e2e/` come in two
suites, which can also be run from the repository root using `make e2e` and
`make e2e-live`:

- `yarn e2e` tests the web UI's behavior in detail against fixed, repeatable
  discovery data: the tests intercept the discovery API requests and answer them
  with the mock data in `packages/ghostwire-ui/src/models/gw/mock/mockdata.json`,
  or deliberately with errors and never-ending requests. It builds and serves two
  production builds of the web app (see `playwright.config.ts`):
  - the OSS web app on port 4173, tested by the specs in `e2e/mocked/`: the views,
    containee navigator, process and network interface details, help and its
    search, settings, about, capture links, screenshots, and the error handling
    of failing or hanging discoveries;
  - the example downstream build with the configuration overlay in
    `e2e/branded/overlay/` on port 4174, tested by the specs in `e2e/branded/`:
    its iX theme, fonts, branding, favicon, page shell, About tabs, help
    chapters with living examples, and auto-refresh intervals.

- `yarn e2e:live` tests what only a real Ghostwire service shows (see
  `playwright.live.config.ts` and `e2e/live/`). It needs Docker: it builds the
  service image with the current web UI and then starts it together with two
  well-known test containers, using `e2e/live/docker-compose.yaml`. The tests
  check the brand passed via `--brand`, the deep links into help chapters and
  containee details, the discovery of the test containers, of a forwarded host
  port, and of the service's dual-stack socket, the discovery engine version, and the web UI behind a
  path-rewriting reverse proxy, emulated by the tests using an
  `X-Forwarded-Prefix` header. As all tests share the same service, they run
  one after another.
  - `GW_E2E_IMAGE` tests an already built image instead of building one.
  - `GW_E2E_PORT` (default 5099) and `GW_E2E_FORWARDED_PORT` (default 5098)
    change the host ports of the service and of the forwarded test port.
  - The test of the forwarded host port skips itself when the container engine
    doesn't run in the host's initial network namespace, such as in the dev
    container, where Docker runs in a network namespace of its own.
  - The live tests keep their results in `test-results-live/` instead of
    `test-results/`, and on CI their report in `playwright-report-live/`
    instead of `playwright-report/`.

Don't run both suites at the same time, as Chromium aborts loading resources
when the live tests create or remove their Docker networks. CI runs both suites
one after the other in the "Web UI End-to-End Tests" job and uploads their
reports.

## Ghostwire Discovery Information Model

The UI uses its own discovery information model which is closely modelled after
the Ghostwire discovery service API information model. However, the UI's model
is geared towards efficient navigation between on objects the model is made of.
For instance, while network namespace reference their embraced (primitive)
containees, these containees also back-reference the network namespace they're
contained (well, confined) in.

For more details, please refer to the introduction in Storybook: `yarn
storybook` is your friend here.

## No Redux

You might wonder why the UI implementation doesn't use
[Redux](https://redux.js.org/)? As it is, the Redux architecture cannot handle
recursive state information: yet Ghostwire's discovery information model makes
heavy use of (indirect) recursive object references, such as between network
namespaces and containees, between namespaces and network interfaces, between
related network interfaces, et cetera. This allows fast navigation on the
discovery information. Using Redux would required a complete remodelling with
questionable outcome, making navigation on the information model awkward and
extremely cumbersome.

## Overall Project Structure

This directory is a yarn workspace with two packages:

- `packages/ghostwire-ui/` – the `ghostwire-ui` library that downstream web
  apps can use, please see [Downstream
  Distributions](../docs/downstream.md#own-web-app-using-the-library).
  - `src/`
    - `app/` – the App component which stitches everything together, as well
      as `createGhostwireApp` and the theme creation. The chaos starts here. The
      individual views are to be found in `views/`.
    - `components/` – many, many nice React components making up Ghostwire's
      new UI. Please see below on a list of OpenSource components used in this
      project, and their licenses.
    - `hooks/` – useful React hooks.
    - `icons/` – Typescript'ed SVG icons for immediate use in the UI; please
      note that we don't package the SVG icon source files directly, but instead
      use only their SVG paths and cleanly re-package them. See `yarn icons` as
      well as the top-level `icon/` directory for details. `icons/ix/` contains
      the generated Siemens iX icons, and the generated `icons/index.ts`
      exports all icons as `ghostwire-ui/icons`.
    - `models/gw/` – Ghostwire's information model, ready for easy navigation
      because it has the JSON textual references resolved into JS object
      references. Also contains the conversion from JSON into the final and
      easily navigatable object mess.
    - `styles/` – the Ghostwire-specific theme palette elements, the theme
      options derived from the iX design tokens, Ghostwire's few own colors in
      `themes/colors.ts` (the only place where the lint configuration allows
      raw colors), and the iX CSS in the `ix` cascade layer.
    - `utils/` – misc. non-component things.
    - `views/` – the individual views/routes of the Ghostwire UI.
    - `index.ts` – the public API of the library; `help.ts` – the help kit
      `ghostwire-ui/help`; `buildingblocks.ts` – the building blocks of views
      and living examples, which both export, while the parts of the app shell
      stay internal.
  - `vite.js` – the Vite plugin preset for apps using the library.
  - `.storybook/` – the Storybook configuration; the stories live next to their
    components.
- `packages/app/` – the OSS web app that gets embedded into the Gostwire
  service binary.
  - `src/` – the app's entry point and default app configuration.
  - `public/` – static assets needed for the Ghostwire UI when generating a
    static build as well as running the development server.
- `build/` – the output directory for a static build after running `yarn build`.
- `e2e/` – the Playwright end-to-end tests, see [End-to-End
  Tests](#end-to-end-tests): `mocked/` against mocked discovery data,
  `branded/` against the example downstream build, and `live/` against a real
  Ghostwire service.
- `fakegw/` – contains development helpers in form of a static build and
  discovery API server (note: needs a running Ghostwire instance) as well as a
  rewriting proxy server. They are used to test the general mechanics of
  handling dynamic base hrefs.
- `icons/` – icon SVG sources. Please note that these sources are not directly
  included in the web bundle. In the sources, we use Typescript SvgIcon
  components instead. These are generated from the SVG icon sources in this
  directory by running `yarn icons` in this directory.
- `images/` – app screenshots. Please note that the app icons are to be found in
  `icons/` instead.
- `mock/` – supplemental stuff to set up a set of example containers with weird
  wirings. Also to be used for generating mock discovery data from such a
  running example configuration.
- `webui.go` – the Go package embedding `build/` into the service binary.

## Licenses

- The Ghostwire client UI is Copyright (c) Siemens AG 2023 and licensed under
  the MIT License, see also [LICENSE](../LICENSE).
- The following components in `packages/ghostwire-ui/src/` are open source
  components from the [lxkns](https://github.com/thediveo/lxkns) project, and
  have been licensed under the MIT License to this project:
  - `components/`
    - `discovery/`
    - `dynvars/`
    - `extlink/`
    - `helpviewer/`
    - `idcontext/`
    - `markdown/` (formerly `muimarkdown/`)
    - `refresher/`
  - `hooks/id/`
- The icons in `packages/ghostwire-ui/src/icons/ix/` are generated from the
  [Siemens iX icons](https://github.com/siemens/ix-icons), licensed under the
  MIT License.

## Useful Survival References

- [React Typescript
  Cheatsheet](https://react-typescript-cheatsheet.netlify.app/docs/basic/setup/)
- Jake Archibald's SVG Optimizer with the missing GUI for optimizing bloated SVG
  files: [SVGOMG](https://jakearchibald.github.io/svgomg/)
