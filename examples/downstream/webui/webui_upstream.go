// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

//go:build !ownwebui

package webui

import (
	"io/fs"

	upstream "github.com/siemens/ghostwire/v2/webui"
)

// Brand is empty, keeping the service's default brand name of the upstream web
// UI.
const Brand = ""

// FS returns the upstream web UI.
func FS() fs.FS {
	return upstream.FS()
}
