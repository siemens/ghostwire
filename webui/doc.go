/*
Package webui provides the Ghostwire web UI build as a file system, for
serving it using the WithUI option of the Gostwire service app package.

When built with the “webui” build tag, [FS] returns the web UI build embedded
from the “build” directory. Otherwise, [FS] returns the “webui/build” directory
relative to the current working directory, such as for development builds.

Embedding requires the web UI build to be in the “build” directory of the
Ghostwire module sources, as only the upstream Dockerfile arranges for. Builds
fetching the Ghostwire module from the Go module proxy, such as downstream
builds using their own Dockerfile, thus embed their own web UI build in their
own package instead.
*/
package webui
