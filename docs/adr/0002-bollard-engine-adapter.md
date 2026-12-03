# ADR 0002: Use Bollard behind an owned engine adapter

## Status

Accepted

## Date

2026-12-04

## Context

Dokinux needs typed, asynchronous access to Docker-compatible Engine APIs for containers, images, volumes, events, archives, exec sessions, and system information. Bollard 0.22.0 provides those methods and generated models from the Docker API 1.57 schema. Its client can negotiate down to an older daemon API.

Bollard’s generated request and response types follow upstream schema evolution. Sending them directly over Tauri IPC would couple frontend code to crate-specific optional fields, casing, and version drift. Connection setup also has a subtle boundary: Bollard 0.22.0 source resolves non-empty `DOCKER_HOST` before non-empty `DOCKER_CONTEXT`, then Docker config `currentContext`, then the platform default. `connect_with_current_context()` ignores `DOCKER_HOST`, and `connect_with_local_defaults()` is not context-aware. The official Docker CLI environment-variable reference instead says `DOCKER_CONTEXT` overrides `DOCKER_HOST`, while the pinned Docker CLI implementation resolves host first. This documentation-versus-implementation conflict means Dokinux must not claim either observed order is a stable Docker CLI contract and must fail closed when both variables are non-empty.

Bollard generates a BuildKit `ListenBuildHistory` client when its BuildKit feature is enabled, but the Docker-socket gRPC transport needed to use it is not a supported public high-level transport. Engine resource APIs and BuildKit history therefore need separate adapters.

## Decision

Pin `bollard = 0.22.0` and isolate it behind a `DockerGateway` used only by application services.

Connection rules:

1. Before any default connection, read non-empty `DOCKER_HOST` and `DOCKER_CONTEXT`. If both are non-empty and no endpoint was explicitly selected in Dokinux, fail closed with `ambiguous_environment`; do not call a constructor or target either daemon until the user explicitly selects an eligible Unix socket/context.
2. If no endpoint was explicitly selected and at most one variable is non-empty, resolve the candidate using Bollard’s verified order: non-empty `DOCKER_HOST` → non-empty `DOCKER_CONTEXT` → `$DOCKER_CONFIG/config.json` `currentContext` → platform default. Before any connection constructor is called, Dokinux validates that the resolved endpoint is a local Unix socket; `npipe://`, TCP/TLS, SSH, and unknown schemes return `unsupported_endpoint` with zero connection attempts. The validated socket is then opened through an explicit Unix-socket constructor so environment changes cannot redirect it. Bollard’s order conflicts with the official CLI reference’s context-over-host statement, so it is not a Docker CLI compatibility promise.
3. An explicit in-app context selection uses `connect_with_context(name)` only after confirming its endpoint is a local Unix socket; an explicit in-app socket selection uses the Unix-socket constructor. Explicit selections must not be overridden by either environment variable. Bollard transports available on Windows or for remote hosts are outside the Linux-only v0.1 boundary.
4. `connect_with_current_context()` is used only when its intentional behavior—ignoring `DOCKER_HOST` and resolving `DOCKER_CONTEXT` → config `currentContext` → default—is specifically required. `connect_with_local_defaults()` must not be presented as context-aware.
5. Every successful connection path calls the consuming async method `Docker::negotiate_version(self)` before API work. Clones made before negotiation must not be retained.
6. Startup ping/version/info calls use a bounded application timeout rather than relying on the approximately two-minute constructor default.

API rules:

- Use current `bollard::query_parameters::*OptionsBuilder` request builders, not deprecated generic option structs.
- Convert `bollard::models` into Dokinux-owned DTOs (`EngineSummary`, `ContainerRow`, `ContainerStatsSample`, `ImageRow`, `VolumeRow`, and stable errors) before IPC.
- Keep one event worker for the active engine and restart it on connection-generation changes.
- Treat missing/negative optional usage, platform, and count fields as unknown rather than zero.
- Do not enable Bollard’s BuildKit feature merely to obtain history, and do not implement a private `/grpc` h2c transport in v0.1.

