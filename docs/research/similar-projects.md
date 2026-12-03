# Similar-project survey and controlled source map

**Snapshot date:** 2026-12-04

This is an implementation research inventory, not a dependency list and not a substitute for Docker, Tauri, Bollard, or Buildx documentation. Star counts and activity are approximate observations on the snapshot date; they will change and are used only as a rough maturity signal. Before literal reuse, re-open the pinned source and license, record the copied portion in `THIRD_PARTY_NOTICES.md`, and preserve required notices.

## Surveyed repository matrix

| Project | Stack / license / approximate stars | Activity evidence at 2026-12-04 | Relevant coverage | Dokinux use |
|---|---|---|---|---|
| [container-desktop](https://github.com/iongion/container-desktop) | Tauri 2, Rust, React; MIT; approximately 1.6k stars | **Last push:** 2026-12-01; release 7.2.1 was noted on 2026-11-27 | Containers, images, volumes, Compose, terminal, stats, image builds | Study app shell and multi-engine UX. It is not the source of truth for Engine/BuildKit APIs and does not cover the complete planned history/files behavior. |
| [Docker Native Manager](https://github.com/pedrofariasx/dockernativemanager) | Tauri 2, React, Bollard; MIT; approximately 60 stars | **Last push:** 2026-12-01 | Containers, images, volumes, networks/stacks, logs, terminal, stats, events, volume browser | Study helper-container volume commands. Reimplement against Dokinux safety constraints rather than copying an end-to-end feature. |
| [Colima UI](https://github.com/vnknowledge2014/colima-ui) | Tauri 2, Svelte, Bollard; MIT; approximately 39 stars; release 0.3.3 | **Last push:** 2026-11-28 | Containers, images, volumes, Compose, logs, terminal, files, stats, events | Study lifecycle behavior. Dokinux must not require or manage Colima. |
| [Orca](https://github.com/edvin/orca) | Tauri, SolidJS, Rust daemon, Bollard; MIT; approximately 33 stars | **Last push:** 2026-12-03 | Broadest feature match: containers, images, volumes, builds, logs, terminal, files, grouping, events, run-command export | Primary behavioral reference for stats and Buildx history. Do not import Orca’s separate daemon architecture or private cache/index design. |
| [Nookat](https://github.com/nookat-io/nookat) | Tauri 2, React, Bollard; Apache-2.0; approximately 20 stars | **Last push:** 2026-12-01 | Containers, images, volumes, Compose grouping, pull progress, volume size | Study minimal label-based grouping and progress DTOs. |
| [OpenTainer](https://github.com/zahidcakici/opentainer) | Tauri 2, React, Bollard; MIT; approximately 11 stars | **Last push:** 2026-11-06 | Containers, images, volumes, logs, terminal, stats | Small supplementary reference; never use it as an API authority. |
| [DockPilot](https://github.com/WuYiLingOps/dockpilot) | Tauri 2, React, Bollard; MIT; approximately 6 stars | **Last push:** 2026-10-26 | Logs, terminal, files, events, SSH/TLS | Strong focused reference for cancellation, terminal batching, and reconnect shape. Its event loop uses fixed delays, so Dokinux must independently implement the planned exponential backoff and generation rules. |
| [DockerLite](https://github.com/quevon24/dockerlite) | Tauri 2, React, Bollard; MIT; small project; release 0.2.0 | **Last push:** 2026-11-30 | Linux-first containers, images, volumes, logs, terminal, stats, grouping | Study Tauri exec registry and resize. Do not copy its memory calculation unless it matches Docker CLI cache semantics and fixtures. |
| [Podman Desktop](https://github.com/podman-desktop/podman-desktop) | Electron, TypeScript; Apache-2.0; approximately 8.2k stars | **Last push:** 2026-12-03 | Production terminal, events, grouping, multi-engine UX | Study behavior and xterm lifecycle; do not transplant Electron architecture into Tauri. |
| [oxker](https://github.com/mrjackwills/oxker) | Rust/Bollard TUI; MIT; approximately 2.1k stars | **Last push:** 2026-08-22 | Stats, logs, exec | Study Rust-only state handling and tests. |
| [lazydocker](https://github.com/jesseduffield/lazydocker) | Go TUI; MIT; approximately 53.5k stars | **Last push:** 2026-11-15 | Compose grouping, keyboard actions, resilient logs | Study interaction behavior; do not copy its UI. |
| [Arcane](https://github.com/getarcaneapp/arcane) | Web/Go; BSD-3-Clause; approximately 10.8k stars | **Last push:** 2026-12-03 | Volume helpers, backups, cleanup | Primary behavioral source for helper concurrency, labels, read-only mounts, and cleanup. Reimplement with Bollard and the v0.1 helper threat model. |
| [runlike](https://github.com/lavie/runlike) | Go; BSD-2-Clause (verified from `LICENSE.txt`); approximately 3.0k stars | **Last push:** 2026-11-07 | Reconstructs most `docker run` flags from inspect data | Use its behavior/default matrix to design a serializer and independent round-trip fixtures. Preserve the BSD notice if any literal code is ported. |

The snapshot values above are rounded intentionally. GitHub metadata was checked on 2026-12-04; star counts must not be treated as assertions about future repository state.

## Copy policy

### Copy-safe candidates, subject to attribution review

“Copy-safe” here means the repository’s surveyed top-level license is permissive (MIT, Apache-2.0, BSD-2-Clause, or BSD-3-Clause). It does **not** mean code can be pasted without review.

Before copying literal code:

1. pin the exact commit and source path;
2. inspect file-level headers and vendored/generated provenance;
3. keep required copyright/license text;
4. record the copied or adapted portion and modifications in `THIRD_PARTY_NOTICES.md`;
5. prefer a clean reimplementation from behavior plus independently authored tests; and
6. run the dependency/source license audit before release.

Permissive surveyed references are container-desktop, Docker Native Manager, Colima UI, Orca, Nookat, OpenTainer, DockPilot, DockerLite, Podman Desktop, oxker, lazydocker, Arcane, and runlike. Docker CLI, Buildx, BuildKit, and Bollard are Apache-2.0 references/dependencies.

### Study-only sources

Code under GPL, AGPL, an unknown license, or no license is study-only for Dokinux’s permissive codebase. Allowed use is observing user-visible behavior, workflows, and interoperability facts, then writing an independent implementation. Do not copy source, tests, CSS, assets, or distinctive text.

| Project/category | Snapshot activity | Policy |
|---|---|---|
| [Pods](https://github.com/marhkb/pods) | **Last push:** 2026-10-22 | GPL-3.0; behavior/ideas only. |
| [Whaler](https://github.com/sdv43/whaler) | **Last push:** 2026-11-03 | GPL-3.0; behavior/ideas only. |
| [ShipyardX](https://github.com/MisakaTAT/ShipyardX) | **Last push:** 2026-09-01 | GPL-3.0; behavior/ideas only. |
| [Komodo](https://github.com/moghtech/komodo) | **Last push:** 2026-10-23 | GPL-3.0; behavior/ideas only. |
| Any AGPL project | Category, not one surveyed repository | Behavior/ideas only unless project licensing is deliberately changed and reviewed. |
| DockStation, Dockerman.app, Dockev, Yacht | Exclusion category; exact repository activity not used | Excluded as literal sources because the surveyed project is archived or its licensing/provenance is unclear. |
| Docker Desktop screenshots/docs | Documentation/asset category | Information-flow and behavior reference only; do not copy branding, whale logo, assets, or pixel layout. |

If a license cannot be verified at the exact revision, treat the source as study-only.

## Exact implementation source map

The following links are pinned to the revisions surveyed on 2026-12-04 (or to an immutable release tag). Line ranges are navigation aids; review the whole function and license before reuse.

| Concern | Exact source path/link | Intended use and guardrail |
|---|---|---|
| Docker-compatible stats | Orca [`crates/orca-backend-common/src/containers.rs` lines 223–287](https://github.com/edvin/orca/blob/d0d7013f28e12a79b81b75db448f2559ac14768b/crates/orca-backend-common/src/containers.rs#L223-L287); Docker CLI [`cli/command/container/stats_helpers.go`](https://github.com/docker/cli/blob/2261f64f723ca0e38caded393d0791218c474b49/cli/command/container/stats_helpers.go) | Port the canonical CPU and cgroup-v1/v2 working-set behavior with independent fixtures. Missing/reset counters become unknown in Dokinux rather than a misleading value. |
| Logs and cancellation | DockPilot [`src-tauri/src/docker/logs.rs` lines 12–64](https://github.com/WuYiLingOps/dockpilot/blob/ac9e2bfcd950531169d06835d02276d86918125f/src-tauri/src/docker/logs.rs#L12-L64) | Study typed channel plus cancellation selection. Add explicit terminal errors, panic-safe registry cleanup, bounded batching, and connection generation. |
| Exec TTY | DockerLite [`src-tauri/src/commands/exec.rs` lines 14–116](https://github.com/quevon24/dockerlite/blob/45d5d00595711ce2679d29e700ab5c925e3e759e/src-tauri/src/commands/exec.rs#L14-L116); Bollard [`examples/exec_term.rs`](https://github.com/fussybeaver/bollard/blob/v0.22.0/examples/exec_term.rs) | Study raw output, input-writer registry, resize, and cleanup. Preserve relevant notices if any literal fragment is used. |
| Terminal batching | DockPilot [`src-tauri/src/docker/exec.rs` lines 158–300](https://github.com/WuYiLingOps/dockpilot/blob/ac9e2bfcd950531169d06835d02276d86918125f/src-tauri/src/docker/exec.rs#L158-L300) | Study incremental UTF-8 and 16 ms batching; prefer raw bytes for xterm and do not decode terminal data in the backend. |
| Container archive | DockPilot [`src-tauri/src/docker/files.rs` lines 159–280](https://github.com/WuYiLingOps/dockpilot/blob/ac9e2bfcd950531169d06835d02276d86918125f/src-tauri/src/docker/files.rs#L159-L280); Bollard [`tests/container_test.rs`, `archive_container_test`](https://github.com/fussybeaver/bollard/blob/v0.22.0/tests/container_test.rs) | Use only with bounded transfer and safe extraction; add traversal, absolute-path, symlink-escape, and size-limit tests. |
| Volume helper | Arcane [`backend/internal/volume/helpers.go` lines 189–234](https://github.com/getarcaneapp/arcane/blob/996065702aa95efb596b10d2268a40e90fbc80f4/backend/internal/volume/helpers.go#L189-L234); [`backend/internal/backup/capture.go` lines 185–253](https://github.com/getarcaneapp/arcane/blob/996065702aa95efb596b10d2268a40e90fbc80f4/backend/internal/backup/capture.go#L185-L253) | Study helper-container creation, labels, network isolation, and cleanup after start failure and after successful capture. Reimplement through Bollard and reconcile the long-lived-helper pattern with the Phase 6 short-lived-helper decision. |
| Compose grouping | Nookat [`src/components/containers/container-utils.ts` lines 9–42](https://github.com/nookat-io/nookat/blob/5d06bf05beef4c2d9fda10f249c1cbb189fda6c8/src/components/containers/container-utils.ts#L9-L42) | Group on `com.docker.compose.project`; Dokinux additionally reads standard service and container-number labels. Never parse project identity from container names. |
| `docker run` reconstruction | runlike [`runlike.go` lines 222–319](https://github.com/lavie/runlike/blob/85d83be8235c82621115d3e50f27b9e28cd46ee4/runlike.go#L222-L319); [`defaults.go`](https://github.com/lavie/runlike/blob/85d83be8235c82621115d3e50f27b9e28cd46ee4/defaults.go); [`docs/options.md`](https://github.com/lavie/runlike/blob/85d83be8235c82621115d3e50f27b9e28cd46ee4/docs/options.md) | Use behavior/default coverage to build independent serialization and round-trip tests. Record BSD-2-Clause notice if literal logic is ported. |
| Build history | Orca [`crates/orca-daemon/src/build_manager.rs` lines 222–447](https://github.com/edvin/orca/blob/d0d7013f28e12a79b81b75db448f2559ac14768b/crates/orca-daemon/src/build_manager.rs#L222-L447); [`gui/src/pages/BuildsPage.tsx`](https://github.com/edvin/orca/blob/d0d7013f28e12a79b81b75db448f2559ac14768b/gui/src/pages/BuildsPage.tsx); [official Buildx history docs](https://docs.docker.com/reference/cli/docker/buildx/history/) | Study JSONL/array tolerance, field aliases, status normalization, and argv validation. Do not adopt Orca’s index/cache or unknown-status-as-success behavior. |
| Docker event reconnect | DockPilot [`src-tauri/src/docker/events.rs` lines 54–108](https://github.com/WuYiLingOps/dockpilot/blob/ac9e2bfcd950531169d06835d02276d86918125f/src-tauri/src/docker/events.rs#L54-L108); Bollard [`tests/system_test.rs`, `events_test`](https://github.com/fussybeaver/bollard/blob/v0.22.0/tests/system_test.rs) | Study worker replacement and reconnect trigger. DockPilot uses fixed delays; Dokinux requires one worker per active engine, exponential backoff with jitter, and cancellation on context generation change. |

## Source-of-truth hierarchy

When sources disagree, use this order:

1. versioned official Docker Engine/Buildx, Tauri, and Bollard documentation or source;
2. integration behavior against the supported version matrix;
3. mature upstream clients such as Docker CLI for semantics;
4. permissively licensed similar projects for patterns;
5. small projects only as additional examples.

A similar project must never override a verified upstream API contract. Observed behavior that is not documented must be captured in sanitized fixtures and described as an observation, not a guarantee.

## Survey verification record

- GitHub repository metadata (license classification, rounded star scale, archived flag, default branch, and recent push) was queried on 2026-12-04.
- All paths in the implementation source map were checked to exist at the named repository/revision.
- The runlike license was verified from its pinned [`LICENSE.txt`](https://github.com/lavie/runlike/blob/85d83be8235c82621115d3e50f27b9e28cd46ee4/LICENSE.txt) as BSD-2-Clause despite GitHub’s repository metadata returning no SPDX assertion.
- Source behavior was sampled at the pinned links; no code has been copied into Dokinux during Phase 0.
