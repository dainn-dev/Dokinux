# ADR 0003: Use a constrained Buildx CLI adapter for build history

## Status

Accepted

## Date

2026-12-04

## Context

The Engine API exposed through Bollard covers normal image builds but does not provide a supported public high-level path to BuildKit’s `ListenBuildHistory` over the Docker socket. Buildx provides machine-oriented history, logs, builder, disk-usage, and prune commands and is already the user-facing compatibility layer for Docker builders.

The Buildx history surface evolved across releases: v0.20 introduced history; v0.21 added machine-readable formatting to `history inspect`; v0.22 added import into Docker Desktop; and v0.23 added `history ls --filter` and `history export`. Observed output is not uniform: local Buildx 0.38.1 emits JSONL with lower-snake-case fields for `history ls --format json`, while inspect emits a JSON object with different casing. Human table output is not an API.

Spawning a host CLI carries injection, cancellation, output-volume, and process-leak risks. Those risks require an adapter with a narrower contract than arbitrary shell access.

## Decision

Implement a backend-only `BuildxAdapter` around `tokio::process::Command` and the existing `docker buildx` plugin.

Process rules:

- Resolve the `docker` executable once. Diagnostics may expose its version and a sanitized path only: remove/replace user and home-directory components, credentials, query material, and other security-sensitive prefixes; never export the unredacted executable path.
- Pass every argument separately; never use `sh -c`, shell interpolation, or Tauri’s shell plugin.
- Validate builder names and history references discovered from Buildx; use structured flag/value arguments and an option terminator where the command accepts one.
- Read stdout and stderr concurrently, enforce timeouts and finite line/frame limits, and kill/reap the child on cancellation, route close, engine switch, or app shutdown.
- Set the selected Docker context/environment explicitly and narrowly.
- Pass the selected builder explicitly to every builder-scoped operation using `--builder NAME` (or a documented positional builder form where required). Never rely on the current builder or `BUILDX_BUILDER`. `docker buildx ls --format json` is the only all-builders exception.

Capability rules:

| Detected Buildx | Dokinux behavior |
|---|---|
| Missing or `<0.20.0` | Builds unavailable; show remediation. |
| `>=0.20.0`, `<0.21.0` | Basic history list/log/remove only; do not parse human inspect output. |
| `>=0.21.0`, `<0.22.0` | Enable machine-readable inspect/full details. |
| `>=0.22.0`, `<0.23.0` | Record import capability, but keep import disabled on plain Engine because the command targets Docker Desktop. |
| `>=0.23.0` | Enable server-side history filters and `.dockerbuild` export; import remains environment-gated. |

Use machine output only; `NAME` is the selected builder and is mandatory on every builder-scoped command:

- `docker buildx ls --format json` (all-builders discovery exception)
- `docker buildx inspect --builder NAME`
- `docker buildx history ls --builder NAME --no-trunc --format json`
- `docker buildx history inspect --builder NAME REF --format json`
- `docker buildx history logs --builder NAME REF --progress rawjson`
- `docker buildx history rm --builder NAME REF`
- `docker buildx history export --builder NAME --finalize -o PATH REF` when supported
- `docker buildx du --builder NAME --format json`
- `docker buildx prune --builder NAME` after a same-builder preview and confirmation

Parsers must accept JSONL, JSON arrays/objects where applicable, known casing variants, absent fields, and malformed individual lines according to command-specific error policy. Build args are potentially sensitive and remain collapsed by default.

## Consequences

- Dokinux can deliver build history on ordinary Docker/Buildx installations without implementing private BuildKit transport.
- Builds correctly degrade independently from container/image/volume support.
- Process supervision, parser fixtures, and version probing become release-critical.
- CLI output drift remains a risk, mitigated by version gates and sanitized fixtures for Buildx 0.20–0.39.
- Dokinux cannot promise cancellation of a build started by another process; closing a log view only terminates Dokinux’s log child.

## Alternatives rejected

- **Direct BuildKit gRPC over Docker’s private `/grpc` h2c transport:** rejected for v0.1 because Bollard does not expose the required transport as a stable public high-level API.
- **Enable Bollard’s BuildKit feature and assemble internal pieces:** rejected because generated protocol types alone do not establish a supported transport or compatibility contract.
- **Parse human-readable tables:** rejected because localization, columns, and formatting are not stable machine interfaces.
- **Use Tauri shell plugin/frontend process spawning:** rejected because host commands belong behind backend validation and capability permissions.
- **Treat import as universally available:** rejected because Buildx documents it as importing records into Docker Desktop; plain-Engine support is not promised.

## Verification notes

- Fixture tests must cover Buildx 0.20–0.39 shapes, JSONL/array/object inputs, lower-snake/Pascal/camel variants, missing fields, and malformed lines.
- Runtime probes must produce distinct states for missing Docker CLI, missing Buildx plugin, `<0.20`, 0.20-only, 0.21/0.22, and `>=0.23`.
- Injection and scoping fixtures must include spaces, quotes, newlines, leading `-`, a conflicting current builder, and a conflicting `BUILDX_BUILDER`; argv assertions must prove the selected builder is passed explicitly on inspect, history list/inspect/logs/rm/export, `du`, and `prune`, while `buildx ls` remains unscoped.
- Destructive-action tests must prove `history rm` confirmation names the selected builder and exact refs, and cache prune uses the same explicit builder for preview, confirmation, and execution; no destructive command may run with a missing/changed builder.
- Closing live logs must kill and reap the child and remove its stream registration.
- The local discovery snapshot on 2026-12-04 found Buildx 0.38.1, which satisfies the `>=0.23` gate; this is evidence, not the product minimum.

## References

- [Buildx history command reference](https://docs.docker.com/reference/cli/docker/buildx/history/)
- [Buildx v0.20.0 release](https://github.com/docker/buildx/releases/tag/v0.20.0)
- [Buildx v0.21.0 release](https://github.com/docker/buildx/releases/tag/v0.21.0)
- [Buildx v0.22.0 release](https://github.com/docker/buildx/releases/tag/v0.22.0)
- [Buildx v0.23.0 release](https://github.com/docker/buildx/releases/tag/v0.23.0)
- [Orca Buildx adapter study source, pinned](https://github.com/edvin/orca/blob/d0d7013f28e12a79b81b75db448f2559ac14768b/crates/orca-daemon/src/build_manager.rs#L222-L447)
- [BuildKit `ListenBuildHistory` protocol, future reference only](https://github.com/moby/buildkit/blob/v0.35.0/api/services/control/control.proto)
