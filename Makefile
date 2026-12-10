GETVERSION = export VERSION=$$(git describe --tags --always --dirty)

# The pinned Redocly CLI, so that regenerating the API docs reproduces them.
REDOCLY_CLI := 2.89.0
REDOCLY_IMAGE := redocly/cli:$(REDOCLY_CLI)@sha256:21bfe44bfeca9bde8eb099314e1ee19a7fd6ee7668248763344c893fb4127c6a

# Falls back to the redocly/cli container when there's no npx or only a Windows npx (WSL interop),
# as the latter can't work on UNC paths like \\wsl.localhost\...
REDOCLY = case "$$(command -v npx)" in \
		""|/mnt/*) redocly() { docker run --rm --user "$$(id -u):$$(id -g)" -v "$$PWD":/spec -w /spec $(REDOCLY_IMAGE) "$$@"; } ;; \
		*) redocly() { npm_config_yes=true npx @redocly/cli@$(REDOCLY_CLI) "$$@"; } ;; \
	esac

# Drops the unconditional "now renders docs with Redoc 3" banner, keeping the exit code.
GENAPIDOC = $(REDOCLY); out=$$(redocly build-docs -t api/openapi-spec/redoc.hbs -o docs/api/index.html api/openapi-spec/ghostwire-v1.yaml 2>&1); rc=$$?; printf '%s\n' "$$out" | sed '/╔/,/╚/d;/^\s*$$/d'; exit $$rc

tools := gostwire gostdump lsallnifs lsnetdev

DOCKERFILE := deployments/gostwire/Dockerfile
TRIVY_IMAGE := aquasec/trivy:0.76.1@sha256:790fd66d1697395d8693d1acaa1ea702406a20f109b6fc7bac8db623eca6c06c

.PHONY: help clean redocsify deploy undeploy bump-debian e2e e2e-live

help: ## list available targets
	@# Derived from Gomega's Makefile (github.com/onsi/gomega) under MIT License
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-16s\033[0m %s\n", $$1, $$2}'

clean: ## cleans up build and testing artefacts
	rm -f $(tools) coverage.html coverage.out __debug_bin

redocsify: ## generate the API docs in docs/api
	@$(GENAPIDOC)

# When snapshot.debian.org is down (apt hangs on "Ign:" lines or fails with
# 503/504), use "make deploy DEBIAN_SNAPSHOT=" to build from the live Debian
# mirrors instead; package versions then aren't pinned, so for local use only.
#
# Before "docker compose up", any terminal input that piled up during the build
# gets discarded, such as stray key presses or terminal focus reports, as it
# would otherwise swallow the first Ctrl+C. Compose's interactive navigation
# menu reads keys using github.com/eiannone/keyboard, which reads only upon
# SIGIO, so it misses any input already pending when it takes over the
# terminal. This input then gets read only together with the next key press,
# typically the first Ctrl+C. When this input starts with an ESC, the whole lot
# is taken to be a single unrecognized escape sequence, silently dropping the
# Ctrl+C. Longer (re)builds make this likely, while their progress display hides
# the echoed input. Switching the terminal into non-canonical mode without any
# minimum count and timeout lets cat drain the pending input and then return
# immediately; the original terminal settings get restored afterwards.
deploy: ## deploy Gostwire service exposed on host port 5000
	@$(GENAPIDOC)
	( \
		$(GETVERSION) \
		&& echo "deploying version" $$VERSION \
		&& scripts/docker-build.sh $(DOCKERFILE) \
			-t gostwire \
			--build-arg VERSION=$$VERSION \
			$(if $(filter command line environment,$(origin DEBIAN_SNAPSHOT)),--build-arg DEBIAN_SNAPSHOT=$(DEBIAN_SNAPSHOT)) \
			--build-context webappsrc=./webui \
	)
	@if [ -t 0 ]; then s=$$(stty -g); stty -icanon min 0 time 0; cat >/dev/null; stty "$$s"; fi
	docker compose -p gostwire -f deployments/gostwire/docker-compose.yaml up

undeploy: ## remove any Gostwire service deployment
	docker compose -p gostwire -f deployments/gostwire/docker-compose.yaml down

e2e: ## run web UI end-to-end tests against mocked discovery data
	cd webui && yarn e2e

# Set GW_E2E_IMAGE to an existing Gostwire image to skip building one.
e2e-live: ## run web UI end-to-end tests against a containerized Gostwire service
	cd webui && yarn e2e:live

# Trivy exits with 3 only when it finds fixable vulnerabilities, so that other
# failures still abort.
bump-debian: ## list Debian security fixes missing from the image, then bump the Debian snapshot
	@set -e; \
	tar=$$(mktemp); trap 'rm -f "$$tar"' EXIT; \
	scan() { \
		echo "==> building image..." && \
		scripts/docker-build.sh $(DOCKERFILE) --load -t gostwire:bump-debian \
			--build-context webappsrc=./webui >/dev/null && \
		echo "==> exporting image..." && \
		docker save gostwire:bump-debian -o "$$tar" && \
		echo "==> scanning image with Trivy..." && \
		docker run --rm -v "$$tar:/image.tar:ro" -v gostwire-trivy-cache:/root/.cache $(TRIVY_IMAGE) \
			image --input /image.tar --scanners vuln --pkg-types os --ignore-unfixed --exit-code 3; \
	}; \
	old=$$(sed -n 's/^ARG DEBIAN_SNAPSHOT=//p' $(DOCKERFILE)); \
	echo "Scanning image with Debian snapshot $$old..."; \
	scan || [ $$? -eq 3 ]; \
	snapshot=$$(date -u +%Y%m%dT%H%M%SZ); \
	sed -i "s/^ARG DEBIAN_SNAPSHOT=.*/ARG DEBIAN_SNAPSHOT=$$snapshot/" $(DOCKERFILE); \
	echo "Bumped to Debian snapshot $$snapshot, rescanning..."; \
	rc=0; scan || rc=$$?; \
	case $$rc in \
	0) echo "No Debian security fixes missing." ;; \
	3) ;; \
	*) sed -i "s/^ARG DEBIAN_SNAPSHOT=.*/ARG DEBIAN_SNAPSHOT=$$old/" $(DOCKERFILE); \
		echo "Rescan failed, reverted to Debian snapshot $$old." >&2 ;; \
	esac; \
	exit $$rc
