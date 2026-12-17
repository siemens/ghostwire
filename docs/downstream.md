# Downstream Distributions

Downstream builds (distributions) can compose their own Gostwire service
binaries and container images from this repository **without forking it**: they
keep their additions – such as further decorators, HTTP endpoints, and a
differently themed and branded web UI – in their own Go module and web UI
sources, and then build using the upstream `Dockerfile`, or using their [own
`Dockerfile`](#own-dockerfile).

The [example downstream module](https://github.com/siemens/ghostwire/tree/main/examples/downstream)
in `examples/downstream/` gets built and smoke-tested by CI, so the extension
points described here won't rot.

## Go Side

### Main Package

The Gostwire service is implemented by the reusable
[`cmd/gostwire/app`](https://pkg.go.dev/github.com/siemens/ghostwire/v2/cmd/gostwire/app)
package; the upstream `cmd/gostwire` main package is just a thin wrapper around
`app.Main(app.WithUI(webui.FS()))`. The `app` package doesn't serve any web UI
on its own: `webui.FS()` from the `github.com/siemens/ghostwire/v2/webui`
package returns the web UI that the upstream `Dockerfile` builds and embeds;
builds using their own `Dockerfile` embed their own web UI build instead, see
[Own Dockerfile](#own-dockerfile). A downstream main package looks like this:

```go
package main

import (
    "github.com/siemens/ghostwire/v2/cmd/gostwire/app"
    "github.com/siemens/ghostwire/v2/webui"

    _ "example.org/downstream/decorator/foo" // additional decorator(s)
    "example.org/downstream/endpoint"
)

var Version = "0.0.0-dev" // stamp using -ldflags "-X main.Version=..."

func main() {
    app.Main(
        app.WithName("foo"),
        app.WithDescription("foo discovery service"),
        app.WithVersion(Version),
        app.WithUI(webui.FS()),
        app.WithRoutes(endpoint.Register),
    )
}
```

Importing `app` takes care of all process-level setup, so a downstream main
package cannot forget about it: locking the initial OS thread in `init()`,
pulling in the C constructor of lxkns' mount namespace sandbox (so cgo must be
enabled), and registering the CLI flag plugins, such as `--http`, `--brand`,
`--initialcgroup`, `--debug`, and `--silent`.

The available options are:

| Option | Purpose |
| --- | --- |
| `WithName(name)` | command name in usage, `--version` output, and logs; defaults to `gostwire`. |
| `WithDescription(text)` | short description in the help, logged at start. |
| `WithVersion(version)` | version in the `--version` output and logged at start, defaults to the Ghostwire semantic version; when different, the Ghostwire version gets logged too. Discovery results always report the Ghostwire version as their creator version. |
| `WithBrand(name)` | default of the `--brand` CLI flag, that is, the brand name passed to the web UI; see [Web UI](#web-ui-themes-and-branding). |
| `WithUI(fsys)` | serves the web UI from the complete web UI build in `fsys`; `webui.FS()` returns the web UI that the upstream `Dockerfile` builds from `webappsrc` and embeds, see [Web UI](#web-ui-themes-and-branding), while builds using their own `Dockerfile` pass their own embedded web UI build, see [Own Dockerfile](#own-dockerfile). Without `WithUI`, the service serves only its HTTP endpoints. |
| `WithRoutes(fn)` | `fn(router, cmd, containerizer)` registers additional HTTP handlers with the [gorilla/mux](https://github.com/gorilla/mux) router; can be passed multiple times. |
| `WithRouteOverride(plugin, fn)` | `fn(upstream, cmd, containerizer)` returns the handler to use instead of the upstream handler of the route served by the named route plugin, see [HTTP Endpoints](#http-endpoints). |
| `WithoutRoutes(plugins...)` | removes the upstream routes served by the named route plugins, see [HTTP Endpoints](#http-endpoints). |
| `WithDiscoveryExtension(key, fn)` | adds the data returned by `fn(req, cmd, result)` as the top-level member `key` to the `/json` discovery results; can be passed multiple times, see [Extending the Discovery Results](#extending-the-discovery-results). |

Instead of `app.Main` (which handles SIGINT/SIGTERM/SIGQUIT and the exit code),
downstream main packages can also use `app.Run(ctx, opts...)` or
`app.NewRootCmd(opts...)`.

### Decorators

All upstream decorators (`decorator/all`) are always included. Additional
decorators register themselves as `decorator.Decorate` plugins in their package
`init()` functions, so the downstream main package only needs to blank-import
them:

```go
func init() {
    plugger.Group[decorator.Decorate]().Register(
        Decorate, plugger.WithPlugin("foo"))
}
```

### HTTP Endpoints

Additional endpoints get registered either using `app.WithRoutes`, or as
`app.RouteHandler` plugins. For each request, the service uses the first
registered route matching the request's method and path, registering the
routes in this order:

1. all `app.RouteHandler` plugins, including the upstream endpoints (`/json`,
   `/mobyshark`, `/mobydig`), ordered by their plugin names and optional
   placements,
2. the routes of the `app.WithRoutes` options, in the order given,
3. the web UI, if any, serving all remaining requests.

Thus, an `app.WithRoutes` route with the same method and path as an upstream
endpoint never gets used, so it can't shadow the upstream endpoint, neither by
accident nor on purpose; please see [Overriding Upstream
Endpoints](#overriding-upstream-endpoints) instead. Requests not matching an
upstream route still reach `app.WithRoutes` routes, such as requests for the
same path but a different method, or for paths below the path of a prefix
route.

In turn, `app.WithRoutes` routes always take precedence over the web UI. This
includes paths of the web UI's own views, such as `/about`: such a view then
still works when navigating inside the web UI, but not when directly loading or
reloading its URL.

Additional `app.RouteHandler` plugins get ordered among the upstream route
plugins, so they must not register the same method and path as an upstream
endpoint, as they might shadow it, depending on their plugin names.

Endpoints run discoveries using the passed containerizer:

```go
func Register(r *mux.Router, cmd *cobra.Command, cizer containerizer.Containerizer) {
    r.HandleFunc("/api/v1/foo", func(w http.ResponseWriter, req *http.Request) {
        result := gostwire.Discover(req.Context(), cizer, nil)
        // ...
    }).Methods(http.MethodGet)
}
```

#### Overriding Upstream Endpoints

The upstream endpoints are served by route handler plugins, which are
identified by their plugin names (not their URL paths):

| Route plugin name | Constant | Endpoint |
| --- | --- | --- |
| `json` | `app.RoutePluginJSON` | `GET /json`: discovery results |
| `mobyshark` | `app.RoutePluginMobyshark` | `GET /mobyshark`: capture target discovery results |
| `mobydig` | `app.RoutePluginMobydig` | `GET /mobydig`: neighborhood services websocket |

`app.WithRouteOverride(plugin, fn)` replaces the handler of the route served
by the named route plugin, keeping its method and path. `fn` gets passed the
upstream handler, so the override can call it, such as for post-processing its
response, or completely reimplement the endpoint; multiple overrides of the
same route plugin wrap each other in the order given:

```go
app.WithRouteOverride(app.RoutePluginJSON,
    func(upstream http.HandlerFunc, cmd *cobra.Command, cizer containerizer.Containerizer) http.HandlerFunc {
        return func(w http.ResponseWriter, req *http.Request) {
            w.Header().Set("X-Foo", "bar")
            upstream(w, req)
        }
    })
```

`app.WithoutRoutes(plugins...)` removes upstream routes, so their paths then get
served by additional endpoints registered using `app.WithRoutes`, such as when
reimplementing an endpoint with a different method, or otherwise by the web UI.

Overriding or removing an unknown route plugin, or both overriding and removing
the same route plugin, makes the service fail to start, so that typos as well
as renamed or dropped upstream routes don't go unnoticed.

Websocket endpoints should use
[`cmd/gostwire/wsconn`](https://pkg.go.dev/github.com/siemens/ghostwire/v2/cmd/gostwire/wsconn),
which applies the same origin checks as the upstream endpoints, including the
`--allowed-origin` CLI flag.

### Extending the Discovery Results

Downstream builds can add their own data to the discovery results of the
`/json` endpoint using `app.WithDiscoveryExtension(key, fn)`: after the
discovery, the upstream `/json` handler calls `fn` with the request (such as
for its query parameters), the root command (such as for its CLI flags), and
the discovery result, and adds the returned data as the top-level member `key`
of the discovery results. The key should be prefixed by a domain, such as
`example.org/foo`, so that it can't clash with upstream members:

```go
func ExtendDiscovery(req *http.Request, cmd *cobra.Command, result gostwire.DiscoveryResult) (any, error) {
    return newFoo(result), nil
}

// main package:
app.WithDiscoveryExtension("example.org/foo", ExtendDiscovery)
```

- **Multiple extensions:** `app.WithDiscoveryExtension` can be passed multiple
  times; the `/json` handler then calls the extenders in the order given, after
  a single discovery, adding one member per extender.
- **Upstream behavior is kept:** query parameters such as `ieappicons` keep
  working, as the upstream handler still runs the discovery.
- **Failing extenders don't fail the discovery:** an extender returning an
  error gets logged, and its member is omitted, as is a member with nil data or
  data not marshalling into JSON.
- **Invalid keys fail the start:** empty and duplicate keys, as well as the
  keys of the upstream members `metadata`, `network-namespaces`, and
  `pid-namespaces`, make the service fail to start.
- **Overrides:** an override of `app.RoutePluginJSON` keeps the extensions only
  when calling the upstream handler, such as when adding a response header.

The additional data should refer to the network namespaces using their IDs
(inode numbers), as in the `netnsid` members of the discovery results, which the
web UI's discovery model also uses; the `id` members, such as
`netns-4026531840`, are identifiers local to a single discovery result.

For string data attached to containers or network interfaces, decorators can
alternatively set container or network interface labels, which the discovery
results always contain. The web UI shows the labels of containers in their
details, except for the labels of Ghostwire, turtlefinder, whalewatcher, and
lxkns. Any other additional data needs [discovery
extensions](#discovery-extensions) in the web UI, as the web UI otherwise
ignores it.

On Industrial Edge devices, the
[`edgecore`](https://pkg.go.dev/github.com/siemens/ghostwire/v2/edgecore)
package locates the core runtime container `edge-iot-core` in the discovery
result, and reads the files inside it, resolving symbolic links inside the
container instead of the host:

```go
if core := edgecore.Container(result.Engines); core != nil {
    fsys := edgecore.RootFS(core.PID)
    confs, err := fs.ReadDir(fsys, "etc/nginx/conf.d")
    // ...
}
```

The example downstream module adds the number of processes attached to each
network namespace in `examples/downstream/endpoint/extension.go`, and shows
them in an additional view of its web app.

### Go Module

The downstream `go.mod` requires the Ghostwire module at the upstream release
to build against:

```text
module example.org/downstream

go 1.26.6

require github.com/siemens/ghostwire/v2 v2.9.0
```

For local development against a Ghostwire checkout, use a `go.work` (or a
`replace` directive):

```bash
go work init ./ghostwire ./downstream
```

## Container Image

The upstream `deployments/gostwire/Dockerfile` builds downstream images using
these build arguments and contexts:

| Build arg/context | Purpose |
| --- | --- |
| `--build-context bctxN=…` | additional Go module source (N = 1…9). |
| `MODN` | directory of module N inside the build's Go workspace, such as `./downstream`. |
| `WSDISKPATHS` | all workspace module directories, such as `./ghostwire ./downstream`. |
| `MAINPKG` | main package to build, relative to the Ghostwire module directory; defaults to `./cmd/gostwire`. For instance, `../downstream/cmd/gostwire`. |
| `--build-context webappsrc=…` | web UI sources: a yarn project whose `yarn build` writes the web UI into `build/`, see [below](#web-ui-in-container-images). |
| `VERSION` | version stamped into the Ghostwire module and the web UI. |
| `LDFLAGS`, `TAGS` | Go linker flags and build tags; when overriding `LDFLAGS`, keep `-s -w -extldflags=-static`. |

Inside the build, the Ghostwire module lives in `/ws/ghostwire` and each
additional module in `/ws/<MODN>`. When an additional module requires (or even
`replace`s) a version of another workspace module – such as the Ghostwire module
itself – the build pins that version to the workspace module. This way, the
build neither fetches the Ghostwire module nor follows `replace` directives
pointing outside the build, and the downstream module can require a Ghostwire
version that hasn't been released yet.

Everything else stays as in the upstream image: the static binary
(`xx-verify --static`), its file capabilities, the minimal root filesystem,
entrypoint, default command, and labels.

### Using `docker-build.sh`

`scripts/docker-build.sh` derives the `bctxN`, `MODN`, and `WSDISKPATHS`
arguments from the `go.work` file (use the `GOWORK` environment variable to
point to a particular one), as well as `MAINPKG` from the host path of the main
package in the `MAINPKG` environment variable. It must be run from inside the
Ghostwire module directory.

For instance, with the downstream module in `../downstream` and a workspace
file `../go.work` using `./ghostwire` and `./downstream`:

```bash
cd ghostwire
MAINPKG=../downstream/cmd/gostwire \
  scripts/docker-build.sh deployments/gostwire/Dockerfile \
    --load -t downstream \
    --build-arg VERSION=$(git describe --tags --always) \
    --build-arg LDFLAGS="-s -w -extldflags=-static -X main.Version=1.2.3" \
    --build-context webappsrc=./webui
```

The CI job building the in-repository example does:

```bash
cd ghostwire
repo="$PWD"
mkdir -p /tmp/ws
(cd /tmp/ws && go work init "${repo}" "${repo}/examples/downstream")
GOWORK=/tmp/ws/go.work MAINPKG=./examples/downstream/cmd/gostwire \
  scripts/docker-build.sh deployments/gostwire/Dockerfile \
    --load -t gostwire:downstream \
    --build-context webappsrc=./webui
examples/downstream/smoketest.sh gostwire:downstream
```

### Plain `docker buildx`

Without the script, pass all nine `bctxN` contexts, using an empty directory for
the unused ones:

```bash
mkdir -p .emptyctx
docker buildx build -f deployments/gostwire/Dockerfile \
  --build-context bctx1=../downstream --build-arg MOD1=./downstream \
  $(for n in 2 3 4 5 6 7 8 9; do echo --build-context bctx$n=.emptyctx; done) \
  --build-arg WSDISKPATHS="./ghostwire ./downstream" \
  --build-arg MAINPKG=../downstream/cmd/gostwire \
  --build-context webappsrc=./webui \
  --load -t downstream .
```

### Own Dockerfile

Downstream builds can also use their own `Dockerfile` instead of the upstream
one. Such a build compiles the downstream module like any other Go module,
fetching the Ghostwire module at the version required by the downstream
`go.mod` from the Go module proxy.

However, `webui.FS()` then can't embed any web UI: the upstream `Dockerfile`
builds the web UI into the `webui/build` directory of the Ghostwire module
sources, and only then embeds it using the `webui` build tag. As the Ghostwire
module fetched from the Go module proxy contains no web UI build, building with
the `webui` build tag fails with "pattern build: no matching files found", and
building without it serves the `webui/build` directory relative to the current
working directory of the service. Instead, the downstream module embeds its
own web UI build in its own package, and passes it using `app.WithUI`:

```go
package webui

import (
    "embed"
    "io/fs"
)

//go:embed all:build
var build embed.FS

// FS returns the web UI build that "yarn build" writes into build/.
func FS() fs.FS {
    uifs, _ := fs.Sub(build, "build")
    return uifs
}
```

```go
app.Main(
    app.WithBrand("Foo"),
    app.WithUI(webui.FS()), // the downstream webui package
    // ...
)
```

The web UI is a downstream web app using the `ghostwire-ui` library, pinned to
the same Ghostwire version as the Go module (see [Own Web App Using the
Library](#own-web-app-using-the-library)), or the upstream web UI from a
Ghostwire checkout of that version, optionally with a [configuration
overlay](#configuration-overlay). As the service's `--brand` default takes
precedence over the web UI's build-time branding, set the web UI's brand name
using `app.WithBrand`.

The `Dockerfile` then takes care of:

- building the web UI using `yarn install --immutable` and `yarn build`, and
  copying the web UI build into the `build/` directory of the embedding package
  before building the service binary. Unless the web UI sets
  `branding.version`, pass its version to `yarn build` in the
  `VITE_REACT_APP_GIT_VERSION` environment variable.
- building the service binary with cgo, as lxkns' mount namespace sandbox is a
  C constructor, and statically linked. This needs a C compiler and the C
  library, such as Debian's `gcc` and `libc6-dev`, which the `golang` images
  already contain:

  ```bash
  CGO_ENABLED=1 go build -trimpath \
    -tags osusergo,netgo \
    -ldflags "-s -w -extldflags=-static -X main.Version=1.2.3" \
    -o /gostwire ./cmd/foo
  ```

  The Ghostwire version, as logged at start and reported in the discovery
  results, comes from the build information of the required Ghostwire module
  version. Only when building against Ghostwire sources instead, such as using
  a `go.work` or `replace` directive, it is "(devel)" unless stamped using `-X
  github.com/siemens/ghostwire/v2.SemVersion=…`.
- setting the file capabilities of the service binary, so that it can run as a
  non-root user: `setcap
  "cap_sys_admin,cap_sys_chroot,cap_sys_ptrace,cap_dac_read_search,cap_dac_override,cap_net_raw,cap_net_admin+ep"`
  (from Debian's `libcap2-bin`). Copying the service binary into the final image
  keeps its file capabilities only when building using Docker Buildx.
- the final image: as the service binary is static, it needs only `/etc/passwd`
  and `/etc/group` with the non-root user, such as `nobody` with ID 65534, and
  thus can be built `FROM scratch`. The upstream image runs as user 65534 with
  `ENTRYPOINT ["/gostwire"]` and `CMD ["--http", "[::]:5000"]`, and
  additionally contains CA certificates and time zone data.

Running the image needs the same capabilities, security options, and the host
PID namespace as the upstream image, see
`deployments/gostwire/docker-compose.yaml`.

The example downstream module also comes with its own
`examples/downstream/Dockerfile`, which CI builds and smoke-tests, too. The
example's `webui` package embeds the example's own web app when built with the
`ownwebui` build tag, and otherwise returns the upstream `webui.FS()`, so that
the example builds using both `Dockerfile`s. As the example builds against the
Ghostwire sources in this repository – its `go.mod` replaces the Ghostwire
module with `../..`, and its web app links the `ghostwire-ui` library via
`portal:` – its build context is the repository root, filtered by its
`Dockerfile.dockerignore`, and it stamps the Ghostwire version, too:

```bash
docker buildx build -f examples/downstream/Dockerfile \
  --build-arg VERSION=$(git describe --tags --always) \
  --load -t gostwire:downstream-own .
SMOKETEST_TITLE=gostwire-example SMOKETEST_BRAND="Example Netview" \
  examples/downstream/smoketest.sh gostwire:downstream-own
```

## Web UI: Themes, Branding, and Extensions

The web UI consists of an application shell built from [Siemens
iX](https://ix.siemens.io) web components – application header and menu,
containee navigator pane, as well as settings and about overlays – and of views
built from Ghostwire's own React components. The whole web UI takes its colors
and fonts from the design tokens of an iX theme. The iX theme and the branding,
as well as discovery extensions, additional views, and settings, can be configured at
build time.

The web UI in `webui/` is a yarn workspace consisting of:

- `packages/ghostwire-ui`: the `ghostwire-ui` library with all components,
  views, models, hooks, icons, the themes, and `createGhostwireApp`, as well
  as the help kit `ghostwire-ui/help` and the icons `ghostwire-ui/icons` for
  writing [help chapters](#help-chapters), and `ghostwire-ui/storybook` with
  `ghostwire-ui/storybook-main` for writing [stories](#storybook),
- `packages/app`: the OSS web app, which builds into `webui/build` for embedding
  into the service binary.

> [!NOTE] `ghostwire-ui` makes no semantic versioning promise: its components,
> hooks, and types change, and get renamed, as needed. Downstream builds thus
> pin the Ghostwire commit (or tag) they build with, and their type-checks show
> any breaking changes when bumping it.

The app is created using `createGhostwireApp(config)` from `ghostwire-ui`,
where all configuration elements default to the Ghostwire defaults:

```tsx
import type { GhostwireAppConfig } from 'ghostwire-ui'

const config: GhostwireAppConfig = {
    branding: {
        name: 'Foo',               // application header, title, about, help
        icon: FooIcon,             // React component taking SvgIconProps, see below
        favicon: fooFaviconUrl,    // replaces the favicon at runtime
        about: FooAbout,           // MDX content replacing the about content
        links: [                   // legal links in a "Legal Information" tab
            { label: 'Imprint', href: 'https://example.org/imprint' },
            { label: 'Open Source Software Notices', href: 'https://example.org/oss' },
        ],
        // aboutTabs: [...],       // all About tabs instead of about and links
        version: '1.2.3',          // defaults to VITE_REACT_APP_GIT_VERSION
    },
    help: { chapters: fooHelp },   // help chapters replacing the upstream ones
    ixTheme: 'community',          // name of the iX theme, see below
    discovery: {                   // discovery extensions parsing additional data
        extensions: [fooExtension],
        refreshIntervals: [        // intervals of the auto-refresh menu
            { interval: 10_000 },
            { interval: 2 * 60_000, label: 'every 2 minutes' },
        ],
    },
    views: [fooView],              // additional views with their menu items
    settings: [fooSettings],       // additional settings tabs and fields
}

export default config
```

Brand icons are React components rendering the icon's SVG elements inside the
`SvgIcon` component of `ghostwire-ui`, which sizes and colors them like all
other icons of the web UI; `SvgIcon` defaults to a 24×24 view box, unless
specified otherwise using its `viewBox` property:

```tsx
import { SvgIcon, type SvgIconProps } from 'ghostwire-ui'

export const FooIcon = (props: SvgIconProps) =>
    <SvgIcon {...props}><path d="M12 2 2 22h20z" /></SvgIcon>
```

The whole web UI derives its colors, fonts, and type scale from the design
tokens of the [Siemens iX](https://ix.siemens.io) theme named by `ixTheme`,
which defaults to the open source "community" theme. This applies to the iX
components of the application shell as well as to Ghostwire's own views, so
there are no separate theme options for the views. In the community theme,
Ghostwire uses the Roboto and Roboto Mono fonts instead of the community
theme's Arial and Courier New fonts; other iX themes, such as brand themes,
keep their own fonts. The web UI keeps the `data-ix-theme` and
`data-ix-color-schema` attributes of the document in sync with the selected iX
theme and light or dark mode.

Downstream builds change the look of the web UI either by:

- adjusting individual design tokens of the iX theme, using CSS rules for the
  iX theme's selectors, such as `[data-ix-theme=community][data-ix-color-schema=light]`,
  in a cascade layer after the `ix` layer of the iX styles; for instance,
  `examples/downstream/webui/src/theme.css` changes the accent color of the
  community theme, which colors primary buttons, links, and headings,
- or switching to a different iX theme, such as a brand theme, by loading the
  iX theme's CSS and setting `ixTheme` to its name. Without the iX theme's CSS,
  the web UI falls back to the "community" theme, which it always loads, and
  logs a warning to the console.

Please see [iX Themes](#ix-themes) for what an iX theme needs to define.

About content can use the `<Brand/>`, `<BrandIcon/>`, `<AppVersion/>`,
`<DiscoveryMetadata/>`, and `<CaptureMode/>` shortcodes; please see
`packages/ghostwire-ui/src/views/about/About.mdx` for the default about
content. Please see [About Tabs](#about-tabs) for further tabs of the About
dialog, such as license terms, and [Help Chapters](#help-chapters) for the
integrated help.

> [!NOTE] The brand name and icon passed in by the Gostwire service via its
> `--brand` and `--brandicon` CLI flags take precedence over the build-time
> branding. As `--brand` defaults to "Ghostwire", downstream main packages with
> a differently branded web UI should set the same default brand name using
> `app.WithBrand("Foo")`. The `--brandicon` flag defaults to empty, so the
> build-time brand icon is used unless explicitly overridden.

There are two ways for downstream builds to theme and brand the web UI:

1. a configuration overlay for the OSS web app, using only the dependencies of
   the OSS web app,
2. their own web app with its own `package.json`, using the `ghostwire-ui`
   library; this allows adding further dependencies, such as theme packages.

### Configuration Overlay

The OSS web app entry point `packages/app/src/index.tsx` imports its
configuration from the `ghostwire-app-config` module, which the Vite
configuration resolves to:

- `packages/app/src/defaultconfig.ts` (empty configuration) by default,
- the module specified in the `VITE_APP_CONFIG` environment variable (relative
  to `webui/`), taken from the environment or the `packages/app/.env` files.

Similarly, `VITE_APP_PUBLIC_DIR` optionally specifies a different directory of
static assets instead of `packages/app/public/` (favicon, app icons,
`manifest.json`); it must contain all files referenced from `index.html`.

Finally, `VITE_APP_INDEX_HTML` optionally specifies a different `index.html`
page shell instead of `packages/app/index.html`, such as with a different title,
description, loading spinner, and links to favicon and app icons; this is what
the browser shows before the app has loaded. Vite processes it as usual,
bundling its scripts and assets. Besides the [page shell
requirements](#page-shell-requirements), it must load the app using
`<script type="module" src="/src/index.tsx"></script>`.

The overlay module can import from `ghostwire-ui` and all of the web UI's
dependencies, as well as MDX, SVG and other assets next to it; it must be placed
inside `webui/` (such as in `webui/overlay/`) so that it can resolve the web
UI's dependencies. For instance:

```bash
cd webui
cp -r ../../foo/webui-overlay overlay
VITE_APP_CONFIG=overlay/config.tsx yarn build
```

The e2e test overlay in `webui/e2e/branded/overlay/` is a complete example,
including its own iX theme, page shell, About tabs, help chapter with living
examples, as well as a discovery extension with its own views, one of them with
the containee navigator, screenshots, its own sub-routes, and its own settings in
an additional settings tab and an upstream tab; the `branded`
Playwright project builds and tests it (`make e2e`), and the "Ghostwire/App
Theming and Branding" Storybook story shows its theme and branding.

In container image builds, the `Dockerfile` copies an optional `webappoverlay`
build context into `overlay/` inside the web UI sources, and passes the
`VITE_APP_CONFIG`, `VITE_APP_PUBLIC_DIR`, and `VITE_APP_INDEX_HTML` build args
to the web UI build:

```bash
scripts/docker-build.sh deployments/gostwire/Dockerfile \
    --build-context webappsrc=./webui \
    --build-context webappoverlay=../foo/webui-overlay \
    --build-arg VITE_APP_CONFIG=overlay/config.tsx \
    --build-arg VITE_APP_INDEX_HTML=overlay/index.html \
    ...
```

Without these, the default Ghostwire web UI gets built.

### Page Shell Requirements

The Gostwire service rewrites the `index.html` page shell when serving it, so
any page shell must contain:

- `<base href="/" />`, which the service rewrites to the base path of the web
  UI, such as when being served behind a path-rewriting reverse proxy,
- `<script>window.dynvars = {}</script>`, verbatim, which the service fills in
  with the brand name and icon, whether capture links are enabled, and the base
  path,
- the element the app gets rendered into, `<div id="root"></div>`, and the
  app's entry module script.

Optionally, `<script>if (!!window.dynvars.brand) { document.title =
window.dynvars.brand }</script>` sets the brand name passed by the service as
the title right away, instead of only after the app has loaded.

Optionally, `<meta name="color-scheme" content="light dark" />` together with
the script following it in `packages/app/index.html`, which narrows it to the
stored theme setting, applies the light or dark color scheme already before the
app has loaded, so that the page doesn't flash light in dark mode.

### iX Themes

The web UI loads the iX "community" theme's CSS for its light and dark color
schemas. iX themes define their design tokens as CSS custom properties on
`[data-ix-theme=<name>][data-ix-color-schema=light]` and
`[data-ix-theme=<name>][data-ix-color-schema=dark]`, so an iX theme for
Ghostwire must define its tokens for both color schemas, using the name set in
`ixTheme`. The tokens can also define both color schemas at once using
`light-dark()`, such as the Siemens Design Language tokens do, as the web UI
resolves the tokens of each color schema in its color scheme. As the iX
components of the application shell use the full set of iX system design
tokens, a downstream iX theme should be a complete iX theme, such as a brand
theme package. A quick way to get a different iX theme is to derive it from the
community theme by renaming its selectors and overriding some tokens; the e2e
test overlay `webui/e2e/branded/overlay/config.tsx` derives its "example" theme
this way, with different background colors using `light-dark()`.

The colors and fonts of the Ghostwire theme of the views get derived from the
following iX system design tokens, given here without their `--si-sys-` prefix.
If the iX theme lacks any of them in a color schema, then the web UI falls back
to the "community" theme for that color schema; the list in
`packages/ghostwire-ui/src/styles/themes/ix/tokens.ts` is authoritative.
Additionally, Ghostwire's components use further iX system design tokens
directly, such as for spacings, icon and avatar sizes, border radii, shadows,
hover and selected backgrounds, focus rings, and the durations of animations;
thus, they follow the iX density and reduced motion, too.

- background colors: `color-background-0`, `color-background-1`,
  `color-background-accent`, `color-background-accent-secondary-hover`,
  `color-background-caution`, `color-background-critical`,
  `color-background-danger`, `color-background-hover`,
  `color-background-information`, `color-background-information-subtle`,
  `color-background-inverse`, `color-background-neutral`,
  `color-background-success`, `color-background-warning`,
- border colors: `color-border-3`, `color-border-4`, `color-border-accent`,
- data colors: `color-data-categorical-3`, `-4`, `-5`, `-7`, `-9`, `-12`, `-13`,
  and `-14`,
- text colors: `color-text-primary`, `color-text-secondary`,
  `color-text-disabled`, `color-text-accent`, `color-text-caution`,
  `color-text-danger`, `color-text-information`, `color-text-inverse`,
  `color-text-success`, `color-text-warning`, `color-text-on-caution`,
  `color-text-on-danger`, `color-text-on-information`,
- typography: `typography-h2`, `typography-h3`, `typography-h4`,
  `typography-body-lg`, `typography-body-paragraph`,
  `typography-body-paragraph-sbold`, `typography-body-sm`, and
  `typography-code` (for the monospace font).

Optionally, in the light color schema the reference design token
`--si-ref-color-main-green-600` colors the "running" state indicators, which
otherwise use `color-background-success`.

### About Tabs

The About dialog shows tabs, each with MDX content followed by links opening in
new tabs. By default, the tabs are derived from the branding:

| Tab | Key | Content |
| --- | --- | --- |
| About | `about` | `branding.about`, or otherwise the default about content |
| Legal Information | `legal` | `branding.links`, only if there are any |

Instead, `branding.aboutTabs` configures the complete, ordered list of tabs
with any labels, taking precedence over `about` and `links`. For instance,
license terms and open source software notices shown inside the app remain
readable without internet access, unlike external links:

```tsx
import { defaultAboutTabs, type GhostwireAppConfig } from 'ghostwire-ui'

import License from './License.mdx'
import OSSNotices from './OSSNotices.mdx'

const config: GhostwireAppConfig = {
    branding: {
        // ...
        aboutTabs: [
            ...defaultAboutTabs,
            { key: 'license', label: 'License', content: License },
            { key: 'oss', label: 'Open Source Software', content: OSSNotices },
            {
                key: 'legal', label: 'Legal Information', links: [
                    { label: 'Imprint', href: 'https://example.org/imprint' },
                ],
            },
        ],
    },
}
```

Each tab has:

- `key`: a unique, URL-safe key consisting of letters, digits, `-`, and `_`.
  The first tab is shown at `/about`, the others at `/about/<key>`, so that
  links and the browser history can open them; unknown keys fall back to the
  first tab, and the menu reopens the About dialog with the tab last shown.
- `label`: the tab label.
- `content` (optional): MDX content, with the same shortcodes as the about
  content.
- `links` (optional): links listed after the content.

`defaultAboutTabs` are the upstream tabs, that is, the "About" tab with the
default about content, which is also available as `defaultAboutContent`. So a
downstream build decides itself whether to keep, reorder, or relabel them.
Misconfigured tabs – no tabs, duplicate or not URL-safe keys, or tabs with
neither content nor links – get logged as a console error, and the About dialog
then shows the tabs derived from `about` and `links` instead.

### Help Chapters

The integrated help consists of MDX chapters, shown with a table of contents
and a full-text search, and loaded only when shown. By default, the help shows
the upstream chapters, where the first chapter is titled with the brand name.
Instead, `help.chapters` configures the complete, ordered list of chapters. The
first chapter is the help's landing page, opened by the menu's "Help" item and
by links to `/help`, such as in the default about content.

```tsx
import type { GhostwireAppConfig } from 'ghostwire-ui'
import { defaultHelpChapters, type HelpChapter, lazyHelpChapter } from 'ghostwire-ui/help'

const chapters: HelpChapter[] = [
    {
        title: 'Foo',
        slug: 'foo',
        chapter: lazyHelpChapter(() => import('./help/Foo.mdx')),
        source: () => import('./help/Foo.mdx?raw'),
    },
    // reuses the upstream chapters still applying.
    ...defaultHelpChapters.filter(({ slug }) => slug === 'nifs'),
]

const config: GhostwireAppConfig = { branding: { /* ... */ }, help: { chapters } }
```

Each chapter has:

- `title`: the chapter title shown in the table of contents, the chapter
  navigation, and the search results; alternatively, a function returning the
  title for the brand name, such as `brand => brand`.
- `slug`: a unique, URL-safe slug consisting of letters, digits, `-`, and `_`.
  The chapter is shown at `/help/<slug>`, so chapters link to each other using
  such routes, such as `[network interfaces](/help/nifs)`; unknown slugs show
  the first chapter.
- `chapter`: the chapter contents. `lazyHelpChapter(() => import('./Foo.mdx'))`
  loads the chapter's MDX module only when the chapter gets shown, and loads it
  again when retrying after a failure. The import must use a literal path, so
  that the bundler can resolve it.
- `source` (optional): loads the chapter's MDX source for the search, using
  Vite's `?raw` suffix; chapters without source don't get searched.

`defaultHelpChapters` are the upstream chapters in their order, so a downstream
build decides itself whether to keep, drop, reorder, or mix them with its own
chapters. Their slugs are `gw` (the introduction titled with the brand name),
`menu`, `navigator`, `refresh`, `badge`, `tech`, `wiring`, `lochla`,
`details`, `nifs`, `containees`, `capture`, and `settings`. As the upstream
chapters link to each other, links to chapters left out show the first chapter
instead. Misconfigured chapters – no chapters, duplicate or not URL-safe slugs,
or chapters without title or contents – get logged as a console error, and the
help then shows the upstream chapters instead.

All chapters can use the shortcodes `<Brand/>`, `<BrandIcon/>`, `<Example>`,
and `<FakeAppBar>` (a fake application header with the brand icon and name,
followed by its children). `<Example>` renders a living example with an
optional padding `p` in theme spacing units, either on a card, or with
`variant="frame"` inside an outlined frame flush with the surrounding
paragraphs. An optional `label` captions the frame in its top border, such as
"Living example – hover and click to explore", and implies the frame variant.
Frames suit interactive examples, such as `WiringExample`, `NavigatorExample`,
detail cards, and sortable port tables, as these then show on the help's own
background, like in the views: card trays inside frames are transparent. Cards
instead suit static illustrations, such as single badges. The help renders its chapters with its own
well-defined settings, such as hiding loopback network interfaces and showing
both IPv4 and IPv6, so that living examples look the same regardless of the
user's settings; downstream settings have their help values there, see
[Settings in the Help](#settings-in-the-help).

Each `<Example>` gets its own DOM element identifier context, and so do
`WiringExample` and `NavigatorExample` also outside an `<Example>`. Several
living examples on the same page thus keep their wiring, highlighting, and
navigation to themselves, even when showing the same network namespaces, such
as the whole device in one example and a single app of it in another. Badges
in the prose outside examples, such as `<NifBadge>`, stay in the page's
default context, so they neither interfere with examples nor navigate into
them.

#### Help Kit and Living Examples

Instead of static screenshots, chapters show "living" examples, rendered by the
same components as the views. The help kit `ghostwire-ui/help` exports:

| Exports | Description |
| --- | --- |
| `HelpChapter`, `lazyHelpChapter`, `defaultHelpChapters` | the help chapters, see above. |
| `Brand`, `BrandIcon`, `Example`, `FakeAppBar` | the shortcodes, see above. |
| `WiringExample` | the wiring of the network namespaces passed in `netns`, grouped into composer projects and Industrial Edge apps like the wiring view, but without navigating; brings its own DOM element identifier context. |
| `NavigatorExample` | the containee navigator with its filter, for the network namespaces passed in `netns`, defaulting to a selection of example containees; brings its own DOM element identifier context. |
| `MenuBurgerIcon` | the icon of the button opening the application menu on small screens. |
| `Breadboard`, `Card`, `CardTray`, `ContaineeBadge`, `ForwardPortTable`, `NetnsDetailCard`, `NetnsPlainCard`, `NifBadge`, `OpenPortTable`, `ProjectCard`, `Route`, `TargetCapture`, `TransportPortTable`, … | the [building blocks of views](#building-views) for composing living examples; `TargetCapture` with `demo` shows its capture button without starting captures. |
| `useSettingValue`, `useSetting`, `ToggleField`, `RadioField`, `CutoffSelector`, … | settings in living examples, where settings have their help values, see [Settings in the Help](#settings-in-the-help). |
| `IdContext` | a separate DOM element identifier context for its children. As `Example` already brings one, chapters need `IdContext` only for compositions placed outside an `Example`, such as a `Breadboard` with cards directly in a chapter, or for separating several compositions inside the same `Example` that show the same network namespaces. |
| `fromjson`, `ContainerFlavors`, `ContainerState`, `OperationalState`, `GHOSTWIRE_LABEL_ROOT`, `routeKey`, `NetworkNamespace`, … | the discovery model with its types, enumerations, constants, and helpers. |
| `initNetns`, `morbidNetns`, `containerBox`, `veth1Nif`, … | the mock data of the upstream chapters. |

The icons `ghostwire-ui/icons` export all icons of the web UI as `<Name>Icon`
components, such as `WiringIcon` and `NetnsIcon`, and the Ghostwire icons also
as `<Name>IconUrl` data URLs for iX components; in chapters, the `icon` class
sizes icons to the surrounding text, such as `<WiringIcon className="icon"/>`.

Living examples can be rendered from the mock data, such as `{ ...containerBox,
name: 'Foo_1' }`, or from a discovery, such as a sanitized discovery captured
from a deployment, in the same way as `webui/mock/` captures the upstream mock
data from the `/json` endpoint of a Gostwire service. `fromjson` turns the
discovery JSON data into the model:

```mdx
import { fromjson, NavigatorExample, WiringExample } from 'ghostwire-ui/help'
import { WiringIcon } from 'ghostwire-ui/icons'
import discoveryJSON from './discovery.json'

export const discovery = fromjson(discoveryJSON)

# <WiringIcon className="icon"/> Apps and Networks

<Brand/> shows the apps together with their virtual networks:

<Example label="Living example – hover and click to explore" p={2}>
  <WiringExample netns={discovery.networkNamespaces} />
</Example>
```

The help chapter of the e2e test overlay in `webui/e2e/branded/overlay/help/`
renders such living examples from a small discovery of an Industrial Edge
device, while the upstream chapters in
`packages/ghostwire-ui/src/views/help/chapters/` show many more living
examples.

The port tables `OpenPortTable`, `ForwardPortTable`, and `TransportPortTable`
label their last column **App · Container · Process** when the current
discovery is of an Industrial Edge device, and **Group · Container · Process**
otherwise. As living examples show their own data instead of the current
discovery, set their `industrialEdge` property to match their data, such as
`<OpenPortTable netns={hostNetns} industrialEdge />` for a discovery of an
Industrial Edge device, and `industrialEdge={false}` otherwise.

As for typing, MDX chapters themselves don't get type-checked. TypeScript
modules importing `.mdx` and `?raw` modules need no further typing, as
importing from `ghostwire-ui` or `ghostwire-ui/help` brings in the library's
ambient module declarations: MDX modules default-export their content
component, and `?raw` modules their source text (from `vite/client`).

### Discovery Extensions

The web UI ignores any members of the discovery results it doesn't know.
Discovery extensions parse the additional data of downstream builds, see
[Extending the Discovery Results](#extending-the-discovery-results), into
their own data model, which can refer to the network namespaces, containees,
et cetera, of the same discovery:

```tsx
import { defineDiscoveryExtension, type GhostwireAppConfig, type NetworkNamespace } from 'ghostwire-ui'

export interface FooData {
    zones: Map<NetworkNamespace, string>
}

export const fooExtension = defineDiscoveryExtension('example.org/foo', (json, discovery): FooData => {
    // check json, throwing errors for unusable data, and resolve references
    // to the discovery, such as discovery.networkNamespaces[netnsid].
})

const config: GhostwireAppConfig = {
    discovery: { extensions: [fooExtension] },
}
```

`defineDiscoveryExtension(key, parse)` returns an extension parsing the
top-level member `key` of the discovery results, if present. `parse` gets the
member's JSON data as `unknown`, so it needs to check it, as well as the
discovery result already parsed into the discovery model. The type of the
extension's data is the return type of `parse`, also available as
`DiscoveryExtensionData<typeof fooExtension>`. Define extensions only once,
such as at module level, as the extension object identifies its data.

Components get the extension data using `useDiscoveryExtension(fooExtension)`,
typed as `FooData | undefined`:

```tsx
const FooZone = ({ netns }: { netns: NetworkNamespace }) => {
    const foo = useDiscoveryExtension(fooExtension)
    return <span>{foo?.zones.get(netns) ?? 'no zone'}</span>
}
```

The extension data is undefined when the discovery results lack the
extension's member, such as from an older service, when `parse` threw an
error, when the extension isn't configured, or before the first discovery. It
always belongs to the same discovery as the one returned by `useDiscovery()`.
As each discovery creates new network namespace, containee, et cetera,
objects, the extension data must not be kept across discoveries.

Outside components, `discoveryExtension(discovery, fooExtension)` returns the
extension data of a discovery result created using `fromjson(json,
[fooExtension])`, such as for living examples in help chapters.

A failing `parse` gets logged as a console error, but affects neither the
discovery nor other extensions. Misconfigured extensions – duplicate keys,
keys of the upstream members `metadata`, `network-namespaces`, and
`pid-namespaces`, or extensions without `parse` function – get logged as a
console error, and the web UI then uses no extensions.

For writing extensions and views, `ghostwire-ui` exports the discovery model
with its types and helpers, such as `Discovery`, `NetworkNamespace`, and
`netnsName`, as well as `useDiscovery()`.

### Refresh Intervals

The auto-refresh menu in the application header offers the refresh intervals
off, 1s, 5s, 30s, 1min, and 5min by default. Downstream builds can offer
different intervals instead, such as for hosts where frequent discoveries are
too costly:

```tsx
import type { GhostwireAppConfig } from 'ghostwire-ui'

const config: GhostwireAppConfig = {
    discovery: {
        refreshIntervals: [
            { interval: 10_000 },
            { interval: 2 * 60_000, label: 'every 2 minutes' },
        ],
    },
}
```

Each `RefresherInterval` has an `interval` in milliseconds, which must be a
whole number above 500, or `null` for "off", as well as an optional `label`;
without a label, the menu shows a label derived from the interval, such as
"10s" or "1min 30s". The menu shows the intervals in the order given and always
offers "off": if the list lacks an `{ interval: null }` entry, "off" comes
first. Automatic refreshing stays off until users choose an interval, which the
browser remembers in its local storage. Remembered intervals not in the list,
such as from builds offering other intervals, read as "off", without being
forgotten.

Misconfigured intervals – empty lists, intervals that aren't whole numbers
above 500, or duplicate intervals – get logged as a console error, and the web
UI then offers the default intervals.

### Views

Downstream builds can add their own views, such as for showing their discovery
extension data, with their items in the application menu:

```tsx
import { iconBarchart } from '@siemens/ix-icons/icons'

const config: GhostwireAppConfig = {
    views: [
        { key: 'foo', label: 'Zones', tooltip: 'Foo Zones', icon: iconBarchart, component: FooZones },
        { key: 'bar', label: 'Bars', icon: iconBarchart, component: Bars, placement: { after: 'w' } },
    ],
}
```

Each view has:

- `key`: a unique, URL-safe key consisting of letters, digits, `-`, and `_`.
  The view is shown at `/<key>`, as well as at the routes below it. The keys
  `w`, `n`, `lochla`, `help`, `settings`, and `about` of the upstream views
  and overlays are reserved.
- `label` and optionally `tooltip`: the label and tooltip of the view's menu
  item.
- `icon`: the icon of the menu item, either an iX icon, such as from
  `@siemens/ix-icons/icons`, or a data URL, such as `NetnsIconUrl` from
  `ghostwire-ui/icons`.
- `component`: the component rendering the view. A crashing view shows an
  error notice instead, without taking down the app.
- `placement` (optional): places the view's menu item directly before or after
  the menu item of another view, such as `{ before: 'n' }` or `{ after: 'foo' }`,
  either an upstream view – `w` (Wiring), `lochla` (Host Ports), `n`
  (Details), and `help` (Help) – or another additional view. Without
  placement, the menu item goes before the help.
- `navigator` (optional): shows the containee navigator pane with the
  containee filter next to the view, like next to the wiring and details
  views. The navigator links to the detail views of the containees, and the
  view filters its contents using `useContaineeFilter()`, see below.
- `snapshot` (optional): offers the header's screenshot button for the view.
  The view's component gets passed a `ref` property (`GhostwireViewProps`),
  which it attaches to the element to take screenshots of.

Views placed relative to the same view keep their configured order, so views
without placement follow the upstream views in the order given. Views placed
relative to another additional view move together with it, regardless of the
configured order; for instance, a view placed `{ after: 'foo' }` follows
`foo` wherever `foo` gets placed. The upstream views keep their order.

Misconfigured views – duplicate, reserved, or not URL-safe keys, views without
label, icon, or component, or with placements relative to unknown views,
themselves, or in a circle – get logged as a console error, and the web UI
then shows no additional views.

#### Building Views

`ghostwire-ui` exports the building blocks of views, which the upstream views
are made of, too: every component and hook meant to be used inside a view. The
help kit `ghostwire-ui/help` exports the same building blocks for [living
examples](#help-kit-and-living-examples).

The parts of the app shell stay internal instead, as a shell part rendered
inside a view would break the whole app, not just the view. A part belongs to
the app shell when:

- the app must run only a single instance of it, as it owns timers, polling,
  global notifications, or global styles; for instance, a second discovery
  component would start a second refresh timer and notify about each discovery
  error twice,
- the app shell places it in the application header, menu, navigator pane, or
  overlays, or around the app as a provider,
- or views already get its function declaratively, such as through
  `navigator: true`, `snapshot: true`, or `useShowContainee()`.

The building blocks, together with the types of their properties, such as
`SortableTableProps`, are:

| Group | Exports |
| --- | --- |
| Tables and layout | `CompactTable`, `TableScroller`, `SortableTable` with its `SortableColumn`s, `SortLabel`, `Card`, `CardTray`, `CardSection`, `Collapse`, `PropertyGrid` with `Property`, `StripedNotice`, `Avatar`, `ViewScroller`, `NetnsOverview`, `NothingDiscovered`, `Ghost`, `ErrorNotice`, `LoadErrorFallback`, `ChapterSkeleton`, `Markdown`, `Breadboard`, `IdContext` |
| Discovery data | `Metadata`, `ProcessInfo`, `ProcessDetails`, `ProcessGroupList`, `SchedulerInfo`, `Capability`, `CPUList`, `Address`, `IpAddressLifetime`, `ContaineeBadge`, `ContaineeDetails`, `DetailedContainees`, `NamespaceContainees`, `NetnsContaineeBadges`, `NetnsPlainCard`, `NetnsDetailCard`, `ProjectCard`, `NifBadge`, `NifAddressList`, `NifIcon` and `nifIcon`, `NifHWIcon` and `nifHWIcon`, `NifInfo`, `NifTree`, `NifNavigator`, `RelatedNif`, `NetnsBreadboard`, `Wiring`, `OpenPortTable`, `TransportPortTable`, `ForwardPortTable`, `ServingContainees`, `Route` (an IP route, not a router route), `Neighborhood` with `neighborhoodServices`, `TunTapProperties`, `VxlanProperties`, `TargetCapture` |
| Links and controls | `ExtLink`, `IconLink`, `SmartA`, `Tooltip`, `FilterInput`, `NifCheckbox`, `RefreshButton` |
| Hooks | `useDiscovery`, `useDiscoveryExtension`, `useContaineeFilter`, `useFilteredNetnses`, `useShowContainee`, `useContextualId`, `useInterval`, `useMediaQuery`, `useResizeObserver`, `useImageLuminance` |
| Settings | `defineSetting`, `useSetting`, `useSettingValue`, `useDisplaySettings`, and the fields `ToggleField`, `RadioField`, and `CutoffSelector`, see [Settings](#settings) |
| Discovery model | the types, enumerations, constants, and helpers of the discovery model, such as `NetworkNamespace`, `Process`, and `netnsName` |

The components `ProcessInfo`, `TunTapProperties`, and `VxlanProperties` were
formerly named `Process`, `TunTapDetails`, and `VxlanDetails`, which are the
names of the corresponding discovery model types.

The following shell parts are deliberately kept internal, with what views use
instead:

| Shell parts | Views use instead |
| --- | --- |
| `Discovery`: fetching discoveries, the refresh timer, and error notifications | `useDiscovery()` and `useDiscoveryExtension()`, as well as `RefreshButton` for ad-hoc refreshes |
| `Refresher`: the refresh interval control in the application header | `RefreshButton` |
| `ScreenShooter`, `ScreenshotButton`: the screenshot button and dialog | `snapshot: true` |
| `ContaineePane`, `ContaineeNavigator`: the containee navigator pane | `navigator: true` with `useContaineeFilter()`, or `NifNavigator` inside views |
| `NetnsCountBadge`: the number of network namespaces in the application header | – |
| `Settings`: the contents of the settings overlay | additional settings sections, see [Settings](#settings) |
| `Baseline`, `UnhandledErrors`, `AppErrorFallback`: global styles, global error reporting, and the app's error boundary | `ErrorNotice` and `LoadErrorFallback`; the app catches crashing views by itself |
| `TooltipProvider`, `NifInfoModalProvider`, `PrimaryRouteProvider`, `DetailsNavigationContext`, `usePrimaryRoute`: providers the app sets up once | `Tooltip`, `NifInfo` and `NifTree`, `useShowContainee()` and `containeeRoute()` |
| `HelpViewer`, `HelpToc`, `HelpSearch…`, `NavList…`: the help view and its navigator | the help kit `ghostwire-ui/help` |
| the hooks of the menu's theme toggle, the panes' expansion, scrolling to hashes, and iX breakpoints | – |
| the jotai atoms of the settings, and their persistence | `defineSetting()`, `useSettingValue()`, and `useDisplaySettings()`, as well as `useContaineeFilter()` and `useFilteredNetnses()` |
| `useId`, generating unique DOM element identifiers | React's own `useId()` |

In views, these components behave as in the upstream views:

- `ContaineeBadge` with `button` calls its `onClick` handler, such as the one
  returned by `useShowContainee()`; the components navigating to containees
  by themselves, such as the related network interfaces in a
  `NetnsDetailCard`, switch to the containees' detail views.
- `TargetCapture` (without `demo`) links to capturing using Edgeshark's
  `packetflix:` links, if the service enables capturing.
- `NifBadge` shows its tooltip, including the other end of a veth, also
  outside a `Breadboard`; `Tooltip` uses the app's tooltips, too.
- `NifTree` opens the app's network interface information modal from the info
  buttons of the network interfaces.
- `Neighborhood` opens a websocket to the service's `/mobydig` endpoint when
  users click its "Check" button, checking the DNS names and reachability of
  the neighborhood services; `neighborhoodServices(container)` returns the
  services in the neighborhood of a container.
- `RefreshButton` and `NothingDiscovered` trigger an ad-hoc discovery, without
  any refresh timer.

For navigating to containees, `useShowContainee()` returns a handler
`(containee, view?)` showing the detail view (`'n'`, the default) or the
wiring view (`'w'`) of a containee, and `containeeRoute(containee, view?)`
returns the route of these views, such as for links that can also be opened in
a new tab:

```tsx
import {
    ContaineeBadge, containeeRoute, firstContainee, type GhostwireViewProps, Link, NothingDiscovered,
    useContaineeFilter, useDiscovery, useDiscoveryExtension, useParams, useShowContainee,
} from 'ghostwire-ui'

export const FooZones = ({ ref }: GhostwireViewProps) => {
    const discovery = useDiscovery()
    const foo = useDiscoveryExtension(fooExtension)
    const filter = useContaineeFilter()
    const showContainee = useShowContainee()
    const zone = useParams()['*'] // such as "dmz" at /foo/dmz
    if (Object.keys(discovery.networkNamespaces).length === 0) {
        return <NothingDiscovered ref={ref} />
    }
    const zones = [...(foo?.zones ?? [])]
        .filter(([netns, netnsZone]) => filter.matches(netns) && (!zone || netnsZone === zone))
    return <div ref={ref}>
        {zones.map(([netns, netnsZone]) => {
            const containee = firstContainee(netns)
            return containee && <p key={netns.netnsid}>
                <ContaineeBadge containee={containee} button onClick={showContainee} /> {netnsZone}{' '}
                <Link to={containeeRoute(containee, 'w')}>wiring</Link>
            </p>
        })}
    </div>
}
```

`useContaineeFilter()` returns the containee filter of the navigator: its
`pattern`, whether it is `filtering`, and `matches(netns)`, telling whether a
network namespace matches the filter in the same way as in the wiring and
details views.

For routing, `ghostwire-ui` re-exports `Link`, `useNavigate`, `useParams`, and
`useLocation` of the app's React Router. Views use them instead of depending on
`react-router-dom` themselves, which, like `jotai`, is a dependency of
`ghostwire-ui` instead of a peer dependency. Views get the routes below their
own route `/<key>` using `useParams()['*']`. As the app shows the view below
the settings and About overlays, `useLocation()` and `useParams()` return the
location of the view, also while an overlay is open. Should a downstream web
app nevertheless depend on `react-router-dom` or `jotai` itself, the
`ghostwireUI()` Vite plugin preset makes sure that the app gets only a single
copy of each.

#### Storybook

Downstream web apps can write [Storybook](https://storybook.js.org) stories
for their own views and building blocks, which render as inside an additional
view of the app: in the app's iX theme, in light and dark mode following
Storybook's backgrounds, with discovery data, and with the app's providers,
such as for `useShowContainee()`, `Tooltip`, and the network interface
information modal of `NifTree`. Two subpath exports of `ghostwire-ui` set
this up, and the upstream Storybook uses them, too:

- `ghostwire-ui/storybook-main` for `.storybook/main.ts`:
  `ghostwireStorybook(config)` completes the Storybook configuration with the
  docs addon compiling MDX in the same way as the library, the `ghostwireUI()`
  Vite preset, unless the project's Vite configuration already applies it, and
  the upstream defaults for `docs`, `core`, `features`, and `typescript`,
  which the configuration can override. The configuration provides its own
  `framework` and `stories`.
- `ghostwire-ui/storybook` for `.storybook/preview.tsx`:
  `createGhostwirePreview(options?)` returns the Storybook preview with its
  decorators, loaders, and parameters, which `preview.tsx` can use as-is or
  extend. `options.ixTheme` is the name of the iX theme, defaulting to
  `community`; as in the app, the preview loads the theme's CSS and fonts
  itself.

The library declares `storybook`, `@storybook/react-vite`, and
`@storybook/addon-docs` of Storybook major version 11 as optional peer
dependencies, which a web app with stories installs as dev dependencies.
Storybook uses the app's `vite.config.ts`, which needs `react()` of
`@vitejs/plugin-react` as for the app itself; apps never import either
subpath export.

```ts
// .storybook/main.ts
import { ghostwireStorybook } from 'ghostwire-ui/storybook-main'

export default ghostwireStorybook({
    framework: '@storybook/react-vite',
    stories: ['../src/**/*.stories.@(ts|tsx)'],
})
```

```tsx
// .storybook/preview.tsx
import '../src/theme.css' // the "foo" iX theme with its fonts, as in the app

import { createGhostwirePreview } from 'ghostwire-ui/storybook'

export default createGhostwirePreview({ ixTheme: 'foo' })
```

Stories get their discovery data and settings from their `ghostwire`
parameter (`GhostwireStoryParameters`), which Storybook merges deeply from the
parameters of the preview, of the component, and of the story, replacing
arrays:

- `discovery`: a discovery result in JSON, as returned by the service's `GET
  /json` API, which `useDiscovery()` returns in the story without any
  `fetch`; without it, the discovery is empty.
- `extensions`: the [discovery extensions](#discovery-extensions) parsing
  their data in `discovery`, for `useDiscoveryExtension()`.
- `settings`: `[setting, value]` pairs of [settings](#settings) with their
  values in the story.
- `refreshing`: shows a discovery refresh going on, which never finishes.
- `detailsNavigation`: whether navigating to containees, such as in
  `NetnsDetailCard`, switches to their detail views, as in additional views
  (default), or scrolls to their network namespaces, as in the upstream views
  (`false`).

```tsx
// src/FooZones.stories.tsx
import type { Meta, StoryObj } from '@storybook/react-vite'

import type { JSONObject } from 'ghostwire-ui'
import type { GhostwireStoryParameters } from 'ghostwire-ui/storybook'

import discovery from './discovery.json' // such as from the service's GET /json
import { fooExtension } from './fooextension'
import { FooZones } from './FooZones'
import { fooStyleSetting } from './settings'

const meta: Meta<typeof FooZones> = {
    title: 'Foo/Zones',
    component: FooZones,
    parameters: {
        ghostwire: {
            discovery: {
                ...discovery,
                'example.org/foo': { zones: { 4026532300: 'dmz' } },
            } as JSONObject,
            extensions: [fooExtension],
        } satisfies GhostwireStoryParameters,
    },
}

export default meta

type Story = StoryObj<typeof FooZones>

export const Standard: Story = {}

export const PlainStyle: Story = {
    parameters: {
        ghostwire: {
            settings: [[fooStyleSetting, 'plain']],
        } satisfies GhostwireStoryParameters,
    },
}
```

Each story gets its own state, so stories never affect each other: its
settings start with their values inside the help, see [Settings in the
Help](#settings-in-the-help), and changes stay inside the story, without being
persisted. As Storybook replaces arrays, a story's `settings` replace those of
its component; `createGhostwirePreview({ settings })` sets settings for all
stories instead, which the stories' `settings` override. The `routerProps` story parameter sets the properties of the
story's `MemoryRouter`, such as `{ initialEntries: ['/foo/dmz'] }` for
`useParams()`. When viewing a story on its own, its description shows above
it.

The branded Storybook of the end-to-end tests in
`webui/e2e/branded/storybook/` shows stories of an additional view with a
non-default iX theme; `yarn storybook:branded` serves it, and `yarn
build-storybook:branded` builds it.

### Settings

Downstream builds can define their own settings, which persist in the browser's
local storage and behave inside the help in the same way as the upstream
settings, and show them in the settings overlay: either in additional tabs, or
as further fields of existing tabs.

```tsx
// settings.ts
import { defineSetting, type RadioFieldOption } from 'ghostwire-ui'

export type FooStyle = 'plain' | 'fancy'

export const fooStyles: RadioFieldOption<FooStyle>[] = [
    { value: 'plain', label: 'plain' },
    { value: 'fancy', label: 'fancy' },
]

export const fooStyleSetting = defineSetting<FooStyle>('example.foo.style', 'plain', { helpValue: 'fancy' })
export const showBarSetting = defineSetting('example.foo.bar', true)
```

```tsx
// FooSettings.tsx
import { RadioField, ToggleField } from 'ghostwire-ui'

import { fooStyles, fooStyleSetting, showBarSetting } from './settings'

export const FooSettings = () =>
    <RadioField label="Foo style" setting={fooStyleSetting} options={fooStyles} row />

export const FooEdgeSettings = () =>
    <ToggleField setting={showBarSetting} label="Bars" helperText="shows the bars of the Foo view" />
```

```tsx
// config.tsx
const config: GhostwireAppConfig = {
    settings: [
        { key: 'foo', title: 'Foo Display', tab: 'Foo', component: FooSettings, placement: { after: 'datalink' } },
        { extends: 'industrialedge', component: FooEdgeSettings },
    ],
}
```

Views and help chapters then read the settings using `useSettingValue()`:

```tsx
export const FooZones = () => {
    const fooStyle = useSettingValue(fooStyleSetting)
    const showBar = useSettingValue(showBarSetting)
    // ...
}
```

#### Defining Settings

`defineSetting(key, initialValue, options?)` defines a setting with the value
`initialValue` until users change it, and returns a typed, opaque
`Setting<T>`, which identifies the setting; downstream builds thus don't
depend on `jotai`, which keeps the settings' state. Define settings only once,
such as at module level,
in the same way as discovery extensions. Settings persist their values in the
browser's local storage under their keys, so their values must be
JSON-serializable. The optional `options.helpValue` is the value of the
setting inside the help, defaulting to `initialValue`, see [Settings in the
Help](#settings-in-the-help).

Keys starting with `ghostwire.` or with the historic `gw.` are reserved for
the upstream settings, so downstream settings use their own prefix, such as
`example.` in `example.foo.style`. Defining a setting with an empty, reserved,
or already defined key gets logged as a console error, and then returns a
setting that isn't persisted, with its initial value, so that such a
misconfiguration never breaks the web UI. Vite's hot module replacement
re-evaluates updated modules in `yarn dev`, defining their settings once more;
such definitions while Vite applies a hot update re-register their keys, so
that their settings stay persisted.

Components use the settings with:

- `useSettingValue(setting)`, returning the setting's current value, such as
  in views and help chapters,
- `useSetting(setting)`, returning the setting's current value together with
  a function changing it, like React's `useState`, such as in settings
  sections.

#### Settings Sections

`settings` configures additional sections of the settings overlay, in either
of two forms:

1. an additional section with its own tab, `{ key, title, tab, component,
   placement? }`:
   - `key`: a unique, URL-safe key consisting of letters, digits, `-`, and
     `_`; the tab is shown at `/settings/<key>`. The keys of the upstream
     sections, `network` (Network Layer), `datalink` (Data Link Layer),
     `containees` (Containees), `expansion` (Detail Sections), and
     `industrialedge` (Industrial Edge), are reserved.
   - `title`: the section's heading when the settings show all sections.
   - `tab`: the short label of the section's tab.
   - `component`: the component rendering the section's fields.
   - `placement` (optional): places the tab directly before or after the tab
     of another section, such as `{ after: 'datalink' }`, either an upstream
     section or another additional section. Without placement, the tab goes
     after the upstream tabs. As for [views](#views), sections placed
     relative to the same section keep their configured order, and sections
     placed relative to another additional section move together with it.
2. further fields of an existing section, `{ extends, component }`: the
   component renders its fields after the section's own fields, inside the
   same layout. Sections to extend are the upstream sections, such as
   `industrialedge`, as well as additional sections; several extensions of the
   same section render in the order given.

The components render their fields side by side, such as a fragment of
several fields, as the settings overlay lays out the fields of a section in
columns. A crashing component shows an error notice instead, without taking
down the web UI. Misconfigured sections – duplicate, reserved, or not
URL-safe keys, sections without title, tab, or component, extensions of
unknown sections, or placements relative to unknown sections, themselves, or
in a circle – get logged as a console error, and the web UI then shows no
additional sections or fields.

#### Fields

The fields of the settings overlay, using Siemens iX form components:

- `ToggleField`: a toggle showing or hiding something, with `setting` (a
  `Setting<boolean>`), `label`, and optionally `helperText`.
- `RadioField`: radio buttons choosing exactly one of a few `options`, each
  with `value` and `label`, with `label`, optionally `helperText`, and `row`
  for laying out the options in a row; either for a `setting` (a
  `Setting<T>` of string values), or for a `value` together with an
  `onChange` handler, such as for choices mapping onto several settings.
- `CutoffSelector`: a select choosing up to how many elements to initially
  expand a section, with `setting` (a `Setting<number>`), the `element` name,
  such as "route", optionally its plural `elements`, `label`, and
  `helperText`; 0 always collapses, and `NEVER` always expands.

#### Settings in the Help

Inside the help, all downstream settings have their help values, so that
living examples look the same for everyone, regardless of the users' settings.
Changing settings inside the help, such as using fields in living examples,
only changes them inside the help, without changing the users' stored
settings. This applies to the upstream settings affecting living examples, too.

#### Display Settings

`useDisplaySettings()` returns the display settings of the upstream views,
read-only, so that additional views can show what the upstream views show:

- `showIpFamilies`: the IP address families to show, IPv4, IPv6, or both, such
  as for the `families` property of `NifAddressList` or `NifTree`,
- `showLoopback`, `showMAC`, `showNamespaceIds`, `showSandboxes`,
  `showEmptyNetns`, `showIEAppIcons`, and `showMultiBroadcastRoutes`: whether
  to show "lo" network interfaces, MAC addresses, namespace identifiers,
  sandbox containers, isolated network namespaces, Industrial Edge app icons
  and titles, as well as multicast and broadcast routes,
- `cutoffs`: up to how many containees, neighborhood services, ports,
  forwarded ports, routes, and network interfaces (`nifs`) to initially expand
  detail sections.

```tsx
const FooAddresses = ({ nif }: { nif: NetworkInterface }) => {
    const { showIpFamilies, showMAC } = useDisplaySettings()
    return <NifAddressList nif={nif} families={showIpFamilies} filterMAC={!showMAC} />
}
```

Only the settings overlay changes these settings, views don't.

### Own Web App Using the Library

A downstream web app with its own `package.json` depends on the `ghostwire-ui`
library at a pinned upstream version. The library gets consumed as TypeScript,
TSX, and MDX sources, so there is no build step and no registry involved. The
app then needs:

- the peer dependencies `react`, `react-dom`, `@emotion/react`,
  `@emotion/styled`, `@siemens/ix`, `@siemens/ix-react`, `@siemens/ix-icons`,
  and `vite` (please see the library's `package.json` for the version ranges),
- the `ghostwireUI()` Vite plugin preset from `ghostwire-ui/vite` (compiling
  the help and about MDX contents, SVG React components, and deduplicating
  singletons such as React, Emotion, and iX), together with
  `@vitejs/plugin-react`,
- fonts and global CSS as needed; the OSS web app uses the Roboto (including
  the semibold weight 600 of the iX type scale) and Roboto Mono fonts from
  `@fontsource`. The library loads the iX foundation and community theme CSS
  itself, as well as the iX HTML table styles (classes `ix-table` and
  `ix-table-striped`), into the `ix` cascade layer, so that the unlayered
  Emotion styles of the library's components take precedence over them. Global
  CSS of the app should go into a cascade layer after it, such as `app` in the
  OSS web app's `packages/app/src/index.css` using `@layer ix, app;`, so that
  the global styles of the Ghostwire theme, such as its body font, take
  precedence over it, too.

```ts
// vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { ghostwireUI } from 'ghostwire-ui/vite'

export default defineConfig({
    base: './',
    build: { outDir: 'build' },
    plugins: [react(), ghostwireUI()],
})
```

```tsx
// src/main.tsx
import { createRoot } from 'react-dom/client'
import { createGhostwireApp } from 'ghostwire-ui'

const App = createGhostwireApp({ ixTheme: 'foo', branding: { /* ... */ } })
createRoot(document.getElementById('root')!).render(<App />)
```

Its `index.html` page shell must meet the [page shell
requirements](#page-shell-requirements).

The example web app in `examples/downstream/webui/`, including its own help
chapter with a living example, as well as a view showing the discovery
extension data of the example service, is built by CI.

#### Git Dependency (Pinned Tag)

Yarn 4 can install a workspace from a subdirectory of a git repository, pinned
to a tag (or commit):

```json
"dependencies": {
    "ghostwire-ui": "git+https://github.com/siemens/ghostwire.git#cwd=webui&workspace=ghostwire-ui&tag=v2.9.0"
}
```

Yarn clones the repository, installs the upstream web UI workspace, and then
packs the `ghostwire-ui` workspace, so this takes some time on the first
install. Git dependencies need to be explicitly approved in `.yarnrc.yml`:

```yaml
nodeLinker: node-modules
approvedGitRepositories:
  - "https://github.com/siemens/ghostwire.git"
```

#### `portal:` to a Checkout

With the Ghostwire repository checked out at the pinned tag, such as a git
submodule in `ghostwire/`:

```json
"dependencies": {
    "ghostwire-ui": "portal:./ghostwire/webui/packages/ghostwire-ui"
}
```

As the library's dependencies get installed into the app's `node_modules`, the
app must resolve them from the symlinked library location: set
`resolve.preserveSymlinks: true` in the Vite configuration, and
`"preserveSymlinks": true` in the TypeScript configuration. The
`ghostwire-ui/vite` preset loads its own build-time dependencies from the app's
directory (the current working directory) when they aren't installed next to
the library, so the checkout doesn't need its own `yarn install`.

With the library inside the app's `node_modules`, as also for git dependencies
and package tarballs, the Vite dev server, including Storybook's, must not
pre-bundle the library itself, as the library consists of sources, including
MDX and `?raw` imports, but must pre-bundle all of the library's
dependencies, as it otherwise serves CommonJS dependencies as they are. The
`ghostwireUI()` preset takes care of this when serving: it excludes the
library from pre-bundling and includes the library's runtime imports, which it
determines from the library's sources when loaded, so apps need no
`optimizeDeps` of their own for the library; `ghostwireStorybook()`
additionally includes the imports of `ghostwire-ui/storybook`. As the dev
server lets browsers cache the library's modules for good, based on a hash of
the app's lockfile and Vite configuration, which don't change together with a
checkout, the preset's plugin name includes the library's version and a hash
of its sources. This changes the Vite configuration's hash whenever the
library changes, so that browsers never mix old and new library modules after
bumping the checkout.

#### Package Tarball

`yarn workspace ghostwire-ui pack --out ghostwire-ui.tgz` inside `webui/`
creates a package tarball of the library, which the app can depend on using
`"ghostwire-ui": "file:./vendor/ghostwire-ui.tgz"`.

### Web UI in Container Images

The `Dockerfile` builds the web UI from the `webappsrc` build context, which
must be a yarn project (`package.json` with `"packageManager": "yarn@4…"`,
`yarn.lock`) whose `yarn build` writes the static web UI files into `build/` in
its root. This is the case for the upstream `webui/` workspace as well as a
downstream web app with `vite build --outDir build`:

```bash
scripts/docker-build.sh deployments/gostwire/Dockerfile \
    --build-context webappsrc=../downstream-webui \
    ...
```

The build uses yarn 4 with the `node-modules` linker, regardless of the
project's yarn configuration. It installs the dependencies using `yarn install
--immutable`, so the `yarn.lock` must be up to date: the build only installs
the dependencies exactly as pinned by the `yarn.lock`, with their checksums,
instead of resolving whatever versions are latest at build time. Dependency
installation is cached as long as the `package.json`, `yarn.lock`,
`.yarnrc.yml`, and package tarball (`*.tgz`) files don't change; git
dependencies are supported. Dependencies outside the `webappsrc` directory are
not available, so `portal:` dependencies need to point inside it.

> [!NOTE] The service binary built by the upstream `cmd/gostwire` passes the
> brand name "Ghostwire" to the web UI unless started with `--brand`; downstream
> main packages should use `app.WithBrand`.
