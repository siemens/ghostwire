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
		app.WithDiscoveryExtension(endpoint.HelloExtensionKey, endpoint.ExtendDiscovery),
		// calls the upstream handler, so the discovery results keep their
		// extension data.
		app.WithRouteOverride(app.RoutePluginJSON, endpoint.OverrideJSON),
	)
}
