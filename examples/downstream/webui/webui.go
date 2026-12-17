// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

//go:build ownwebui

package webui

import (
	"embed"
	"io/fs"
)

// Brand is the brand name of this example's own web app; the service passes it
// to the web app, as it otherwise would pass its default brand name instead.
const Brand = "Example Netview"

//go:embed all:build
var build embed.FS

// FS returns this example's own web app build.
func FS() fs.FS {
	uifs, _ := fs.Sub(build, "build")
	return uifs
}
