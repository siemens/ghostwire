// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

package main

import (
	"github.com/siemens/ghostwire/v2/cmd/gostwire/app"

	_ "example.org/ghostwire-downstream/decorator/hello" // additional decorator
	"example.org/ghostwire-downstream/endpoint"
	"example.org/ghostwire-downstream/webui"
)

// Version gets stamped at build time using -ldflags "-X main.Version=...".
var Version = "0.0.0-dev"

func main() {
	app.Main(
		app.WithName("gostwire-example"),
		app.WithDescription("example downstream build of the Gostwire discovery service"),
		app.WithVersion(Version),
		app.WithBrand(webui.Brand),
		app.WithUI(webui.FS()),
		app.WithRoutes(endpoint.Register),
		// overrides of the same route wrap each other in order, so the
		// response header gets added to the extended discovery results.
		app.WithRouteOverride(app.RoutePluginJSON, endpoint.ExtendJSON),
		app.WithRouteOverride(app.RoutePluginJSON, endpoint.OverrideJSON),
	)
}
