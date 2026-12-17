# The `app/` Folder

This `app/` folder finally defines the Ghostwire App (in form of the `App`
component), by stitching together the main elements of the application. Namely,
the ...

- application header with app name and icon, the network namespace badge, and
  a few action buttons, such as screenshot and refresh,
- application menu for navigating the different views, with the theme switcher
  as well as the settings and about overlays,
- containee navigator pane next to the wiring and details views,
- routing for selecting the correct view components based on the current route. For details on the views, please refer to the `views/` folder.

The application shell uses the [Siemens iX](https://ix.siemens.io) web
components, while the views use Ghostwire's own components. Both take their
colors and fonts from the design tokens of the same iX theme.

Additionally, the App also provides the infrastructure in form of...

- snack bar for showing (error) toasts, such as when the discovery service
  fails.
- `Discovery` component for fetching and providing the latest and greates
  Ghostwire discovery results.
- [jotai](https://github.com/pmndrs/jotai) state provider for distributing
  application state to all the different places in the application.

That's it.

## Routing and Re-Rendering

The settings and about overlays have their own routes, while the views below
them keep showing the location of the primary view. React Router re-renders
all components using its hooks, such as `useMatch` and `useNavigate`, upon
every location change, also when only opening an overlay or navigating to a
hash. As re-rendering the busy views took seconds on slow systems, the
components of the views don't use React Router's hooks:

- in their event handlers, they read the route of the primary view and
  navigate using `usePrimaryRoute()` from `components/primaryroute/`, which
  doesn't cause re-renders,
- anything route-dependent they need for rendering, their views pass in as
  properties, such as the `view` of `NetnsDetailCard`, the `highlight` of
  `NetnsBreadboard`, and the `pathname` of `ContaineePane`.

The route elements, the cards, and the containee pane are memoized, so that
opening an overlay doesn't re-render the view below it, and navigating to a
hash re-renders only the cards whose highlighting changes.

## Themes and Branding

`createGhostwireApp(config)` returns the App component configured with
different theme options for light and dark mode, the iX theme, as well as a
different branding (name, icon, favicon, about content, legal links, About
tabs, and version), and different help chapters. All
configuration elements default to Ghostwire's defaults; please see
`config.ts`, `themes.ts`, and `components/branding/` for details. The default
theme options derive their colors, shadows, and type scale from the design
tokens of the configured iX theme (`styles/themes/ix/`), falling back to the
"community" iX theme if the configured one hasn't been loaded.

The OSS app in `packages/app/` creates the app using the configuration from
the `ghostwire-app-config` module, which defaults to its `src/defaultconfig.ts`
unless the `VITE_APP_CONFIG` environment variable points to a different module
at build time.