## Consequences

- Compile-time API access and async streams are available without invoking the Docker CLI for routine Engine operations.
- Owned DTOs and a gateway make daemon-version and Bollard upgrades testable at one boundary.
- Version negotiation and capability calculation become mandatory connection steps.
- Some upstream fields will not be exposed until a Dokinux DTO deliberately adds them.
- Build history uses a separate Buildx CLI adapter, so application services must combine two capability sources.

## Alternatives rejected

- **Docker CLI for all operations:** rejected because parsing CLI output is less stable and makes high-volume Engine streams and structured errors harder to control.
- **Expose generated Bollard models over IPC:** rejected because it leaks dependency churn into generated frontend bindings and makes compatibility semantics implicit.
- **Raw HTTP against the socket:** rejected because it duplicates transport, serialization, negotiation, and streaming behavior already supplied by Bollard.
- **Use `connect_with_defaults()` without an environment ambiguity and transport guard:** rejected because Bollard and the pinned CLI implementation choose `DOCKER_HOST` when both variables are non-empty, while the official CLI reference says `DOCKER_CONTEXT` overrides `DOCKER_HOST`; destructive operations must fail closed instead of choosing a daemon under a contradictory contract. Every resolved endpoint must also pass the local-Unix-only check before connection.
- **Use `connect_with_local_defaults()` everywhere:** rejected because it does not resolve contexts.
- **Use Bollard’s generated BuildKit client for history:** rejected because the required Docker-socket gRPC transport is crate-private/not a supported public adapter surface.

## Verification notes

- Fixtures must cover negotiated Engine API versions from 1.40 through 1.57; an integration test must prove a schema-1.57 client negotiates down to the local API 1.56 daemon and to at least one older fixture/server.
- A source grep must find `negotiate_version()` on every connection path and no deprecated `bollard::container::ListContainersOptions<T>` usage.
- DTO serialization tests must remain stable when optional generated fields are absent.
- Environment-resolution tests must cover: both variables non-empty → `ambiguous_environment` with no connection attempt; host only; context only; neither with config `currentContext`; neither with platform default; empty values treated as unset; and explicit app-selected context/Unix socket winning over both variables.
- Transport tests must prove `npipe://`, TCP/TLS, SSH, and unknown context endpoints return `unsupported_endpoint` with zero connection attempts, even when Bollard can compile or resolve that transport on another platform.
- Context tests must separately cover `connect_with_current_context()` ignoring `DOCKER_HOST` and explicit local Unix-socket discovery.
- The dependency pin and `bollard-stubs = 1.57.0-rc.29.10.0` evidence must be rechecked before changing Bollard.

## References

- [Bollard 0.22.0 `Docker` API](https://docs.rs/bollard/0.22.0/bollard/struct.Docker.html)
- [Bollard 0.22.0 normalized manifest (`bollard-stubs` 1.57)](https://docs.rs/crate/bollard/0.22.0/source/Cargo.toml)
- [Bollard 0.22.0 connection source](https://github.com/fussybeaver/bollard/blob/v0.22.0/src/docker.rs)
- [Bollard context implementation at v0.22.0](https://github.com/fussybeaver/bollard/blob/v0.22.0/src/context.rs)
- [Docker Engine API version history](https://docs.docker.com/reference/api/engine/version-history/)
- [Official Docker CLI environment-variable reference](https://docs.docker.com/reference/cli/docker/#environment-variables)
- [Docker CLI pinned context-resolution source](https://github.com/docker/cli/blob/2261f64f723ca0e38caded393d0791218c474b49/cli/command/cli.go)
- [Docker contexts documentation](https://docs.docker.com/engine/manage-resources/contexts/)
- [BuildKit control protocol, future reference only](https://github.com/moby/buildkit/blob/v0.35.0/api/services/control/control.proto)
