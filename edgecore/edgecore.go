// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

package edgecore

import (
	"github.com/siemens/ieddata"
	"github.com/thediveo/lxkns/model"
	"github.com/thediveo/procfsroot/wormholes"
	"github.com/thediveo/whalewatcher/v2/engineclient/moby"
)

// Container returns the Industrial Edge core runtime container named
// “edge-iot-core” and managed by Docker in the specified container engines,
// if any, and if it has a non-zero PID, so that callers can access its files
// and databases; otherwise, it returns nil.
func Container(engines []*model.ContainerEngine) *model.Container {
	for _, engine := range engines {
		if engine.Type != moby.Type {
			continue
		}
		for _, container := range engine.Containers {
			if container.Name != ieddata.EdgeIotCoreContainerName {
				continue
			}
			if container.PID == 0 {
				return nil
			}
			return container
		}
	}
	return nil
}

// RootFS returns a read-only file system of the files seen by the process with
// the specified PID, such as the initial process of a container. Unlike
// [os.DirFS] of “/proc/[PID]/root”, it resolves symbolic links, including
// absolute ones, inside the process' root instead of the caller's root.
func RootFS(pid model.PIDType) *wormholes.FS {
	return wormholes.New(int(pid))
}
