// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

package endpoint

import (
	"encoding/json"
	"log/slog"
	"net/http"

	gostwire "github.com/siemens/ghostwire/v2"
	apiv1 "github.com/siemens/ghostwire/v2/api/v1"
	"github.com/siemens/ghostwire/v2/decorator/ieappicon"
	"github.com/spf13/cobra"
	"github.com/thediveo/lxkns/containerizer"
	"github.com/thediveo/lxkns/model"
	"github.com/thediveo/nonstd/xslog"
)

// HelloExtensionKey is the name of the top-level member of the “/json”
// discovery results containing the example's [HelloExtension] data.
const HelloExtensionKey = "example.org/hello"

// HelloExtension is the example's discovery extension data: the number of
// processes attached to each network namespace, keyed by the network
// namespace IDs (inode numbers), which the discovery results also use in their
// “netnsid” members.
type HelloExtension struct {
	Greeting          string                `json:"greeting"`
	NetworkNamespaces map[uint64]HelloNetns `json:"network-namespaces"`
}

// HelloNetns is the [HelloExtension] data of a single network namespace.
type HelloNetns struct {
	Processes int `json:"processes"`
}

// ExtendJSON reimplements the upstream “/json” endpoint, adding the
// [HelloExtension] data to the discovery results as their top-level
// [HelloExtensionKey] member; it is an app.RouteOverride. As it runs the
// discovery itself, it doesn't call the upstream handler.
func ExtendJSON(_ http.HandlerFunc, _ *cobra.Command, cizer containerizer.Containerizer) http.HandlerFunc {
	return func(w http.ResponseWriter, req *http.Request) {
		// Same as upstream: optionally discover the app icons of IE apps.
		labels := map[string]string{}
		if ieappicons, ok := req.URL.Query()["ieappicons"]; ok {
			labels[ieappicon.IEAppDiscoveryLabel] = ieappicons[0]
		}
		result := gostwire.Discover(req.Context(), cizer, labels)
		extended := struct {
			apiv1.DiscoveryResult
			Hello HelloExtension `json:"example.org/hello"`
		}{
			DiscoveryResult: apiv1.NewDiscoveryResult(result),
			Hello:           newHelloExtension(result),
		}
		w.Header().Set("Content-Type", "application/json")
		// The API v1 discovery result marshals correctly only by pointer.
		if err := json.NewEncoder(w).Encode(&extended); err != nil {
			slog.Error("cannot encode extended discovery result", xslog.Error(err))
		}
	}
}

// newHelloExtension returns the HelloExtension data of the specified
// discovery result.
func newHelloExtension(result gostwire.DiscoveryResult) HelloExtension {
	netnses := make(map[uint64]HelloNetns, len(result.Netns))
	for id := range result.Netns {
		netnses[id.Ino] = HelloNetns{}
	}
	for _, proc := range result.Lxkns.Processes {
		netns := proc.Namespaces[model.NetNS]
		if netns == nil {
			continue
		}
		if hello, ok := netnses[netns.ID().Ino]; ok {
			hello.Processes++
			netnses[netns.ID().Ino] = hello
		}
	}
	return HelloExtension{Greeting: "hello", NetworkNamespaces: netnses}
}
