/*
Package webui provides the web UI to serve using the WithUI option of the
Gostwire service app package.

When built with the “ownwebui” build tag, such as by the example's own
Dockerfile, [FS] returns this example's own web app, embedded from the “build”
directory that “yarn build” writes. Downstream builds using their own
Dockerfile embed their own web UI build like this, as the upstream web UI
embedding using the “webui” build tag requires the web UI build inside the
Ghostwire module's sources, which only the upstream Dockerfile provides.

Otherwise, [FS] returns the upstream web UI, such as the one the upstream
Dockerfile builds and embeds.
*/
package webui
