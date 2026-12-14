// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

package endpoint

import (
	"net/http"

	gostwire "github.com/siemens/ghostwire/v2"
	"github.com/spf13/cobra"
	"github.com/thediveo/lxkns/model"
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

// ExtendDiscovery returns the [HelloExtension] data of the specified
// discovery result, which the upstream “/json” endpoint adds to the discovery
// results as their top-level [HelloExtensionKey] member; it is an
// app.DiscoveryExtender.
func ExtendDiscovery(_ *http.Request, _ *cobra.Command, result gostwire.DiscoveryResult) (any, error) {
	return newHelloExtension(result), nil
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
