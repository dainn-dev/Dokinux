# ADR 0005: Limit v0.1 to local engine endpoints

## Status

Accepted

## Date

2026-12-04

## Context

Docker contexts can describe local Unix sockets, Windows named pipes, TCP/TLS endpoints, and SSH-backed endpoints. Supporting a context name is therefore not the same as supporting every endpoint encoded by that context. Dokinux v0.1 is Linux-only and accepts local Unix-socket contexts only. `npipe://`, TCP/TLS, SSH, and unknown transports are unsupported and rejected before any connection attempt, even if Bollard can compile or resolve them on another platform. Remote connections additionally require credential storage, certificate/path handling, host-key verification, latency and disconnect behavior, and a broader diagnostics-redaction surface.

The v0.1 goal is dependable local Linux operation against one existing engine at a time. The planned test environments are local rootful Docker, local rootless Docker, and Docker Desktop for Linux. Podman exposes a Docker API compatibility service, but documents compatibility with Docker API v1.40 rather than full Docker/Buildx behavior; unsupported requested API versions may not be rejected. It must not be presented as parity with Docker Engine.

## Decision

The official v0.1 support boundary is one active local Docker engine at a time:

| Endpoint/backend | v0.1 status | Discovery/behavior |
|---|---|---|
| Rootful Docker Unix socket | Supported | Probe `/var/run/docker.sock` and `/run/docker.sock`; negotiate API. |
| Rootless Docker Unix socket | Supported | Probe `$XDG_RUNTIME_DIR/docker.sock`; require user-configured rootless Engine. |
| Docker Desktop for Linux | Supported | Respect Docker context selection and local Desktop socket/context; no Desktop runtime management. |
| Other local Docker Unix-socket contexts | Supported when resolvable | Validate that the resolved endpoint is a local Unix socket and negotiate capabilities. |
| Podman rootless/rootful Unix service | Experimental, best effort | Probe `$XDG_RUNTIME_DIR/podman/podman.sock` and `/run/podman/podman.sock`; label backend and gate unsupported features. |
| `npipe://` context | Not supported in v0.1 | Surface `unsupported_endpoint`; make zero connection attempts. Windows is outside the v0.1 platform boundary. |
| TCP/TLS, SSH, or other non-Unix context | Not supported in v0.1 | Show the context but disable connection with a specific explanation and zero connection attempts. |
| Multi-engine simultaneous dashboard | Deferred | Persist one selected connection; switching increments connection generation and cancels old work. |

When Dokinux has no explicit endpoint selection, it inspects non-empty `DOCKER_HOST` and `DOCKER_CONTEXT` before calling Bollard. If both are non-empty, startup fails closed with `ambiguous_environment` and requires an explicit in-app Unix-socket/context selection; it must not silently choose a daemon. Bollard 0.22.0 and the pinned Docker CLI implementation resolve host before context, but the official Docker CLI environment-variable reference says `DOCKER_CONTEXT` overrides `DOCKER_HOST`. This direct documentation-versus-implementation conflict is another reason not to promise Docker CLI-compatible precedence. With at most one variable set, Dokinux resolves the candidate using Bollard’s actual order, validates that it is a local Unix socket, and opens it through an explicit Unix-socket constructor so environment changes cannot redirect it. Explicit in-app Unix-socket/context selection is not overridden by environment variables. Unsupported transport schemes are rejected rather than downgraded or passed to Bollard.

Capabilities are based on the detected backend, negotiated Engine API, and Buildx probe—not on endpoint path alone. In particular, Builds are disabled when Buildx/history is absent, and Podman does not inherit Docker-only capabilities by assumption.

Dokinux never repairs socket permissions, starts services, or executes privileged commands. Error remediation is guidance only.

## Consequences

- Security and test scope remain bounded for v0.1.
- Existing local Docker workflows, including rootless and Docker Desktop Linux contexts, are preserved.
- Users with remote Docker contexts cannot connect in v0.1 even if the Docker CLI can.
- Podman users receive useful best-effort Engine features without a false compatibility guarantee.
- Switching engines requires strict cancellation and generation-scoped caches to avoid cross-engine data leakage.

## Alternatives rejected

- **Support every Docker context scheme:** rejected because context discovery alone does not solve TLS credential handling, SSH verification, secure storage, remote latency, or support testing.
- **Accept plain remote TCP:** rejected because unauthenticated daemon access grants broad host control and Docker/Podman both warn against insecure exposure.
- **Advertise Podman as fully supported:** rejected because its compatibility endpoint targets Docker API v1.40 and Buildx/BuildKit history parity is not guaranteed.
- **Auto-fallback from an unsupported context to the default socket:** rejected because it could operate on the wrong engine.
- **Connect to multiple engines simultaneously:** deferred to avoid multiplying event workers, stream ownership, cache partitioning, and destructive-action ambiguity.

## Verification notes

- Integration smoke tests must separately cover rootful Docker, rootless Docker, and Docker Desktop Linux context.
- Environment-resolution tests must cover both variables set (`ambiguous_environment`, zero connection attempts), host only, context only, config-only, platform default, empty values, and explicit app-selected Unix socket/context overriding environment ambiguity.
- Unit/fixture tests must reject `npipe://`, TCP/TLS, SSH, and unknown schemes with `unsupported_endpoint` and zero connection attempts; an npipe context must remain visible as unsupported rather than disappearing or triggering Windows support.
- Podman tests must identify the backend as experimental and gate Builds unless independently proven available.
- Engine switching must cancel the old event worker and all streams/children, clear generation-scoped caches, and ignore late old-generation messages.
- Error fixtures must distinguish socket missing, permission denied, timeout, daemon response, and unsupported endpoint.

## References

- [Docker contexts](https://docs.docker.com/engine/manage-resources/contexts/)
- [Official Docker CLI environment-variable reference](https://docs.docker.com/reference/cli/docker/#environment-variables)
- [Docker CLI pinned context-resolution source](https://github.com/docker/cli/blob/2261f64f723ca0e38caded393d0791218c474b49/cli/command/cli.go)
- [Docker rootless mode](https://docs.docker.com/engine/security/rootless/)
- [Docker daemon attack-surface guidance](https://docs.docker.com/engine/security/protect-access/)
- [Podman system service and Docker compatibility endpoint](https://docs.podman.io/en/latest/markdown/podman-system-service.1.html)
- [Bollard 0.22.0 context implementation](https://github.com/fussybeaver/bollard/blob/v0.22.0/src/context.rs)
