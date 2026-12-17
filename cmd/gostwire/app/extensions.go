// (c) Siemens AG 2026
//
// SPDX-License-Identifier: MIT

package app

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/http"

	"github.com/spf13/cobra"
	"github.com/thediveo/nonstd/sets"
	"github.com/thediveo/nonstd/xslog"

	gostwire "github.com/siemens/ghostwire/v2"
	apiv1 "github.com/siemens/ghostwire/v2/api/v1"
)

// upstreamDiscoveryMembers are the top-level members of the API v1 discovery
// results.
var upstreamDiscoveryMembers = sets.New("metadata", "network-namespaces", "pid-namespaces")

// checkDiscoveryExtensions returns an error if any discovery extension has an
// empty, duplicate, or upstream key.
func (c *config) checkDiscoveryExtensions() error {
	keys := sets.New[string]()
	for _, extension := range c.extensions {
		switch {
		case extension.key == "":
			return errors.New("discovery extension without key")
		case upstreamDiscoveryMembers.Contains(extension.key):
			return fmt.Errorf("discovery extension key %q is an upstream member of the discovery results", extension.key)
		case keys.Contains(extension.key):
			return fmt.Errorf("duplicate discovery extension key %q", extension.key)
		}
		keys.Add(extension.key)
	}
	return nil
}

// configKey is the context key of the service configuration.
type configKey struct{}

// withConfig returns a context carrying the specified service configuration,
// so that route handler plugins can find it using their command's context.
func withConfig(ctx context.Context, cfg *config) context.Context {
	return context.WithValue(ctx, configKey{}, cfg)
}

// discoveryExtensionsOf returns the discovery extensions configured for the
// service run by the specified command, if any.
func discoveryExtensionsOf(cmd *cobra.Command) []discoveryExtension {
	ctx := cmd.Context()
	if ctx == nil {
		return nil
	}
	if cfg, ok := ctx.Value(configKey{}).(*config); ok {
		return cfg.extensions
	}
	return nil
}

// marshalDiscoveryResult returns the API v1 JSON representation of the
// specified discovery result, with the data of the specified discovery
// extensions added as further top-level members, in order. Extensions failing
// to return their data, or returning nil data, get omitted.
func marshalDiscoveryResult(
	req *http.Request, cmd *cobra.Command, result gostwire.DiscoveryResult, extensions []discoveryExtension,
) ([]byte, error) {
	v1result := apiv1.NewDiscoveryResult(result)
	// API v1 discovery results marshal correctly only when addressable.
	b, err := json.Marshal(&v1result)
	if err != nil {
		return nil, err
	}
	if len(extensions) == 0 {
		return b, nil
	}
	if !bytes.HasSuffix(b, []byte("}")) {
		return nil, errors.New("discovery result isn't a JSON object")
	}
	b = b[:len(b)-1]
	for _, extension := range extensions {
		data, err := extension.extender(req, cmd, result)
		if err != nil {
			slog.Warn("cannot extend discovery result",
				slog.String("key", extension.key), xslog.Error(err))
			continue
		}
		if data == nil {
			continue
		}
		member, err := json.Marshal(data)
		if err != nil {
			slog.Warn("cannot marshal discovery result extension",
				slog.String("key", extension.key), xslog.Error(err))
			continue
		}
		key, _ := json.Marshal(extension.key)
		b = append(append(append(append(b, ','), key...), ':'), member...)
	}
	return append(b, '}'), nil
}
