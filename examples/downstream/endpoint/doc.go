/*
Package endpoint provides an example additional HTTP endpoint
“/api/v1/hello” that runs a Gostwire discovery and returns the number of
containers found. Additionally, it overrides the upstream “/json” endpoint
twice: [ExtendJSON] reimplements it, adding example discovery extension data
to the discovery results, and [OverrideJSON] adds a response header before
calling the handler it overrides.
*/
package endpoint
