# Example Downstream Module

A minimal example of a downstream Go module composing its own Gostwire service
from the upstream [`cmd/gostwire/app`](../../cmd/gostwire/app) package, adding:

- an additional decorator labelling all containers (`decorator/hello`),
- an additional HTTP endpoint `/api/v1/hello`, discovery extension data added
  to the upstream `/json` endpoint with the number of processes attached to
  each network namespace, as well as an override of the `/json` endpoint
  adding a response header (`endpoint`),
- a web app with its own `package.json`, theme overrides, branding, a help
  chapter with a living example, as well as a discovery extension parsing the
  additional data with a "Processes" view showing it next to the containee
  navigator, filtered by the navigator's filter, with a screenshot button and
  containee badges leading to the containees' details, using the
  `ghostwire-ui` library via `portal:` (`webui`); its Go package embeds the web
  app's build when built with the `ownwebui` build tag, and otherwise serves
  the upstream web UI,
- its own `Dockerfile`, building the image with the example's own web app
  embedded, instead of using the upstream `Dockerfile`.

CI builds the module with the upstream `Dockerfile` as well as with its own
`Dockerfile`, smoke-tests both resulting images, and also builds the web app;
please see [Downstream Distributions](../../docs/downstream.md) for how to
build them.

The web app's `yarn.lock` pins all its dependencies with their checksums,
including the dependencies of the `ghostwire-ui` library linked via `portal:`,
and CI installs them using `yarn install --immutable`. So after changing the
dependencies of the web app or of the library, update the web app's lockfile:
run `yarn install` in `webui/` here and commit the updated `yarn.lock`. To
keep the versions in sync with the upstream web UI instead of resolving the
latest ones, first copy `../../webui/yarn.lock` over the web app's `yarn.lock`;
`yarn install` then keeps the upstream versions and drops what the web app
doesn't need.
