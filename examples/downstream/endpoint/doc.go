/*
Package endpoint provides an example additional HTTP endpoint
“/api/v1/hello” that runs a Gostwire discovery and returns the number of
containers found. Additionally, [ExtendDiscovery] adds example discovery
extension data to the discovery results of the upstream “/json” endpoint, and
[OverrideJSON] overrides this endpoint, adding a response header before calling
the upstream handler.
*/
package endpoint
