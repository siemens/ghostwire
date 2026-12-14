/*
Package edgecore locates the core runtime container “edge-iot-core” of an
Industrial Edge device in a discovery result, and gives read-only access to the
files inside it, such as the configuration of the device's reverse proxy.

The [github.com/siemens/ieddata] module already reads the app engine databases
of the core runtime container, such as the installed apps in its
“platformbox.db”. It serves Industrial Edge apps, which don't have any
discovery result: unless passed the PID of the core runtime container, it
locates the container itself, creating a new watcher of the Docker engine each
time it opens a database. Gostwire's decorators and discovery extensions,
including those of downstream builds, instead already have the container
engines with their containers at hand, as part of the discovery results. This
package builds on that:

  - [Container] finds the core runtime container in the container engines of
    a discovery result, such as in
    [github.com/siemens/ghostwire/v2.DiscoveryResult.Engines], without another
    connection to Docker. The container and its PID are thus consistent with
    the rest of the discovery result; it returns the core runtime container
    only with a non-zero PID, ready for accessing its files. Ghostwire's own
    decorators use it, too, so that the detection of the core runtime
    container lives in a single place.
  - [RootFS] returns the files of the core runtime container, as seen by its
    initial process, as a [wormholes.FS], resolving symbolic links inside the
    container instead of on the host. This covers the files beyond the app
    engine databases, such as the reverse proxy configuration in
    “/etc/nginx/conf.d” or the app icons. The same file system also opens the
    app engine databases using [ieddata.OpenFS].

For instance, a discovery extension of a downstream build reading the reverse
proxy configuration and the installed apps of an Industrial Edge device:

	if core := edgecore.Container(result.Engines); core != nil {
		fsys := edgecore.RootFS(core.PID)
		confs, err := fs.ReadDir(fsys, "etc/nginx/conf.d")
		// ...
		db, err := ieddata.OpenFS(fsys, "data/app_engine/db/"+ieddata.PlatformBoxDb)
		// ...
	}

Reading the files of other processes requires the capabilities of the Gostwire
service, such as CAP_SYS_PTRACE and CAP_DAC_READ_SEARCH.
*/
package edgecore
