<img align="right" width="100" height="100" src="docs/media/ghostwire.svg" style="padding: 0 0 1ex 0.8em">

[![Siemens](https://img.shields.io/badge/github-siemens-009999?logo=github)](https://github.com/siemens)
[![Industrial Edge](https://img.shields.io/badge/github-industrial%20edge-e39537?logo=github)](https://github.com/industrial-edge)
[![Edgeshark](https://img.shields.io/badge/github-Edgeshark-003751?logo=github)](https://github.com/siemens/edgeshark)

# Ghostwire Virtual Communication Discovery

[![PkgGoDev](https://pkg.go.dev/badge/github.com/siemens/ghostwire/v2)](https://pkg.go.dev/github.com/siemens/ghostwire/v2)
[![GitHub](https://img.shields.io/github/license/siemens/ghostwire)](https://img.shields.io/github/license/siemens/ghostwire)
[![build and test](https://github.com/siemens/ghostwire/actions/workflows/buildandtest.yaml/badge.svg?branch=main)](https://github.com/siemens/ghostwire/actions/workflows/buildandtest.yaml)
<br/>
![goroutines](https://img.shields.io/badge/go%20routines-not%20leaking-success)
![file descriptors](https://img.shields.io/badge/file%20descriptors-not%20leaking-success)
![Coverage](https://img.shields.io/badge/Coverage-89.1%25-brightgreen)

**G(h)ostwire** discovers the virtual (or not) network configuration inside
_Linux_ hosts – and can be deployed as a REST service or consumed as a Go
module. It comes with its unique container engine discovery that auto-discovers
multiple container engines in hosts, including engines _inside containers_.
Ghostwire not only understands containers, but also Composer projects,
Kubernetes pods, and devcontainers.

Currently supported container engines are:
- [containerd](https://containerd.io), 
- [Docker](https://docker.com),
- [CRI-O](https://cri-o.io),
- [podman](https://podman.io) – when set up to be socket-activated by `systemd`
  (see also [podman Quick Start: Starting the service with
  systemd](https://github.com/containers/podman/blob/main/pkg/bindings/README.md#quick-start)).
  Please note that we only support the Docker-compatible API, but not the
  podman-proprietary workload features, such as podman pods.

Ghostwire is also Kubernetes-aware and even understands that KinD simulates
Kubernetes nodes in Docker containers.

## Quick Start

We provide multi-architecture Docker images for `linux/amd64` and `linux/arm64`.
First, ensure that you have the Docker _compose_ plugin v2 installed. For Debian
users it is strongly recommended to install docker-ce instead of docker.io
packages, as these are updated on a regular basis.

Make sure you have a Linux kernel of at least version 4.11 installed, however we
highly recommend at least kernel version 5.6 or later.

```bash
wget -q --no-cache -O - \
  https://github.com/siemens/ghostwire/raw/main/deployments/wget/docker-compose.yaml \
  | docker compose -f - up
```

Finally, visit http://localhost:5000 and start looking around the virtual
container networking, IP and DNS configuration, open and forwarded ports, and
much more.

> [!WARNING]
> This quick start deployment will **expose TCP port 5000** also to clients
> external to your host. Make sure to have proper network protection in place.

## Eye Candy!

### Lots of Virtual "Wires"

A slightly busy Industrial Edge host:

![Edgeshark wiring screenshot](media/edgeshark%20screenshot.png)

### IP & DNS Configuration

...lots of gory configuration details:

![Edgeshark details screenshot](media/edgeshark%20screenshot%20details.png)

For instance: container/process capabilities, with Docker non-standard
capabilities being highlighted. Open and connected ports, and forwarded ports,
all with the containers and processes serving them. Other Docker containers
addressable from your container using DNS names for Docker services and
containers.

## See the Current System State

Information is gathered as much as possible from Linux APIs in order to show the
current _effective_ state, instead of potentially invalid or stale engineering
configuration. Container engines are only queried in order to understand which
processes and network elements have a user-space meaning beyond the kernel-space
view.

Teaming up Ghostwire with [Packetflix](https://github.com/siemens/packetflix)
makes [Wireshark](https://www.wireshark.org/) container-aware: a simple click on
one of the "shark fin" buttons starts a Wireshark session, directly capturing
network traffic inside a container (or even [KinD](https://kind.sigs.k8s.io/)
pod).

## Edgeshark Project

Ghostwire is part of the "Edgeshark" project that consist of several
repositories:
- [Edgeshark Hub repository](https://github.com/siemens/edgeshark) with Edgeshark Industrial Edge App.
- **Ghostwire discovery service**
- [Packetflix packet streaming service](https://github.com/siemens/packetflix)
- [Containershark Extcap plugin for
  Wireshark](https://github.com/siemens/cshargextcap)
- [csharg (CLI)](https://github.com/siemens/csharg)
- [mobydig](https://github.com/siemens/mobydig)
- [ieddata](https://github.com/siemens/ieddata)
- [turtlefinder](https://github.com/siemens/turtlefinder)

## Documentation

For deployment, usage and development information, please see the accompanying
documentation in `docs/`. The most convenient way to view this documentation is
with the help of [docsify](https://docsify.js.org/): inside the dev container,
the documentation is automatically served at
[http://localhost:3300](http://localhost:3300) (restart it using
`docsify-serve`, if necessary). Use `make redocsify` to regenerate the REST API
documentation.

## Build & Deploy

Building the Packetflix service requires the Go toolchain, `make`, a C compiler
(used by cgeo), and finally Docker installed.

The preferred build method is as a containerized service. For development, a
standalone binary as well as the webui assets can be built outside of any
container.

> **IMPORTANT:** the Ghostwire service exposes (read-only) host information on
> port 5000. Never expose this services without taking additional security
> measures.

### Container Service

To build and deploy the Gostwire containerized service and exposing it at port
5000 of the host (requires the build(x) plugin to be installed, which is GA on
Linux for some time now):

```bash
make deploy
```

For more information, please refer to the (docsified) documentation in `docs/`.

### Standalone Service Binary

The dev container comes with Go, Node.js and yarn already set up. To build the
standalone service binary with the web UI embedded:

```bash
(cd webui && yarn install && yarn build)
go build -tags=osusergo,netgo,webui \
    -ldflags="-s -w -extldflags=-static" ./cmd/gostwire
sudo ./gostwire --debug
```

For development, leave out the `webui` build tag: the binary then doesn't
embed the web UI, but serves it from the `webui/build` directory relative to
its current working directory, so start it from the repository root. After
rebuilding the web UI, reloading it in the browser suffices, without rebuilding
the binary:

```bash
go build ./cmd/gostwire
sudo ./gostwire --debug
```

For web UI development with hot reloading, additionally start the Vite
development server: it serves the web UI on port 3400 and forwards the API
calls to the Gostwire service on port 5000:

```bash
cd webui && yarn dev
```

### Downstream Distributions

Downstream builds can compose their own service binaries and container images
from this repository without forking it, adding their own decorators, HTTP
endpoints, and web UI theming and branding. Please see [Downstream
Distributions](docs/downstream.md) for details.

## Go Module Documentation

Inside the dev container, the Go module documentation is automatically served by
`pkgsite` at
[http://localhost:6060/github.com/siemens/ghostwire/v2](http://localhost:6060/github.com/siemens/ghostwire/v2)
(restart it using `pkgsite-serve`, if necessary).

## Make Targets

- `make`: lists all targets.
- `make clean`: removes build and testing artefacts.
- `make redocsify`: regenerates the REST API documentation in `docs/api/`.
- `make deploy`: builds and deploys the containerized Ghostwire service on host
  port 5000.
- `make undeploy`: removes the containerized Ghostwire service deployment.
- `make e2e`: runs the web UI end-to-end tests against mocked discovery data.
- `make e2e-live`: runs the web UI end-to-end tests against a containerized
  Ghostwire service; please see [End-to-End
  Tests](webui/README.md#end-to-end-tests) for details.

# Contributing

Please see [CONTRIBUTING.md](CONTRIBUTING.md).

## License and Copyright

(c) Siemens AG 2023

[SPDX-License-Identifier: MIT](LICENSE)
