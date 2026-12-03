# Third-Party Notices Planning Inventory

**Inventory date:** 2026-12-04
**Status:** Phase 0 planning record; not a generated dependency notice file

## Important scope statement

No third-party implementation code, tests, CSS, artwork, branding, or binary artifacts have been copied into Dokinux during Phase 0. The repository currently contains the implementation plan and original planning/architecture documents only.

This file distinguishes:

1. **planned dependencies/tools** that a later scaffold may declare or invoke;
2. **reference projects** read to understand behavior and design patterns; and
3. **study-only projects** whose source must not be copied into the intended permissive codebase.

Listing a project here does not claim that its code is included or distributed. Linking to source for research is not code incorporation. If literal code, tests, assets, generated files, or substantial adapted logic are later copied, this file **must be updated in the same change** with the exact project, revision, source path, copied portion, modifications, copyright notice, license text/notice requirements, and distribution implications.

The final release inventory must be generated from actual Cargo and pnpm lockfiles and reconciled with this planning record. There are no dependency manifests or lockfiles in Phase 0, so this is deliberately not an exhaustive transitive-dependency report.

## Planned dependencies and external tools

| Component | Planned relationship | Version/revision considered | Verified license/source | Distribution note |
|---|---|---:|---|---|
| [Tauri](https://github.com/tauri-apps/tauri) | Planned application framework dependency | `2.13.0` | Upstream crate metadata states “MIT or MIT/Apache 2.0 where applicable”; [crate metadata](https://docs.rs/crate/tauri/2.13.0) | Not yet declared. Audit individual Tauri crates/plugins from lockfiles because license applicability can vary. |
| [Bollard](https://github.com/fussybeaver/bollard) | Planned Rust dependency for Engine API | `0.22.0` / tag `v0.22.0` | Apache-2.0; [canonical license](https://github.com/fussybeaver/bollard/blob/v0.22.0/LICENSE) | Not yet declared. Include Apache notices required by the actual package contents when distributed. |
| [Docker Buildx](https://github.com/docker/buildx) | External user-installed CLI invoked for build history; behavioral/source reference | Runtime-gated from `0.20.0`; `>=0.23.0` recommended | Apache-2.0; [canonical license](https://github.com/docker/buildx/blob/v0.23.0/LICENSE) | Dokinux will not bundle the Buildx binary in v0.1. Invocation does not incorporate Buildx code. |
| [Docker CLI](https://github.com/docker/cli) | External user-installed CLI host for the Buildx plugin; stats behavior reference | Pinned research commit `2261f64f723ca0e38caded393d0791218c474b49` | Apache-2.0; [canonical license](https://github.com/docker/cli/blob/2261f64f723ca0e38caded393d0791218c474b49/LICENSE) | Dokinux will not bundle Docker CLI in v0.1. Any future literal port of helper logic requires a notice update. |
| [BuildKit](https://github.com/moby/buildkit) | Protocol/behavior reference only for future native history | tag `v0.35.0` | Apache-2.0; [canonical license](https://github.com/moby/buildkit/blob/v0.35.0/LICENSE) | No BuildKit binary or protocol source is bundled; direct history transport is out of v0.1 scope. |

Other planned Rust/npm packages listed in `docs/compatibility.md` become notice candidates only when they are added to manifests. Phase 1 must not infer their license from this file; the exact package/version metadata and lockfile graph must be audited.

## Permissively licensed reference projects

These repositories were surveyed. Their top-level licenses are compatible candidates for controlled reuse, but **no code from them is currently included**. “Reference” means behavior/design study unless a future entry explicitly records copied material.

| Reference project | Surveyed license | Dokinux research use | Current incorporation status |
|---|---|---|---|
| [container-desktop](https://github.com/iongion/container-desktop) | MIT | App shell and multi-engine UX | Reference only; no copied code/assets |
| [Docker Native Manager](https://github.com/pedrofariasx/dockernativemanager) | MIT | Volume helper behavior | Reference only; no copied code |
| [Colima UI](https://github.com/vnknowledge2014/colima-ui) | MIT | Lifecycle behavior | Reference only; no copied code |
| [Orca](https://github.com/edvin/orca) | MIT | Stats and Buildx history behavior | Reference only; no copied code |
| [Nookat](https://github.com/nookat-io/nookat) | Apache-2.0 | Compose grouping and progress DTO behavior | Reference only; no copied code |
| [OpenTainer](https://github.com/zahidcakici/opentainer) | MIT | Supplementary container UX | Reference only; no copied code |
| [DockPilot](https://github.com/WuYiLingOps/dockpilot) | MIT | Cancellation, terminal batching, event reconnect | Reference only; no copied code |
| [DockerLite](https://github.com/quevon24/dockerlite) | MIT | Exec registry and terminal resize | Reference only; no copied code |
| [Podman Desktop](https://github.com/podman-desktop/podman-desktop) | Apache-2.0 | Terminal/events/grouping/multi-engine behavior | Reference only; no copied code/assets |
| [oxker](https://github.com/mrjackwills/oxker) | MIT | Rust state and test patterns | Reference only; no copied code |
| [lazydocker](https://github.com/jesseduffield/lazydocker) | MIT | Compose interaction model and logs UX | Reference only; no copied code/UI |
| [Arcane](https://github.com/getarcaneapp/arcane) | BSD-3-Clause | Volume helper concurrency and cleanup behavior | Reference only; no copied code |
| [runlike](https://github.com/lavie/runlike) | BSD-2-Clause, verified from pinned [`LICENSE.txt`](https://github.com/lavie/runlike/blob/85d83be8235c82621115d3e50f27b9e28cd46ee4/LICENSE.txt) | Inspect-to-`docker run` option/default behavior | Reference only; no copied code |

### Rule for future literal reuse

A future change that copies or closely ports material from a permissive reference must add an incorporation record with at least:

| Required field | Example form (not a current claim) |
|---|---|
| Project and exact revision | Repository URL plus immutable commit/tag |
| Source path and line/function | Immutable source URL |
| Material used | Function/algorithm/test fixture description |
| Dokinux destination | Exact destination path |
| Modification statement | What changed and why |
| License/notice action | Preserved header, bundled license text, attribution location |
| Reviewer/date | License-review evidence |

MIT, Apache-2.0, BSD-2-Clause, and BSD-3-Clause all retain notice obligations. A “permissive” classification is not permission to remove authorship notices or ignore file-level provenance.

## Study-only and excluded sources

The following source is not eligible for copying into the planned permissive Dokinux codebase. It may be observed only for non-copyrightable behavior, interoperability, and general ideas; Dokinux implementations and tests must be independently written.

| Project/category | Surveyed reason | Policy |
|---|---|---|
| [Pods](https://github.com/marhkb/pods) | GPL-3.0 | Study behavior only; copy no code/tests/assets/text. |
| [Whaler](https://github.com/sdv43/whaler) | GPL-3.0 | Study behavior only; copy no code/tests/assets/text. |
| [ShipyardX](https://github.com/MisakaTAT/ShipyardX) | GPL-3.0 | Study behavior only; copy no code/tests/assets/text. |
| [Komodo](https://github.com/moghtech/komodo) | GPL-3.0 | Study behavior only; copy no code/tests/assets/text. |
| Any AGPL source | Copyleft/network-copyleft policy | Study behavior only unless the project’s licensing strategy is explicitly changed and reviewed. |
| DockStation, Dockerman.app, Dockev, Yacht | Surveyed as archived and/or unclear license/provenance | Do not use as a literal source. |
| Any source with no verifiable license at the exact revision | No reliable grant | Treat as all-rights-reserved/study-only. |

Docker Desktop documentation and screenshots may guide information flow, but Docker branding, whale logo, assets, screenshots, wording, and pixel layout are not Dokinux source material and must not be copied.

## Release-time notice workflow

Before any release candidate:

1. generate license inventories from the exact Cargo and pnpm lockfiles;
2. identify bundled native libraries and package-manager-provided WebKitGTK/system libraries separately;
3. fail the audit on unreviewed GPL/AGPL/unknown-license dependencies or copied source;
4. reconcile every dependency and incorporation record with distributed license/notice files;
5. verify `.deb`, `.rpm`, and `.AppImage` contents do not bundle Docker Engine, Docker CLI, Buildx, BuildKit, or Docker Desktop assets;
6. generate the SBOM and compare it with this notice inventory; and
7. update this document from planning status to an accurate distribution notice before shipping.

## Research detail

The exact pinned source paths, revisions, intended use, and guardrails are maintained in [`docs/research/similar-projects.md`](docs/research/similar-projects.md). That file is a research map; this file remains the licensing/notice inventory.
