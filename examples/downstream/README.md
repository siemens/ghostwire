# Example Downstream Module

A minimal example of a downstream Go module composing its own Gostwire service
from the upstream [`cmd/gostwire/app`](../../cmd/gostwire/app) package, adding:

- an additional decorator labelling all containers (`decorator/hello`),
- an additional HTTP endpoint `/api/v1/hello`, as well as an override of the
  upstream `/json` endpoint (`endpoint`),
- a web app with its own `package.json`, theme overrides, branding, and a help
  chapter with a living example, using the `ghostwire-ui` library via
  `portal:` (`webui`).

CI builds the module with the upstream `Dockerfile` and smoke-tests the
resulting image, and also builds the web app; please see [Downstream
Distributions](../../docs/downstream.md) for how to build them.

The web app's `yarn.lock` pins all its dependencies with their checksums,
including the dependencies of the `ghostwire-ui` library linked via `portal:`,
and CI installs them using `yarn install --immutable`. So after changing the
dependencies of the web app or of the library, update the web app's lockfile:
run `yarn install` in `webui/` here and commit the updated `yarn.lock`. To
keep the versions in sync with the upstream web UI instead of resolving the
latest ones, first copy `../../webui/yarn.lock` over the web app's `yarn.lock`;
`yarn install` then keeps the upstream versions and drops what the web app
doesn't need.
