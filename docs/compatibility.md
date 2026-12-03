# Compatibility and capability matrix

**Verification snapshot:** 2026-12-04
**Document scope:** v0.1 implementation contract. Versions are exact scaffold pins unless a range is explicitly described as a runtime gate. No manifests exist in Phase 0; this table is the source to check when Phase 1 creates them.

## Build-time version pins

| Layer | Exact planned pin | Verified compatibility decision | Primary evidence |
|---|---:|---|---|
| Rust toolchain | `1.100.0` | Local toolchain is newer than Tauri’s Rust 1.92 MSRV. Pin only after Linux CI confirmation. | [Rust releases](https://releases.rs/docs/1.100.0/); [Tauri 2.13.0 release](https://github.com/tauri-apps/tauri/releases/tag/tauri-v2.13.0) |
| `tauri` and npm CLI/API | `2.13.0` | Keep Rust and JavaScript Tauri packages on the same release line. Tauri 2.13.0 raises MSRV to Rust 1.92. | [Tauri 2.13.0 release](https://github.com/tauri-apps/tauri/releases/tag/tauri-v2.13.0), [crate](https://docs.rs/crate/tauri/2.13.0) |
| `tauri-build` | `2.8.0` | Exact pin for command-manifest generation. | [crates.io](https://crates.io/crates/tauri-build/2.8.0) |
| `bollard` | `0.22.0` | Generated models use `bollard-stubs = 1.57.0-rc.29.10.0` (Docker API schema 1.57). Every connection must negotiate with the daemon. | [crate manifest](https://docs.rs/crate/bollard/0.22.0/source/Cargo.toml), [`Docker` API](https://docs.rs/bollard/0.22.0/bollard/struct.Docker.html) |
| `tauri-specta` | `=2.0.0-rc.29` | Exact RC pin; generated bindings must be deterministic in CI. | [tag/example](https://github.com/specta-rs/tauri-specta/tree/v2.0.0-rc.29/examples/app) |
| `specta` | `=2.0.0-rc.28` | Exact RC pin paired with tauri-specta. | [crates.io](https://crates.io/crates/specta/2.0.0-rc.28) |
| `specta-typescript` | `=0.0.15` | Exact pin paired with Specta RC. | [crates.io](https://crates.io/crates/specta-typescript/0.0.15) |
| React | `19.3.1` | Lock with pnpm. | [npm](https://www.npmjs.com/package/react/v/19.3.1) |
| Vite | `8.4.1` | Lock with pnpm. | [npm](https://www.npmjs.com/package/vite/v/8.4.1) |
| `@vitejs/plugin-react` | `6.3.1` | Lock with pnpm. | [npm](https://www.npmjs.com/package/@vitejs/plugin-react/v/6.3.1) |
| TypeScript | `6.0.3` | Do not move to 7.x until the lint toolchain supports it. | [npm](https://www.npmjs.com/package/typescript/v/6.0.3) |
| Tailwind CSS / Vite plugin | `4.3.5` / `4.3.5` | Use Tailwind v4 syntax. | [Tailwind npm](https://www.npmjs.com/package/tailwindcss/v/4.3.5), [plugin npm](https://www.npmjs.com/package/@tailwindcss/vite/v/4.3.5) |
| TanStack Query / Table / Virtual / Router | `5.108.4` / `9.3.1` / `3.14.32` / `1.170.46` | Router uses hash history in Tauri. | [Query](https://www.npmjs.com/package/@tanstack/react-query/v/5.108.4), [Table](https://www.npmjs.com/package/@tanstack/react-table/v/9.3.1), [Virtual](https://www.npmjs.com/package/@tanstack/react-virtual/v/3.14.32), [Router](https://www.npmjs.com/package/@tanstack/react-router/v/1.170.46) |
| xterm core / fit / search / web-links | `6.0.0` / `0.11.0` / `0.16.0` / `0.12.0` | Use scoped `@xterm/*`; do not install deprecated unscoped `xterm`. | [xterm 6.0.0 release](https://github.com/xtermjs/xterm.js/releases/tag/6.0.0), [fit](https://www.npmjs.com/package/@xterm/addon-fit/v/0.11.0), [search](https://www.npmjs.com/package/@xterm/addon-search/v/0.16.0), [web-links](https://www.npmjs.com/package/@xterm/addon-web-links/v/0.12.0) |
| uPlot / React wrapper | `1.6.32` / `1.2.4` | Canvas2D charts; no WebGL requirement. | [uPlot](https://www.npmjs.com/package/uplot/v/1.6.32), [uplot-react](https://www.npmjs.com/package/uplot-react/v/1.2.4) |
| CodeMirror React / JSON | `4.25.14` / `6.0.2` | Read-only inspect viewer. | [React wrapper](https://www.npmjs.com/package/@uiw/react-codemirror/v/4.25.14), [JSON language](https://www.npmjs.com/package/@codemirror/lang-json/v/6.0.2) |
| `anser` / Zustand / date-fns / pretty-bytes | `2.3.5` / `5.1.0` / `4.4.0` / `7.2.0` | Never store unbounded stream data in Zustand. | [anser](https://www.npmjs.com/package/anser/v/2.3.5), [Zustand](https://www.npmjs.com/package/zustand/v/5.1.0), [date-fns](https://www.npmjs.com/package/date-fns/v/4.4.0), [pretty-bytes](https://www.npmjs.com/package/pretty-bytes/v/7.2.0) |

Before scaffolding after this snapshot, rerun `cargo search`, `cargo info`, and `pnpm view`, then read changelogs. Do not combine an unplanned dependency upgrade with feature work.

## Verified Tauri 2.13 API contract

Allowed implementation APIs:

- managed state: `app.manage(AppState)` and command arguments of `State<'_, AppState>`; Tauri already stores managed state in an `Arc`, so do not add an unnecessary outer `Arc`;
- background work: `tauri::async_runtime::spawn` or the Tokio runtime managed by Tauri;
- typed stream control: `Channel<StreamControl>`;
- raw stream data: `Channel<Response>` plus `Response::new(frame_bytes)`, received as `ArrayBuffer`;
- low-rate multicast: `Emitter::emit`/`emit_to`, with frontend `UnlistenFn` cleanup;
- command capability generation: `tauri_build::AppManifest::commands(...)`;
- production CSP must be non-null and must not permit remote runtime code.

`Channel<Vec<u8>>` is **not** a raw-byte channel: because `Vec<u8>` is serialized, it becomes a JSON number array. Tauri events are for small multicast payloads; they are not the bulk transport for logs, stats, terminal data, or build logs.

### v0.1 stream wire contract

A start command receives fresh control/data channels, registers exactly one stream on that pair, and returns `StreamStart { stream_id, protocol_version: 1 }`. The first typed control message is `ready` with the same ID. Because channels are never reused, `stream_id` is channel-scoped and omitted from raw frames.

- Control uses a tagged `Channel<StreamControl>` with contiguous `control_seq` and variants `ready`, `warning`, `error`, and exactly one final `end`.
- Data uses only `Channel<Response>`. Each frame is `[version:u8][kind:u8][data_seq:u64 big-endian][payload]`; v0.1 has a 10-byte header and contiguous `data_seq` from 1.
- Protocol-v1 kinds are fixed: `0x01` terminal bytes, `0x02` archive bytes, `0x10` UTF-8 JSON `LogBatch`, `0x11` UTF-8 JSON `StatsSample`, `0x12` UTF-8 JSON `PullLayerBatch`, and `0x13` UTF-8 JSON `BuildEventBatch`. Unknown values fail closed. Raw kinds carry opaque bytes; JSON kinds decode into owned DTOs, so the frame header plus kind-specific schema satisfies the typed-envelope contract.
- `end` contains `reason: completed|cancelled|error` and `last_data_seq`. Since the channels are independently ordered, the frontend does not finalize until it has processed a contiguous sequence through that value.
- Gaps, duplicates, regressions, unknown versions/kinds, malformed payloads, or a bounded wait timeout produce `stream_protocol_error`, cancellation, and an explicit truncation state.

Do not use `Channel<InvokeResponseBody>` as an alternative stream format in v0.1; the single wire contract is `Channel<Response>` plus the frame above. ADR 0004 defines send-failure, cleanup, backpressure, and golden-vector tests.

## Bollard 0.22 and Docker API negotiation

### Client/schema contract

- Bollard version: `0.22.0`.
- Generated schema lineage: Docker API `1.57`, established by its exact `bollard-stubs` dependency.
- Runtime rule: call consuming async `Docker::negotiate_version(self)` before normal requests. Clients cloned before negotiation retain the old version and must not be used.
- Verified Bollard 0.22.0 behavior: `connect_with_defaults()` resolves non-empty `DOCKER_HOST` → non-empty `DOCKER_CONTEXT` → Docker config `currentContext` → platform default. `connect_with_current_context()` ignores `DOCKER_HOST` and resolves context env → config → default. Empty environment values are treated as unset.
- The official Docker CLI environment-variable reference says `DOCKER_CONTEXT` overrides `DOCKER_HOST`. In contrast, the pinned Docker CLI implementation and Bollard 0.22.0 resolve non-empty `DOCKER_HOST` first. This direct docs-versus-implementation conflict is not a stable compatibility contract.
- Safety policy: with no explicit in-app endpoint and both variables non-empty, return `ambiguous_environment` without attempting a connection. With at most one set, resolve the candidate using the verified Bollard order, reject anything except a local Unix socket, then use an explicit Unix-socket constructor so later environment changes cannot redirect the connection.
- Explicit app context selection is accepted only when its endpoint is a local Unix socket; explicit socket selection uses the Unix-socket constructor. Environment variables must not override either explicit selection.
- `npipe://`, TCP/TLS, SSH, and unknown transports return `unsupported_endpoint` with zero connection attempts, even if Bollard can compile or resolve them on another platform. Dokinux v0.1 remains Linux-only.
- `connect_with_local_defaults()` is not context-aware.
- Default request timeout is approximately two minutes; startup probes must apply a 5–10 second application timeout.

### Allowed Engine methods

- Connection: guarded resolution plus transport validation; `connect_with_context` only for a verified local Unix endpoint; explicit Unix-socket constructor; narrowly justified `connect_with_current_context`; then `negotiate_version`. Named-pipe and remote constructors are outside v0.1.
- System: `ping_info`, `version`, `info`, `events`, `df`.
- Containers: current `bollard::query_parameters` option builders plus list/lifecycle/logs/stats/inspect/archive/exec methods.
- Images: list/inspect/history/pull/remove/prune, and create/start container for Run Image.
- Volumes: list/inspect/create/remove/prune; optional size/refcount is sourced from verbose `df` responses.

Generated Bollard models never cross IPC. Dokinux maps them to owned DTOs so schema changes do not silently change frontend contracts.

### Engine API feature gates

| Negotiated API/runtime evidence | Gate | UI behavior |
|---|---|---|
| API `<1.40` | Outside the v0.1 tested fixture baseline | Connect only if Bollard negotiation succeeds, but mark untested and conservatively disable unproven features. Official release verification targets 1.40–1.57. |
| API `>=1.40` | Baseline fixture range and Podman compatibility target | Basic Engine resources remain capability-tested; backend identity still matters. |
| API `>=1.47` | `GET /images/json?manifests=true` can return image manifest summaries; upstream marks this experimental | Enable manifest-derived platform badges only when the response supports them; retain inspect fallback and tolerate absence/shape drift. |
| API `>=1.48` | Image inspect manifest support exists when requested | May enrich image detail, still guarded because manifest fields are experimental. |
| API `>=1.51` | Image summary `Containers` is the number of containers using the image | Use as an additional in-use signal. Before 1.51, `Containers` is always `-1` and must not mean “unused.” |
| Any negotiated version | Events/stats/archive | Probe/handle endpoint errors; do not infer backend parity from version text alone. |
| Any negotiated version | Volume usage | Display size/refcount only when verbose `df` returns meaningful `usage_data`; missing or `-1` is `Unknown`, never `0 B`. |

No request may hard-code API 1.57 after negotiation.

## Buildx runtime capability gates

Builds are an optional capability on top of a working Engine connection. Probe `docker buildx version` and command help, then apply semver gates.

| Buildx version | Established upstream change | Dokinux gate |
|---:|---|---|
| Missing or `<0.20.0` | History command unavailable/not in the supported contract | Disable Builds with specific remediation. Containers/images/volumes remain available. |
| `0.20.x` | Initial `buildx history`: list, inspect, remove running/completed records, replay logs, open in Desktop | Enable basic list/log/remove. Do not parse human `inspect`; full detail remains disabled. |
| `>=0.21.0` | `history inspect --format` supports machine-readable JSON | Enable full build detail. This is the v0.1 minimum for the complete Builds experience. |
| `>=0.22.0` | `history import` introduced for importing records into Docker Desktop | Detect but do not enable import on plain Engine. It requires Desktop-oriented integration proof. |
| `>=0.23.0` | `history ls --filter` and `history export` introduced | Enable server-side filters and `.dockerbuild` export. This is the recommended version floor. |

Every builder-scoped command must receive the selected builder explicitly; never rely on the current builder or `BUILDX_BUILDER`. The allowed argv shapes are `buildx ls --format json` (the all-builders exception), `buildx inspect --builder NAME`, `history ls --builder NAME --no-trunc --format json`, `history inspect --builder NAME REF --format json`, `history logs --builder NAME REF --progress rawjson`, `history rm --builder NAME REF`, version-gated `history export --builder NAME --finalize -o PATH REF`, `du --builder NAME --format json`, and confirmed `prune --builder NAME`. Parsers must accept documented/observed JSONL, array, and object forms plus known casing differences. Never parse human table output.

Argv tests must inject conflicting current/`BUILDX_BUILDER` values and prove every scoped operation still names the UI-selected builder. `history rm` confirmation must name that builder and exact refs. Cache prune preview, confirmation, and execution must use one unchanged explicit builder.

Diagnostics may include the Docker executable version and only a sanitized executable path with user/home components, credentials, query material, and security-sensitive prefixes removed or replaced. They must not export the unredacted path, context certificates, environment values, or container data.

Sanitized fixture coverage target is Buildx 0.20–0.39. A version newer than that range is not rejected, but parser failures must degrade safely and include sanitized diagnostics.

## Runtime engine support boundary

| Runtime/endpoint | Support | Requirements and capability behavior |
|---|---|---|
| Local rootful Docker | Supported | User can access `/var/run/docker.sock` or `/run/docker.sock`; Dokinux never changes permissions. |
| Local rootless Docker | Supported | Rootless Engine is already installed; expected socket is `$XDG_RUNTIME_DIR/docker.sock`. Upstream rootless prerequisites include `newuidmap`/`newgidmap` and at least 65,536 subordinate IDs in `/etc/subuid` and `/etc/subgid`. |
| Docker Desktop for Linux | Supported | Existing `desktop-linux` context/local Desktop socket; Dokinux does not manage Docker Desktop. |
| Other local Unix-socket Docker context | Supported when resolvable | Endpoint must be a local Unix socket; API negotiation and normal capabilities apply. |
| Podman Unix system service | Experimental/best effort | Rootless `$XDG_RUNTIME_DIR/podman/podman.sock` or rootful `/run/podman/podman.sock`. Podman documents Docker API v1.40 compatibility and may not reject unsupported requested versions; gate features by behavior and disable unproven Buildx history. |
| `npipe://` context | Unsupported | Surface `unsupported_endpoint` and make zero connection attempts. Bollard platform support does not broaden the Linux-only product boundary. |
| TCP/TLS/SSH or other non-Unix context | Unsupported | Display a precise disabled reason, make zero connection attempts, and do not fallback to another engine. |
| Multiple simultaneous engines | Deferred | Exactly one active connection generation; switching cancels old streams/event worker/children and partitions caches. |

Before applying this table, connection selection follows the fail-closed environment policy above. `ambiguous_environment` is a selection state, not a daemon error, and performs no network/socket connection until the user explicitly chooses an eligible endpoint.

Socket access grants broad control over the engine host. Only trusted users should receive it; the application must show this warning and must not run privileged remediation.

## Linux development and package baselines

Tauri’s official Linux prerequisites do not promise a minimum distribution or glibc baseline. Dokinux therefore separates upstream build packages from its own release-test baseline.

### Official development prerequisites

**Debian/Ubuntu**

```sh
sudo apt update
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file \
  libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

**Fedora**

```sh
sudo dnf check-update
sudo dnf install webkit2gtk4.1-devel openssl-devel curl wget file \
  libappindicator-gtk3-devel librsvg2-devel libxdo-devel
sudo dnf group install "c-development"
```

**Arch Linux**

```sh
sudo pacman -Syu
sudo pacman -S --needed webkit2gtk-4.1 base-devel curl wget file openssl \
  appmenu-gtk-module libappindicator-gtk3 librsvg xdotool
```

### Dokinux release baseline

- Native Linux packages: `.deb`, `.rpm`, and `.AppImage`; Flatpak is out of v0.1 scope.
- Build `.deb` and AppImage on Ubuntu 22.04 (the project’s oldest packaging base) to avoid accidentally requiring a newer glibc. This is a Dokinux CI decision, not a guarantee made by Tauri.
- Required smoke environments: Ubuntu 22.04 and 24.04, Debian 12, current Fedora; include Wayland and an NVIDIA case when hardware is available.
- x86_64 is required; aarch64 is enabled only with a native runner. Do not claim cross-compiled WebKitGTK support.
- Windows can run frontend/Rust unit work. Linux Tauri dev/build must run under WSL2/WSLg or a Linux VM, with toolchains installed there; packaging acceptance remains native Linux VM/runner testing.

## Current local evidence

Commands were run read-only on 2026-12-04. This is development-environment evidence, not a minimum support declaration.

| Probe | Observed result | Compatibility implication |
|---|---|---|
| `rustc --version` | `rustc 1.100.0 (0ef1bc386 2026-11-09)` | Above Tauri 2.13’s Rust 1.92 MSRV. |
| `cargo --version` | `cargo 1.100.0 (3acc79c0c 2026-11-05)` | Matches the local Rust toolchain. |
| `docker version --format '{{json .}}'` | Client/Engine `29.9.2`; client and server API `1.56`; server minimum API `1.40`; Linux/amd64 Docker Desktop `4.96.3`; active context `desktop-linux`; WSL2 kernel | Proves the schema-1.57 Bollard client must negotiate down to API 1.56 in the current integration environment. It does not prove rootful/rootless native Linux coverage. |
| `docker buildx version` | `github.com/docker/buildx v0.38.1` | Satisfies inspect/filter/export gates and provides an observed modern-output fixture source. |

The local Buildx observation from the implementation plan is retained: `history ls --format json` was JSONL with lower-snake-case fields, while `history inspect --format json` was a PascalCase JSON object. Parsers must not assume one shape or casing.

## Required compatibility fixtures

- Docker Engine API 1.40 through 1.57, including negotiation down from schema 1.57.
- Image manifests absent/present, experimental shape tolerance, and image `Containers = -1` before API 1.51.
- cgroup v1/v2 stats, missing counters, counter resets, multiple networks/block devices.
- Volume usage missing, negative, and available.
- Buildx 0.20–0.39 JSONL/array/object/casing variants and malformed lines, plus exact selected-builder argv for every scoped operation.
- Environment resolution: both non-empty variables fail as `ambiguous_environment` without connection; host-only; context-only; config-only; default; empty values; explicit app selection despite both variables.
- Transport boundary: local Unix context accepted; `npipe://`, TCP/TLS, SSH, and unknown context endpoints surfaced as `unsupported_endpoint` with zero connection attempts.
- Stream protocol golden vectors: v1 10-byte big-endian header, all kinds, control/data sequence errors, malformed payloads, channel failures, and `end(last_data_seq)` arriving before data.
- Rootful, rootless, Docker Desktop Linux, unsupported remote contexts, and experimental Podman.

## Anti-pattern guards

The following are compatibility failures, not style preferences:

- Do not use deprecated `bollard::container::ListContainersOptions<T>`; use `bollard::query_parameters` builders.
- Do not assume `connect_with_local_defaults()` resolves Docker contexts.
- Do not describe Bollard environment resolution as Docker CLI-compatible: official CLI docs say context-over-host, while pinned CLI/Bollard source implements host-over-context. Fail closed with `ambiguous_environment` when both are non-empty without an explicit app selection.
- Do not let environment variables override an explicit in-app context/host selection.
- Do not omit `Docker::negotiate_version()` or hard-code API 1.57 in requests.
- Do not expose generated Bollard models directly over IPC.
- Do not enable Bollard’s BuildKit feature merely to obtain history.
- Do not implement direct/private Docker-socket `/grpc` h2c transport in v0.1.
- Do not parse Buildx human table output or assume `--format json` is always a JSON array/one casing.
- Do not run a builder-scoped Buildx operation without the selected builder explicitly in argv; never rely on the current builder or `BUILDX_BUILDER`.
- Do not use `sh -c`, Tauri shell plugin, or frontend process spawning for Buildx.
- Do not send bulk streams through global events, binary as `Channel<Vec<u8>>`, or an alternate v0.1 raw format; use the versioned `Channel<Response>` frame contract.
- Do not treat missing size/refcount/platform/counters as zero.
- Do not treat image `Containers = -1` as unused.
- Do not claim Podman parity from a successful ping/version response.
- Do not connect to `npipe://`, TCP/TLS, SSH, unknown, or other non-Unix context endpoints; surface `unsupported_endpoint` with zero connection attempts and never silently fallback.
- Do not copy GPL/AGPL/unknown-license source into the permissive codebase.
- Do not use a small similar project as the source of truth over official Docker/Tauri/Bollard documentation.
- Do not set global WebKit/NVIDIA workaround variables without targeted evidence.

## References

- [Tauri 2.13.0 release and Rust 1.92 MSRV](https://github.com/tauri-apps/tauri/releases/tag/tauri-v2.13.0)
- [Tauri channels/events](https://v2.tauri.app/develop/calling-frontend/#channels)
- [Tauri state management](https://v2.tauri.app/develop/state-management/)
- [Tauri Linux prerequisites](https://v2.tauri.app/start/prerequisites/)
- [Bollard 0.22.0 API](https://docs.rs/bollard/0.22.0/bollard/struct.Docker.html)
- [Bollard 0.22.0 connection source](https://github.com/fussybeaver/bollard/blob/v0.22.0/src/docker.rs)
- [Bollard 0.22.0 context source](https://github.com/fussybeaver/bollard/blob/v0.22.0/src/context.rs)
- [Bollard 0.22.0 manifest and stubs version](https://docs.rs/crate/bollard/0.22.0/source/Cargo.toml)
- [Docker Engine API version history](https://docs.docker.com/reference/api/engine/version-history/)
- [Docker contexts](https://docs.docker.com/engine/manage-resources/contexts/)
- [Official Docker CLI environment-variable reference](https://docs.docker.com/reference/cli/docker/#environment-variables)
- [Docker CLI pinned context-resolution source](https://github.com/docker/cli/blob/2261f64f723ca0e38caded393d0791218c474b49/cli/command/cli.go)
- [Docker rootless mode](https://docs.docker.com/engine/security/rootless/)
- [Docker daemon security](https://docs.docker.com/engine/security/protect-access/)
- [Buildx history reference](https://docs.docker.com/reference/cli/docker/buildx/history/)
- [Buildx releases: v0.20](https://github.com/docker/buildx/releases/tag/v0.20.0), [v0.21](https://github.com/docker/buildx/releases/tag/v0.21.0), [v0.22](https://github.com/docker/buildx/releases/tag/v0.22.0), [v0.23](https://github.com/docker/buildx/releases/tag/v0.23.0)
- [Podman system service](https://docs.podman.io/en/latest/markdown/podman-system-service.1.html)
