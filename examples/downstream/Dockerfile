# An example of a downstream build using its own Dockerfile instead of the
# upstream deployments/gostwire/Dockerfile: it builds the example's own web app,
# embeds it into the service binary using the example's own webui package
# (“ownwebui” build tag), and assembles a minimal image as non-root user with the
# service binary's file capabilities. Please see docs/downstream.md for details.
#
# Unlike a downstream module in its own repository, this example builds against
# the Ghostwire sources in this repository: its go.mod replaces the Ghostwire
# module with ../.., and its web app links the ghostwire-ui library via
# portal:. Thus, the build context is the repository root, filtered by
# Dockerfile.dockerignore next to this Dockerfile:
#
#   docker buildx build -f examples/downstream/Dockerfile \
#     --build-arg VERSION=$(git describe --tags --always) \
#     --load -t gostwire:downstream-own .
#
# ⚠️ Requires Docker Buildx in order to keep the file capabilities of the
# service binary when copying it into the final image.

# VERSION is the version to stamp the binary and web app with.
ARG VERSION=""

# -- web app -----------------------------------------------------------------
#
# Build the example's own web app; its "yarn build" writes the static web app
# files into build/.
FROM --platform=${BUILDPLATFORM} node:24-trixie-slim AS webui
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
WORKDIR /src/examples/downstream/webui
# Install the dependencies exactly as pinned by the yarn.lock; this layer stays
# cached as long as the manifests don't change. The portal: link to the
# ghostwire-ui library needs only the library's manifest for this.
COPY webui/packages/ghostwire-ui/package.json /src/webui/packages/ghostwire-ui/
COPY examples/downstream/webui/package.json examples/downstream/webui/yarn.lock examples/downstream/webui/.yarnrc.yml ./
RUN corepack enable && yarn install --immutable
COPY webui/packages/ghostwire-ui/ /src/webui/packages/ghostwire-ui/
COPY examples/downstream/webui/ ./
ARG VERSION
RUN VITE_REACT_APP_GIT_VERSION="${VERSION#v}" yarn build

# -- service binary ----------------------------------------------------------
#
# Build the service binary with the web app embedded. lxkns' mount namespace
# sandbox requires cgo, and the binary is statically linked.
FROM golang:1.27-trixie@sha256:f18c3d73a184fb0582828510722e723b63a93f7188d11dd223d9be6f6880e65d AS builder
RUN apt-get update && \
    apt-get install -y --no-install-recommends libcap2-bin && \
    rm -rf /var/lib/apt/lists/*
ENV CGO_ENABLED=1
WORKDIR /src/examples/downstream
COPY go.mod go.sum /src/
COPY examples/downstream/go.mod examples/downstream/go.sum ./
RUN go mod download
COPY . /src/
COPY --from=webui /src/examples/downstream/webui/build/ ./webui/build/
ARG VERSION
# As the Ghostwire module gets replaced by its sources, its version can't be
# taken from the module version and thus needs to be stamped, too; downstream
# modules requiring a released Ghostwire version don't need to.
RUN --mount=type=cache,target=/root/.cache/go-build \
    ldflags="-s -w -extldflags=-static" && \
    if [ -n "${VERSION}" ]; then \
        ldflags="${ldflags} -X main.Version=${VERSION#v} -X github.com/siemens/ghostwire/v2.SemVersion=${VERSION#v}"; \
    fi && \
    go build -v -trimpath \
        -tags=osusergo,netgo,ownwebui \
        -ldflags="${ldflags}" \
        -o /gostwire ./cmd/gostwire && \
    setcap "cap_sys_admin,cap_sys_chroot,cap_sys_ptrace,cap_dac_read_search,cap_dac_override,cap_net_raw,cap_net_admin+ep" /gostwire
RUN mkdir -p /rootfs/etc && \
    printf 'root:x:0:0:root:/root:/usr/sbin/nologin\nnobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin\n' > /rootfs/etc/passwd && \
    printf 'root:x:0:\nnogroup:x:65534:\n' > /rootfs/etc/group

# -- final image -------------------------------------------------------------
FROM scratch
COPY --from=builder /rootfs/ /
COPY --from=builder /gostwire /gostwire
EXPOSE 5000
USER 65534
ENTRYPOINT ["/gostwire"]
CMD ["--http", "[::]:5000"]
ARG VERSION
LABEL org.opencontainers.image.title="gostwire-example" \
      org.opencontainers.image.description="Example downstream build of the Gostwire discovery service" \
      org.opencontainers.image.licenses="MIT" \
      org.opencontainers.image.version="${VERSION}"
