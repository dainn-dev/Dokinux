# Dokinux v0.1 — Kế hoạch triển khai chi tiết

> Trạng thái: Proposed · Ngày kiểm chứng tài liệu: 2026-12-04 · Workspace hiện tại: trống, chưa phải Git repository

## Primary goal

Dokinux v0.1 là một ứng dụng desktop Linux nhẹ, cho phép người dùng kết nối tới **Docker Engine đã có sẵn** và thực hiện các công việc hằng ngày với Containers, Images, Volumes và BuildKit builds bằng GUI, không cần Docker Desktop và không phải dùng CLI cho các luồng thông thường.

## Phạm vi sản phẩm đã chốt cho kế hoạch

### “Done” của v0.1

- Chạy native trên Linux dưới dạng `.deb`, `.rpm`, và `.AppImage`.
- Kết nối một Docker Engine tại một thời điểm; hỗ trợ chính thức local rootful, local rootless và Docker Desktop for Linux context. Podman Docker-compatible API là best-effort, có capability gate rõ ràng.
- Containers: danh sách, nhóm theo Compose project, tìm kiếm/lọc/sắp xếp/ẩn hiện cột, số liệu CPU/RAM/network/block I/O, start/stop/restart/pause/unpause/kill/remove, project actions, chi tiết Logs/Inspect/Mounts/Stats/Exec, mở port bằng browser và tạo lệnh `docker run` best-effort.
- Images: danh sách/filter in-use/unused/dangling, platform badge, pull với progress, inspect/history, run image, remove và prune.
- Volumes: danh sách, size/ref-count khi Engine cung cấp, create/inspect/remove/prune; clone/export/import bằng helper container an toàn là gate P1 của cùng milestone.
- Builds: chọn builder, Build history và Active builds, inspect metadata, live/raw logs, delete record, export bundle, cache usage/prune; degrade hợp lý khi Buildx thiếu hoặc quá cũ.
- Tất cả long-running stream có cancellation và cleanup; mọi thao tác phá huỷ đều yêu cầu xác nhận.
- UI lấy screenshots Docker Desktop làm tham chiếu về **luồng thông tin**, không sao chép logo, branding, assets hoặc pixel layout. Dokinux có visual identity riêng.

### Không phải Docker Desktop runtime

Dokinux **không** cài, khởi động hoặc đóng gói `dockerd`, container VM, LinuxKit hay Kubernetes. Khi Engine không tồn tại hoặc user không có quyền mở socket, app hiển thị nguyên nhân và hướng dẫn khắc phục; app không tự chạy `sudo`, `pkexec`, `usermod` hoặc chỉnh systemd.

### Deferred sau v0.1

- Kubernetes, Swarm, Networks page, Docker Hub sign-in, private-registry credential store, push image.
- Compose file editor/deployer, stack lifecycle bằng `docker compose`, multi-host dashboard, SSH/TLS remote contexts.
- File browser hoàn chỉnh cho container dừng; Docker API không có directory-list endpoint hiệu quả và tar cả directory có thể rất lớn.
- Tạo/xoá builder, cancel một build do process bên ngoài khởi tạo, direct BuildKit gRPC, replay build.
- Bundled engine/VM, tray/autostart/updater, extensions/plugin marketplace, telemetry.

## Các nguyên tắc thực thi xuyên suốt

1. **Docker API trước, CLI có giới hạn:** dùng Bollard cho Engine API; chỉ dùng `docker buildx` cho BuildKit history/builder vì Bollard chưa cung cấp high-level transport public cho `ListenBuildHistory`.
2. **Không shell interpolation:** mọi host process chạy bằng `tokio::process::Command` với argv riêng; tuyệt đối không `sh -c`, không cài Tauri shell plugin.
3. **DTO ổn định:** không trả thẳng generated Bollard models qua IPC. Chuyển thành DTO do Dokinux sở hữu để không bị API drift.
4. **Stream có vòng đời:** mỗi logs/stats/exec/pull/build stream có opaque ID, bounded queue, cancel command và cleanup khi route/window đóng.
5. **Capability-driven UI:** API/version/feature không hỗ trợ thì ẩn hoặc disable action kèm lý do; không giả định mọi daemon là Docker mới nhất.
6. **Không khai báo `0 B` khi không biết:** size/ref-count/platform thiếu phải hiển thị “Unknown”, không dùng giá trị sai.
7. **Không copy copyleft vào codebase permissive:** GPL/AGPL chỉ dùng để học behavior; code copy được chỉ từ MIT/Apache/BSD và phải giữ notice.

---

## Phase 0 — Documentation discovery, repo survey và architecture decisions

**How this serves the primary goal:** Phase này loại bỏ các giả định sai về Tauri, Bollard, Docker/BuildKit và chọn đúng nguồn tham khảo trước khi bất kỳ code sản phẩm nào được tạo.

### 0.1 Kết luận khảo sát repository tương tự

Số sao và activity là snapshot ngày 2026-12-04, chỉ dùng đánh giá độ trưởng thành chứ không phải tiêu chí kỹ thuật duy nhất.

| Project | Stack / license / activity | Điểm phù hợp | Cách Dokinux sử dụng |
|---|---|---|---|
| [container-desktop](https://github.com/iongion/container-desktop) | Tauri 2 + Rust + React, MIT, ~1.6k★, release 7.2.1 ngày 2026-11-27 | C/I/V, Compose, terminal, stats, image builds | Tham khảo app shell và multi-engine UX; không có BuildKit-history/files đầy đủ. |
| [Docker Native Manager](https://github.com/pedrofariasx/dockernativemanager) | Tauri 2 + React + Bollard, MIT, ~60★, active 2026-12 | C/I/V, networks/stacks, logs/terminal/stats/events, volume browser | Tham khảo helper-container volume commands. |
| [Colima UI](https://github.com/vnknowledge2014/colima-ui) | Tauri 2 + Svelte + Bollard, MIT, ~39★, release 0.3.3 | C/I/V/Compose, logs/terminal/files/stats/events | Tham khảo lifecycle trên Linux/Colima; không phụ thuộc vào Colima trong Dokinux. |
| [Orca](https://github.com/edvin/orca) | Tauri + SolidJS + Rust daemon/Bollard, MIT, ~33★, active 2026-12-03 | Match rộng nhất: C/I/V/Builds, logs/terminal/files/grouping/events, export run command | Nguồn chính cho stats và Buildx history, nhưng Dokinux không sao chép daemon architecture/cache riêng. |
| [Nookat](https://github.com/nookat-io/nookat) | Tauri 2 + React + Bollard, Apache-2.0, ~20★, active | C/I/V, Compose grouping, pull progress, volume size | Tham khảo grouping tối giản và progress DTO. |
| [OpenTainer](https://github.com/zahidcakici/opentainer) | Tauri 2 + React + Bollard, MIT, ~11★ | C/I/V, logs/terminal/stats | Tham khảo nhỏ, không là nguồn chuẩn API. |
| [DockPilot](https://github.com/WuYiLingOps/dockpilot) | Tauri 2 + React + Bollard, MIT, ~6★, active | Logs/terminal/files/events, SSH/TLS | Nguồn tốt cho cancellation, batching terminal và event reconnect. |
| [DockerLite](https://github.com/quevon24/dockerlite) | Tauri 2 + React + Bollard, MIT, release 0.2.0 | Linux-first, C/I/V, logs/terminal/stats/grouping | Nguồn sạch cho Tauri exec registry/resize; không copy memory calculation sai cache semantics. |
| [Podman Desktop](https://github.com/podman-desktop/podman-desktop) | Electron/TypeScript, Apache-2.0, ~8.2k★, active | Production-grade terminal, events, grouping, multi-engine UX | Học behavior/UX và xterm lifecycle; không mang Electron architecture vào Tauri. |
| [oxker](https://github.com/mrjackwills/oxker) | Rust/Bollard TUI, MIT, ~2.1k★, active | Stats, logs, exec | Tham khảo Rust-only tests và state handling. |
| [lazydocker](https://github.com/jesseduffield/lazydocker) | Go TUI, MIT, ~53.5k★, active | Compose grouping, keyboard actions, resilient logs | Học interaction model, không copy UI. |
| [Arcane](https://github.com/getarcaneapp/arcane) | Web/Go, BSD-3-Clause, ~10.8k★ | Volume helpers, backups, cleanup | Nguồn chính cho volume helper lifecycle. |
| [runlike](https://github.com/lavie/runlike) | Go, BSD-2-Clause, ~3k★, active | Reconstruct đủ phần lớn `docker run` flags từ inspect | Dùng behavior/default tables làm chuẩn cho serializer + round-trip tests. |

Các repo GPL-3.0 như [Pods](https://github.com/marhkb/pods), [Whaler](https://github.com/sdv43/whaler), [ShipyardX](https://github.com/MisakaTAT/ShipyardX), [Komodo](https://github.com/moghtech/komodo) chỉ được tham khảo về ý tưởng. Không copy code. DockStation, Dockerman.app, Dockev và Yacht không được dùng làm nguồn copy vì archived hoặc license không rõ.

### 0.2 Các source location đáng đọc/copy có kiểm soát

| Concern | Source cụ thể | Quy tắc dùng |
|---|---|---|
| Docker-compatible stats | [Orca `containers.rs` lines 223–287](https://github.com/edvin/orca/blob/main/crates/orca-backend-common/src/containers.rs#L223-L287) và [Docker CLI `stats_helpers.go`](https://github.com/docker/cli/blob/master/cli/command/container/stats_helpers.go) | Apache/MIT-compatible; port công thức và viết fixture riêng. |
| Logs + cancellation | [DockPilot `docker/logs.rs` lines 12–64](https://github.com/WuYiLingOps/dockpilot/blob/main/src-tauri/src/docker/logs.rs#L12-L64) | Học typed channel + CancellationToken; thay bằng domain events của Dokinux. |
| Exec TTY | [DockerLite `commands/exec.rs` lines 14–116](https://github.com/quevon24/dockerlite/blob/main/src-tauri/src/commands/exec.rs#L14-L116), [Bollard `examples/exec_term.rs`](https://github.com/fussybeaver/bollard/blob/v0.22.0/examples/exec_term.rs) | Copy pattern raw bytes/input writer/resize, giữ license notice nếu copy literal. |
| Terminal batching | [DockPilot `docker/exec.rs` lines 158–300](https://github.com/WuYiLingOps/dockpilot/blob/main/src-tauri/src/docker/exec.rs#L158-L300) | Học incremental UTF-8 + 16 ms batching; với xterm raw bytes ưu tiên không decode ở backend. |
| Container archive | [DockPilot `docker/files.rs` lines 159–280](https://github.com/WuYiLingOps/dockpilot/blob/main/src-tauri/src/docker/files.rs#L159-L280), Bollard `tests/container_test.rs::archive_container_test` | Chỉ dùng safe tar extraction; bắt buộc path traversal tests. |
| Volume helper | [Arcane `helpers.go` lines 189–234](https://github.com/getarcaneapp/arcane/blob/main/backend/internal/volume/helpers.go#L189-L234), [`capture.go` lines 185–253](https://github.com/getarcaneapp/arcane/blob/main/backend/internal/backup/capture.go#L185-L253) | Học label/concurrency/cleanup; reimplement bằng Bollard. |
| Compose grouping | [Nookat `container-utils.ts` lines 9–42](https://github.com/nookat-io/nookat/blob/main/src/components/containers/container-utils.ts#L9-L42) | Group theo labels chuẩn; không parse tên container. |
| `docker run` reconstruction | [runlike `runlike.go` lines 222–319](https://github.com/lavie/runlike/blob/main/runlike.go#L222-L319) và [`defaults.go`](https://github.com/lavie/runlike/blob/main/defaults.go) | BSD-2; dùng behavior + fixtures, ghi notice nếu port code literal. |
| Build history | [Orca `build_manager.rs` lines 222–447](https://github.com/edvin/orca/blob/main/crates/orca-daemon/src/build_manager.rs#L222-L447), [`BuildsPage.tsx`](https://github.com/edvin/orca/blob/main/gui/src/pages/BuildsPage.tsx), [Buildx history docs](https://docs.docker.com/reference/cli/docker/buildx/history/) | Học CLI adapter/UI; không dùng index/cache riêng của Orca. |
| Docker event reconnect | [DockPilot `events.rs` lines 54–108](https://github.com/WuYiLingOps/dockpilot/blob/main/src-tauri/src/docker/events.rs#L54-L108), Bollard `tests/system_test.rs::events_test` | Một event worker per engine, exponential backoff, restart khi đổi context. |

### 0.3 Phiên bản được pin khi scaffold

| Layer | Version verified | Decision |
|---|---:|---|
| Rust toolchain | 1.100.0 local; Tauri MSRV 1.92 | Pin qua `rust-toolchain.toml` sau khi CI xác nhận; 1.100 đủ. |
| `tauri` / npm CLI/API | 2.13.0 | Pin exact major/minor in manifests/lockfiles. |
| `tauri-build` | 2.8.0 | Pin exact. |
| `bollard` | 0.22.0, schema Docker API 1.57 | Pin exact; luôn `negotiate_version()` với daemon. |
| `tauri-specta` / `specta` / `specta-typescript` | `=2.0.0-rc.29` / `=2.0.0-rc.28` / `=0.0.15` | Pin exact vì RC; generated bindings phải clean trong CI. |
| React / Vite / plugin React | 19.3.1 / 8.4.1 / 6.3.1 | Pin qua pnpm lock. |
| TypeScript | 6.0.3 | Không dùng 7.0.2 cho tới khi `typescript-eslint` hỗ trợ. |
| Tailwind / Vite plugin | 4.3.5 / 4.3.5 | Dùng Tailwind v4 syntax. |
| TanStack Query / Table / Virtual / Router | 5.108.4 / 9.3.1 / 3.14.32 / 1.170.46 | Hash history cho Tauri routes. |
| xterm / fit / search / web-links | 6.0.0 / 0.11.0 / 0.16.0 / 0.12.0 | Dùng scoped `@xterm/*`, không dùng package `xterm` cũ. |
| uPlot / React wrapper | 1.6.32 / 1.2.4 | Canvas2D để tránh SVG churn/WebGL issues. |
| CodeMirror React / JSON | 4.25.14 / 6.0.2 | Inspect JSON read-only/search/fold. |
| ANSI / Zustand / date-fns / pretty-bytes | 2.3.5 / 5.1.0 / 4.4.0 / 7.2.0 | Không lưu unbounded stream trong Zustand. |

Nếu việc triển khai bắt đầu sau thời điểm tài liệu này, Phase 0 phải chạy lại `cargo search`, `cargo info`, `pnpm view` và đọc changelog trước khi thay pin. Không tự động nâng version trong cùng PR với feature.

### 0.4 Allowed APIs — chỉ dùng các API đã kiểm chứng

#### Bollard 0.22

- Kết nối: guarded resolution, `connect_with_context` chỉ sau khi verify local Unix endpoint, explicit Unix-socket constructor, narrowly justified `connect_with_current_context`, rồi `Docker::negotiate_version(self)`; named-pipe/remote constructors ngoài scope v0.1.
- Bollard 0.22 source thực tế resolve non-empty `DOCKER_HOST` → non-empty `DOCKER_CONTEXT` → `$DOCKER_CONFIG/config.json.currentContext` → platform default; `connect_with_current_context` bỏ qua `DOCKER_HOST`, còn `connect_with_local_defaults` không context-aware. Pinned Docker CLI implementation cũng host-before-context, nhưng official Docker CLI env reference nói `DOCKER_CONTEXT` overrides `DOCKER_HOST`. Vì docs-vs-implementation conflict này, không claim stable Docker CLI-compatible contract: khi chưa có explicit app selection mà cả hai env non-empty, fail closed với `ambiguous_environment` và không connect. Mọi resolved/explicit endpoint phải là local Unix socket; `npipe://`, TCP/TLS, SSH và unknown scheme → `unsupported_endpoint`, zero connection attempt.
- System: `ping_info`, `version`, `info`, `events`, `df`.
- Containers: generated options từ `bollard::query_parameters::*OptionsBuilder`; responses/bodies từ `bollard::models`; `list_containers`, lifecycle methods, `logs`, `stats`, `inspect_container`, `get_container_archive_info`, `download_from_container`, `upload_to_container`, `create_exec`, `start_exec`, `resize_exec`, `inspect_exec`.
- Images: `list_images`, `inspect_image`, `image_history`, `create_image`, `remove_image`, `prune_images`, `create_container` + `start_container` cho Run dialog.
- Volumes: `list_volumes`, `inspect_volume`, `create_volume`, `remove_volume`, `prune_volumes`; size/refcount lấy từ verbose `df` response.
- BuildKit native history không phải allowed API của MVP: generated `control_client::ControlClient::listen_build_history` tồn tại nhưng Docker-socket gRPC transport của Bollard là crate-private.

#### Tauri v2

- App state: `app.manage(AppState)` và command nhận `State<'_, AppState>`; không bọc toàn bộ `State` bằng một `Arc` thừa.
- High-throughput stream dùng hai channel gắn với một `stream_id`: typed `Channel<StreamControl>` cho `ready|warning|error|end` + `control_seq`, và raw `Channel<Response>` cho data frame `[version:u8][kind:u8][data_seq:u64 big-endian][payload]`.
- V0.1 chỉ dùng `Channel<Response>` + `Response::new(frame_bytes)` cho binary; không dùng `Channel<Vec<u8>>` (JSON number array) hoặc wire format `Channel<InvokeResponseBody>` thay thế. Terminal `end` mang `last_data_seq`; frontend chờ đủ data sequence trước cleanup.
- Low-rate multicast invalidation/status: `Emitter::emit` / `emit_to`; listener frontend phải gọi `UnlistenFn` khi cleanup.
- Background tasks: `tauri::async_runtime::spawn` hoặc Tokio runtime đã được Tauri quản lý.
- Custom commands được capability-gate bằng `tauri_build::AppManifest::commands(...)`; production CSP không được `null`.
- Plugins baseline: opener, dialog, clipboard-manager (write-text only), store, window-state, single-instance, log. Không cài shell plugin.

#### Buildx CLI

- Basic history (`ls`, `logs`, `inspect`, `rm`) từ Buildx 0.20; inspect JSON từ 0.21; import từ 0.22; `--filter` và export từ 0.23.
- MVP yêu cầu Buildx **>=0.21** để có full details, khuyến nghị **>=0.23** cho filters/export.
- `docker buildx ls --format json` là all-builders exception. Mọi builder-scoped operation phải truyền selected builder explicit: `buildx inspect --builder NAME`, `history ls --builder NAME --no-trunc --format json`, `history inspect --builder NAME REF --format json`, `history logs --builder NAME REF --progress rawjson`, `history rm --builder NAME REF`, `history export --builder NAME ...`, `du --builder NAME --format json`, và `prune --builder NAME`; không dựa vào current builder hoặc `BUILDX_BUILDER`.
- Local Buildx 0.38.1 đã cho thấy `history ls --format json` là **JSONL lower_snake_case**, còn `history inspect --format json` là object PascalCase. Parser phải chấp nhận JSONL lẫn JSON array/object theo fixture; không dựa vào một sample docs duy nhất.
- `history import` được Docker phát hành cho Docker Desktop và có behavior tự mở Desktop. Không expose như feature đảm bảo trên plain Engine trong v0.1.

### 0.5 Architecture decision records phải tạo trước code feature

Tạo các file sau trong implementation PR đầu tiên:

- `docs/adr/0001-existing-engine-not-bundled.md`
- `docs/adr/0002-bollard-engine-adapter.md`
- `docs/adr/0003-buildx-cli-history-adapter.md`
- `docs/adr/0004-tauri-channel-streaming.md`
- `docs/adr/0005-local-engine-support-boundary.md`
- `docs/research/similar-projects.md`
- `docs/compatibility.md`
- `THIRD_PARTY_NOTICES.md`

### 0.6 Kiến trúc mục tiêu

```mermaid
flowchart LR
  UI[React feature routes] --> B[Generated typed bindings]
  B --> C[Tauri command layer]
  C --> S[Application services]
  S --> D[DockerGateway / Bollard]
  S --> X[BuildxAdapter / tokio::process]
  D --> E[(Docker-compatible Engine API)]
  X --> BX[(docker buildx CLI / BuildKit)]
  S --> R[StreamRegistry + CancellationToken]
  R --> CH[Tauri IPC Channel]
  CH --> UI
  D --> EV[Single Docker events worker]
  EV --> C
```

Không để React gọi raw `invoke` rải rác. Tất cả route gọi generated command wrappers trong `src/bindings.ts`; domain services là nơi duy nhất biết Bollard/Buildx.

### 0.7 Cấu trúc thư mục mục tiêu

```text
Dokinux/
├── docs/
│   ├── adr/
│   ├── research/
│   ├── architecture.md
│   ├── compatibility.md
│   └── testing.md
├── plans/
├── src/
│   ├── app/                 # router, providers, shell, error boundary
│   ├── bindings.ts          # generated; không sửa tay
│   ├── components/          # shared UI primitives
│   ├── features/
│   │   ├── engine/
│   │   ├── containers/
│   │   ├── images/
│   │   ├── volumes/
│   │   ├── builds/
│   │   └── settings/
│   ├── lib/                 # query keys, formatters, stream helpers
│   └── styles/
├── src-tauri/
│   ├── capabilities/
│   ├── src/
│   │   ├── app_state.rs
│   │   ├── error.rs
│   │   ├── commands/
│   │   ├── docker/          # connect, gateway, events, stats, run_command
│   │   ├── buildx/          # runner, capability, parsers
│   │   ├── services/
│   │   ├── streams/
│   │   └── dto/
│   └── tests/fixtures/
├── tests/e2e/
└── .github/workflows/
```

### 0.8 Domain/IPC contracts phải ổn định trước UI

- `EngineSummary`: connection ID, display name, endpoint kind, backend kind, server/API version, OS/arch, capabilities, health.
- `ContainerRow`: ID/name/image/state/health/ports/labels/Compose metadata; không chứa raw inspect.
- `ContainerStatsSample`: timestamp, CPU %, working-set memory/limit, network rx/tx, block read/write, PIDs.
- `ImageRow`: image ID, repo tags/digests, created/size, platforms, `in_use`, `dangling`.
- `VolumeRow`: name/driver/created/labels, optional size/refcount, `in_use`; mountpoint chỉ có trong Inspect.
- `BuildRecord`: full ref, short ID, builder, name, normalized status/timestamps/duration/step counters.
- `AppError`: stable machine `code`, user-safe `message`, optional `details`, `remediation`, `retryable`; không trả stack trace hoặc secrets tới UI.
- Stream start nhận fresh control/data channels, register và trả `StreamStart { stream_id, protocol_version: 1 }`; `ready` control bind lại cùng ID. Channel pair chỉ thuộc một stream nên raw frame không lặp `stream_id`.
- Typed control envelope có contiguous `control_seq`, variants `ready|warning|error|end`; đúng một `end(reason,last_data_seq)`. Raw `Channel<Response>` data frame có header `[version:u8][kind:u8][data_seq:u64 big-endian]`; v1 kind registry: `0x01` terminal bytes, `0x02` archive bytes, `0x10` `LogBatch` JSON, `0x11` `StatsSample` JSON, `0x12` `PullLayerBatch` JSON, `0x13` `BuildEventBatch` JSON. Frontend chỉ finalize sau khi đã xử lý contiguous data tới `last_data_seq`; gap/duplicate/unknown/malformed → `stream_protocol_error` + cancel. Logs/build batch, stats coalesce, terminal/archive raw `ArrayBuffer`.

### 0.9 Verification checklist

- [ ] Mỗi version/API trong manifests có URL tài liệu/changelog trong `docs/compatibility.md`.
- [ ] ADR giải thích vì sao Builds dùng CLI thay vì native gRPC.
- [ ] License table phân biệt copy-safe và study-only.
- [ ] Không có implementation code trước khi ADRs được review.
- [ ] Sanitized fixtures được lên kế hoạch cho Docker API 1.40–1.57 và Buildx 0.20–0.39.

### 0.10 Anti-pattern guards

- Không dùng `bollard::container::ListContainersOptions<T>` cũ; dùng `bollard::query_parameters` builders.
- Không giả định `connect_with_local_defaults` đọc context; không claim Docker CLI-compatible order khi official docs và pinned source conflict; không connect khi environment ambiguous.
- Không accept `npipe://`, TCP/TLS, SSH hoặc unknown transport trong Linux-only v0.1; reject trước connection.
- Không chạy builder-scoped Buildx command thiếu explicit selected builder.
- Không tạo bulk-stream wire format khác typed control + v1 `Channel<Response>` frames.
- Không bật Bollard BuildKit feature chỉ để lấy history.
- Không chọn direct `/grpc` h2c transport cho MVP.
- Không copy source GPL/unknown license.
- Không dùng một repo nhỏ làm “source of truth” thay cho Docker/Tauri/Bollard docs.

---

## Phase 1 — Scaffold Tauri, typed IPC và application shell

**How this serves the primary goal:** Phase này tạo một desktop shell Linux có thể build/test được, với ranh giới frontend–backend an toàn để bốn nhóm resource được thêm lần lượt mà không phải sửa lại nền móng.

### 1.1 What to implement

1. Từ root đang trống, chạy scaffold ở **current directory**, không tạo thư mục lồng:
   ```sh
   pnpm create tauri-app . --template react-ts --manager pnpm \
     --identifier io.dokinux.app --tauri-version 2
   ```
   Không dùng `--force`; flag đó có thể xoá toàn bộ non-Git files.
2. Pin versions trong bảng Phase 0 và commit lockfiles; thêm `rust-toolchain.toml`.
3. Cấu hình Tauri:
   - window `main`, title Dokinux, minimum size hợp lý;
   - `devUrl`, `frontendDist: ../dist`, pnpm build/dev commands;
   - CSP production self-only + Tauri IPC; `devCsp` riêng cho Vite HMR;
   - plugins: single-instance đăng ký đầu tiên, opener, dialog, clipboard write, store, window-state, log;
   - không tray, shell, updater hoặc autostart ở v0.1.
4. Dùng `tauri_build::AppManifest::commands(...)` để generate allow/deny permissions cho custom commands; capability `main.json` chỉ grant command/plugin cần thiết cho `main` window.
5. Cấu hình `tauri-specta` exact pins, `collect_commands!`, export `src/bindings.ts`; CI fail nếu regenerate tạo diff.
6. Tạo app shell nguyên bản:
   - sidebar: Containers, Images, Volumes, Builds, Settings;
   - top bar: engine selector/status và refresh;
   - bottom status strip: engine state, aggregate resource/disk placeholders;
   - light/dark/system theme;
   - hash routes bằng TanStack Router;
   - page-level search và column controls, không cần global Docker Desktop search.
7. Setup Tailwind v4 + shadcn primitives: table, dropdown-menu, dialog, tabs, tooltip, switch, checkbox, sonner, command; thêm design tokens Dokinux và Lucide-style icons, không dùng Docker whale/logo.
8. Setup test/lint/typecheck: Vitest + Testing Library, ESLint compatible TS 6, Rustfmt, Clippy, cargo test.

### 1.2 Documentation references

- [Tauri create project](https://v2.tauri.app/start/create-project/) và [create-tauri-app source](https://github.com/tauri-apps/create-tauri-app).
- [Tauri calling Rust](https://v2.tauri.app/develop/calling-rust/), [channels](https://v2.tauri.app/develop/calling-frontend/#channels), [state](https://v2.tauri.app/develop/state-management/).
- [Capabilities](https://v2.tauri.app/security/capabilities/), [permissions](https://v2.tauri.app/security/permissions/), [CSP](https://v2.tauri.app/security/csp/).
- [tauri-specta rc.29 app example](https://github.com/specta-rs/tauri-specta/tree/v2.0.0-rc.29/examples/app).
- [shadcn Vite setup](https://ui.shadcn.com/docs/installation/vite), [TanStack Router hash history](https://tanstack.com/router/latest/docs/framework/react/guide/history-types).

### 1.3 Verification checklist

- [ ] `pnpm install --frozen-lockfile`, `pnpm typecheck`, frontend unit tests pass.
- [ ] `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test` pass.
- [ ] `pnpm tauri dev` mở shell trên Linux/WSLg; refresh route sâu không trắng trang.
- [ ] Generated `src/bindings.ts` clean sau lần export thứ hai.
- [ ] Production config có CSP khác `null`.
- [ ] Capability schema chỉ grant window `main` và permissions thực sự dùng.

### 1.4 Anti-pattern guards

- Không dùng Tauri v1 allowlist, `@tauri-apps/api/tauri`, `Window::emit_all`, `SystemTray`, built-in v1 dialog/shell APIs.
- Không cài shell plugin chỉ để backend chạy Buildx.
- Không dùng unscoped `xterm` package hoặc Tailwind v3 directives.
- Không lưu remote script/font/CDN trong CSP.
- Không sửa generated bindings bằng tay.

---

## Phase 2 — Engine discovery, connection lifecycle và capability matrix

**How this serves the primary goal:** Người dùng phải kết nối được đúng Docker Engine, hiểu rõ lỗi socket/quyền truy cập và biết feature nào khả dụng trước khi quản lý bất kỳ resource nào.

### 2.1 What to implement

1. Tạo `EngineService` và `DockerGateway` wrapper quanh Bollard; command layer không gọi Bollard trực tiếp.
2. Default startup:
   - đọc non-empty `DOCKER_HOST` và `DOCKER_CONTEXT` trước khi connect; nếu cả hai cùng set và chưa có explicit in-app endpoint thì trả `ambiguous_environment`, không gọi constructor/không target daemon cho tới khi user chọn rõ eligible Unix socket/context;
   - nếu tối đa một env set, resolve candidate theo actual Bollard 0.22 order host → context → config `currentContext` → platform default; pinned Docker CLI implementation match host-first nhưng official CLI env reference nói context overrides host, nên đây là docs-vs-implementation conflict chứ không phải stable compatibility contract;
   - trước constructor, validate candidate là local Unix socket; `npipe://`, TCP/TLS, SSH, unknown → `unsupported_endpoint` và zero connection attempt; validated candidate luôn mở bằng explicit Unix-socket constructor để env change không redirect;
   - explicit app context chỉ dùng nếu endpoint là local Unix socket; explicit socket dùng Unix-socket constructor; env không override explicit selection;
   - giảm timeout ping/startup từ default 120s xuống khoảng 5–10s;
   - gọi `negotiate_version()`, `ping_info()`, `version()`, `info()`;
   - lưu một `EngineSession` trong `AppState`, không để UI giữ client.
3. Discovery cards cho local endpoints:
   - `/var/run/docker.sock` và `/run/docker.sock`;
   - rootless `$XDG_RUNTIME_DIR/docker.sock`;
   - Docker Desktop Linux `$HOME/.docker/desktop/docker.sock` / context `desktop-linux`;
   - Podman rootless `$XDG_RUNTIME_DIR/podman/podman.sock` và rootful `/run/podman/podman.sock` dưới nhãn “experimental”.
4. Named context selector dùng Bollard context support nhưng v0.1 Linux chỉ enable local Unix-socket endpoint. `npipe://`, TCP/TLS, SSH và unknown scheme vẫn hiển thị trong selector/diagnostics dưới trạng thái `unsupported_endpoint`, không gọi connect; không broaden sang Windows.
5. Capability matrix dựa trên backend, negotiated API và Buildx probe:
   - image manifests (API >=1.47);
   - meaningful image container counts (>=1.51);
   - Engine events/stats/archive;
   - volume usage availability;
   - Buildx installed/version/history/inspect-json/filter/export/import capability.
6. Error classification:
   - socket not found;
   - permission denied (thường nằm trong `HyperLegacyError`/I/O source);
   - timeout;
   - API server response;
   - unsupported URI/context;
   - `ambiguous_environment` khi cả `DOCKER_HOST` và `DOCKER_CONTEXT` non-empty mà chưa explicit select;
   - engine disconnected.
   Mỗi lỗi có copyable remediation; không tự thực thi lệnh đặc quyền.
7. Một Docker events worker per active engine:
   - consume `Docker::events`;
   - map event type/action thành low-rate resource invalidation event;
   - exponential backoff + jitter, reconnect, stale/disconnected state;
   - cancel/restart khi đổi engine;
   - drop event cũ bằng connection generation ID.
8. Persist selected connection ID và UI preferences. Explicit persisted/user selection chỉ dùng validated Unix-socket context/endpoint. Chỉ dùng environment cho default discovery khi không ambiguous và transport hợp lệ; không để env silently đổi explicit selection.
9. Onboarding/empty/error UI và Settings → Engine diagnostics; redaction home paths và không log labels/env/registry credentials.

### 2.2 Documentation references

- [Bollard 0.22 `Docker`](https://docs.rs/bollard/0.22.0/bollard/struct.Docker.html), [`docker.rs`](https://github.com/fussybeaver/bollard/blob/v0.22.0/src/docker.rs), [`context.rs`](https://github.com/fussybeaver/bollard/blob/v0.22.0/src/context.rs), [context support PR #724](https://github.com/fussybeaver/bollard/pull/724), và [Docker CLI pinned resolution source](https://github.com/docker/cli/blob/2261f64f723ca0e38caded393d0791218c474b49/cli/command/cli.go).
- [Docker contexts](https://docs.docker.com/engine/manage-resources/contexts), [official Docker CLI env reference](https://docs.docker.com/reference/cli/docker/#environment-variables), [Docker rootless](https://docs.docker.com/engine/security/rootless/), [Podman system service](https://docs.podman.io/en/latest/markdown/podman-system-service.1.html).
- Bollard `tests/system_test.rs::events_test`; [DockPilot event loop](https://github.com/WuYiLingOps/dockpilot/blob/main/src-tauri/src/docker/events.rs#L54-L108).

### 2.3 Verification checklist

- [ ] Kết nối thành công rootful, rootless và Docker Desktop Linux context trên các môi trường test tương ứng.
- [ ] API client 1.57 negotiate xuống Engine API 1.56 và một fixture/server cũ hơn.
- [ ] Env matrix test: cả hai non-empty → `ambiguous_environment` và zero connection attempt; host-only; context-only; config-only; platform default; empty treated unset; explicit app Unix socket/context thắng dù cả hai env set.
- [ ] Transport matrix: local Unix context connects; `npipe://`, TCP/TLS, SSH và unknown context surface `unsupported_endpoint` với zero connection attempt; npipe không enable Windows support.
- [ ] ENOENT, EACCES, daemon stopped, timeout và unsupported URI tạo error code khác nhau.
- [ ] Đổi context hủy event stream cũ; event cũ không invalidate connection mới.
- [ ] Kill/restart daemon làm UI chuyển disconnected → reconnect mà không restart app.
- [ ] Podman được nhận diện experimental và Builds bị disable nếu không có Buildx/BuildKit history.

### 2.4 Anti-pattern guards

- Không đọc socket bằng root, không thêm user vào group, không chạy systemctl từ app.
- Không log Docker context TLS materials hoặc environment chứa secret.
- Không coi `SocketNotFoundError` và permission denied là cùng một lỗi.
- Không claim Bollard env resolution là Docker CLI-compatible khi official docs context-first nhưng pinned source host-first; không connect khi environment ambiguous và không để env override explicit app selection.
- Không pass `npipe://`/remote/unknown endpoint cho Bollard trong Linux-only v0.1; reject trước connection.
- Không hard-code API 1.57 vào request sau negotiation.
- Không tạo event stream riêng cho từng page.

---

## Phase 3 — Containers overview, Compose grouping và lifecycle actions

**How this serves the primary goal:** Đây là vertical slice đầu tiên cho phép người dùng thay thế CLI trong công việc thường xuyên nhất: nhìn trạng thái và điều khiển container/project từ một màn hình.

### 3.1 What to implement

1. Backend `list_containers` gọi `ListContainersOptionsBuilder::all(true)` và **không** bật `size=true` trên refresh thường xuyên.
2. Normalize container names, state, status, health, image/image ID, ports, networks, mounts và labels thành `ContainerRow`.
3. Compose hierarchy:
   - group bằng `com.docker.compose.project`;
   - service bằng `com.docker.compose.service`;
   - container index bằng `com.docker.compose.container-number`;
   - container không có project là standalone;
   - dùng TanStack Table v9 `getSubRows` + expansion, không tạo fake row mất type safety.
4. Search trên name/short ID/image/project/service; toggle “only running”; sort; row selection; column visibility persist per user.
5. Cột mặc định: Name, State/health, Image, Ports, CPU, Memory, Last started, Actions. Các cột optional: ID, Network I/O, Block I/O, PIDs.
6. `Last started` không có trong list response: fetch inspect chỉ cho visible rows khi cột bật, bounded concurrency và cache; không inspect toàn bộ table.
7. Lifecycle commands typed: start, stop (timeout), restart, pause, unpause, kill (signal allowlist), rename, remove (force/remove volumes options).
8. Group actions chạy trên snapshot container IDs, trả result từng container và hiển thị partial failure; không giả vờ transaction/Compose dependency semantics.
9. Overview stats:
   - page visible mới chạy;
   - one-shot stats per running container theo nhịp khoảng 2s, concurrency giới hạn;
   - CPU `% = cpu_delta / system_delta × online_cpus × 100`;
   - memory working set trừ `total_inactive_file` (cgroup v1) hoặc `inactive_file` (v2);
   - sum mọi network interface và block Read/Write;
   - counter reset/missing data → sample unknown, không NaN/negative;
   - aggregate charts giữ ring 60–120 samples, không lưu vô hạn.
10. Event invalidation + manual refresh; action chỉ cập nhật UI sau response/event, không optimistic destructive mutation.

### 3.2 Documentation references

- [Bollard list/stats API](https://docs.rs/bollard/0.22.0/bollard/struct.Docker.html) và [`examples/stats.rs`](https://github.com/fussybeaver/bollard/blob/v0.22.0/examples/stats.rs).
- [Docker CLI canonical stats helper](https://github.com/docker/cli/blob/master/cli/command/container/stats_helpers.go).
- [Orca stats implementation](https://github.com/edvin/orca/blob/main/crates/orca-backend-common/src/containers.rs#L223-L287).
- [Nookat Compose grouping](https://github.com/nookat-io/nookat/blob/main/src/components/containers/container-utils.ts#L9-L42).
- [TanStack Table v9 migration/feature docs](https://tanstack.com/table/latest/docs/framework/react/guide/migrating).

### 3.3 Verification checklist

- [ ] Fixtures cover standalone, Compose project, duplicate service replicas, paused, restarting, unhealthy và exited containers.
- [ ] Group expansion/search/sort/selection hoạt động với ít nhất 500 synthetic rows.
- [ ] Stats fixtures cover cgroup v1/v2, missing `online_cpus`, zero/system counter reset, nhiều network interfaces và block devices.
- [ ] CPU/memory values match Docker CLI trong integration test với tolerance định trước.
- [ ] Action enablement đúng theo state; remove running container yêu cầu force confirmation riêng.
- [ ] Partial group failure liệt kê container nào thành công/thất bại.
- [ ] Không còn stats polling sau khi route unmount hoặc app background.

### 3.4 Anti-pattern guards

- Không parse Compose project từ tên container.
- Không bật `size=true` cho list polling.
- Không mở một permanent stats stream cho hàng trăm container.
- Không dùng memory `usage` thô làm giá trị Docker-compatible.
- Không hiển thị `N/A` như số 0 và không để NaN vào chart.

---

## Phase 4 — Container details: Logs, Inspect, Mounts, Stats, Exec và utility actions

**How this serves the primary goal:** Người dùng có thể chẩn đoán và thao tác bên trong container mà không rời Dokinux, đồng thời stream lớn vẫn ổn định và được dọn dẹp đúng cách.

### 4.1 What to implement

1. Route `#/containers/$id` với header state/actions và tabs:
   - Logs;
   - Inspect;
   - Mounts;
   - Stats;
   - Exec.
   “Files” không xuất hiện trong v0.1 core; chỉ thêm sau integration spike chứng minh bounded archive/list strategy.
2. Logs subscription:
   - options `follow`, `stdout`, `stderr`, timestamps, since, tail;
   - map `LogOutput::{StdOut,StdErr,StdIn,Console}` đúng semantics; TTY `Console` không parse multiplex header;
   - assemble partial lines và giữ source/timestamp;
   - backend bounded queue + 16–50 ms/size batching;
   - frontend virtualized ring buffer với configurable cap (ví dụ 10k lines/20 MiB), pause/autoscroll/search/copy/export;
   - parse ANSI bằng `anser` thành safe spans, không `dangerouslySetInnerHTML`.
3. Inspect dùng read-only CodeMirror JSON, search/fold/copy; redact không tự động vì inspect là explicit user action, nhưng diagnostics export không bao gồm inspect.
4. Mounts tab render binds/volumes/tmpfs, mode/propagation/read-only và link tới volume detail.
5. Stats detail dùng một Bollard streaming endpoint, ring buffer hữu hạn, uPlot CPU/memory/network/block/PIDs, pause khi tab/window hidden.
6. Exec terminal:
   - `create_exec` với stdin/stdout/stderr, `tty=true`, initial rows/cols, working dir/user optional;
   - `start_exec` lấy `StartExecResults::Attached { output, input }`;
   - registry giữ input writer theo opaque session ID;
   - output gửi trên raw `Channel<Response>` bằng v1 frame `[version=1][kind=0x01 terminal][data_seq:u64 BE][payload]`; typed control channel gửi lifecycle/error và `end(last_data_seq)`, frontend nhận `ArrayBuffer` rồi chờ đủ data trước terminal cleanup;
   - `exec_write`, `exec_resize`, `exec_close`, `inspect_exec` exit code;
   - xterm `onData`, `onResize`, `ResizeObserver` + fit addon; dispose tất cả handlers/addons khi unmount;
   - shell mặc định `/bin/sh`, user có thể chọn `/bin/bash`; failure hiển thị rõ, không probe bằng host shell.
7. Open port:
   - chỉ từ published TCP port;
   - đổi bind host `0.0.0.0`/`::` thành `localhost`;
   - scheme chỉ `http`/`https`, user xác nhận với non-loopback host;
   - gọi opener qua validated URL.
8. Copy `docker run`:
   - inspect container + image để bỏ default values khi chắc chắn;
   - cover name, env, labels, ports, mounts, network, restart, hostname, user, workdir, entrypoint/cmd, caps, privileged, read-only, resource limits, health/log config;
   - POSIX-safe quoting chỉ để **copy**, không tự execute;
   - ghi chú các client-only flags không thể recover (`--pull`, `--quiet`, `--sig-proxy`, `--detach-keys`, `--help`);
   - round-trip tests dựa trên runlike option matrix.
9. Container archive foundation (không expose browser): stat/download/upload một known path bằng Engine archive API, safe tar extraction và max size; dùng làm groundwork cho post-v0.1 Files.

### 4.2 Documentation references

- Bollard [`examples/kafka.rs`](https://github.com/fussybeaver/bollard/blob/v0.22.0/examples/kafka.rs) cho logs; [`examples/exec_term.rs`](https://github.com/fussybeaver/bollard/blob/v0.22.0/examples/exec_term.rs) cho TTY.
- [DockPilot logs](https://github.com/WuYiLingOps/dockpilot/blob/main/src-tauri/src/docker/logs.rs#L12-L64), [DockerLite exec](https://github.com/quevon24/dockerlite/blob/main/src-tauri/src/commands/exec.rs#L14-L116).
- [Tauri channels/raw binary](https://v2.tauri.app/develop/calling-frontend/#channels).
- [xterm 6 release](https://github.com/xtermjs/xterm.js/releases/tag/6.0.0).
- [runlike README/source](https://github.com/lavie/runlike) và [option coverage](https://github.com/lavie/runlike/blob/master/docs/options.md).
- Bollard `tests/container_test.rs::archive_container_test` và [Docker Engine archive API](https://docs.docker.com/reference/api/engine/version/v1.51/).

### 4.3 Verification checklist

- [ ] Non-TTY stdout/stderr và TTY Console fixtures render đúng, kể cả UTF-8 split qua chunk và invalid UTF-8.
- [ ] 100k synthetic log lines không tăng memory vô hạn; ring cap và virtualization hoạt động.
- [ ] Unmount route gửi cancel, backend task kết thúc và registry trở về 0.
- [ ] Exec chạy interactive shell, echo input, resize qua `stty size`, báo exit code và cleanup khi container dừng.
- [ ] Binary output không xuất hiện dưới dạng JSON number array trong DevTools.
- [ ] Open port từ IPv4/IPv6 wildcard tạo đúng URL và từ chối scheme không an toàn.
- [ ] Generated run command round-trip qua ephemeral containers trong CI, với danh sách known non-recoverable differences.
- [ ] Tar extraction từ chối `../`, absolute path, symlink escape và oversized archive.

### 4.4 Anti-pattern guards

- Không dùng global Tauri events cho logs/stats/terminal bulk data.
- Không giữ unbounded logs/stats trong Zustand hoặc TanStack Query.
- Không decode TTY output như multiplexed Docker frames.
- Không đưa container/user input vào host shell.
- Không tự động mở link được in trong terminal/logs; WebLinks phải Ctrl-click + opener validation.
- Không quảng cáo run command là byte-for-byte/reproducible nếu inspect không chứa client-only intent.

---

## Phase 5 — Images: inventory, pull, inspect, run, remove và prune

**How this serves the primary goal:** Người dùng có thể chuẩn bị và quản lý image, rồi khởi tạo container mới từ GUI mà không cần `docker pull`, `docker image` hoặc `docker run` cơ bản.

### 5.1 What to implement

1. `list_images` trả một logical row per repo:tag và row riêng cho untagged image; group shared image ID ở UI để tránh hiểu nhầm delete tag là delete toàn image.
2. Fields: repo/tag, image ID, created, content size, digests, platforms, in-use/dangling, actions.
3. Platform strategy:
   - negotiated API >=1.47: request `ListImagesOptionsBuilder::manifests(true)` và đọc `ImageSummary.manifests[].image_data.platform`;
   - fallback: `inspect_image` chỉ visible rows, bounded concurrency + cache;
   - multi-platform hiển thị nhiều platform/chip, không ép một architecture.
4. `in_use` bằng cross-reference container image IDs; với API >=1.51 dùng `containers` count như additional signal, không tin giá trị legacy `-1`.
5. Filters In use / Unused / Dangling, search repo/tag/digest/ID, column visibility và refresh events.
6. Pull dialog:
   - image reference + optional platform;
   - `create_image` stream → per-layer status/current/total/error detail;
   - dùng structured `progressDetail`/`errorDetail`, không dựa vào deprecated text `progress`/top-level `error`;
   - batch/coalesce update theo layer;
   - public registries only v0.1; private auth action disabled với explanation;
   - cancel UI phải mô tả trung thực nếu dropping stream không đảm bảo daemon dừng pull.
7. Image detail: inspect JSON, history layers, tags/digests/platforms, related containers.
8. Run image dialog:
   - name, command/entrypoint, env, ports, bind/volume mounts, restart policy, network, working dir/user, optional auto-start;
   - build `ContainerCreateBody`, `HostConfig`, `PortMap`, `Mount`, `NetworkingConfig`;
   - validate duplicate ports/mount targets/name và show normalized preview;
   - create rồi start; nếu start fail vẫn link tới created container và cho cleanup.
9. Remove tag/image with reference impact dialog; force là advanced explicit toggle. Prune shows candidate count/estimated bytes trước confirm, rồi render API result.

### 5.2 Documentation references

- [Bollard 0.22 image methods](https://docs.rs/bollard/0.22.0/bollard/struct.Docker.html), `tests/image_test.rs::create_image_test`.
- [Docker Engine API version history](https://docs.docker.com/reference/api/engine/version-history/) cho manifests/progress/container counts.
- [Docker Desktop Images behavior](https://docs.docker.com/desktop/use-desktop/images/) chỉ làm UX reference.
- Nookat pull progress models trong repo [nookat-io/nookat](https://github.com/nookat-io/nookat).

### 5.3 Verification checklist

- [ ] Fixtures cover one tag, many tags, dangling, classic store, containerd store và multi-platform manifests.
- [ ] Platform path API >=1.47 và inspect fallback đều được test; concurrency bounded.
- [ ] Pull progress handles unknown total, multiple layers, structured error và disconnect.
- [ ] Run dialog tạo container với env/ports/volume/restart/network đúng qua inspect assertion.
- [ ] Start failure không làm mất reference tới created container.
- [ ] Delete tag vs delete last image reference có copy/confirmation khác nhau.
- [ ] Prune không chạy trước confirmation và UI báo reclaimed bytes từ response thật.

### 5.4 Anti-pattern guards

- Không tìm architecture trực tiếp trên `ImageSummary` vì field không tồn tại.
- Không chạy `inspect_image` N+1 cho toàn bộ 10k rows.
- Không coi image `containers=-1` là unused.
- Không log registry credentials; chưa làm credential persistence ở v0.1.
- Không gửi pull updates từng byte/chunk tới React.

---

## Phase 6 — Volumes: usage, lifecycle và helper-container operations

**How this serves the primary goal:** Người dùng quản lý dữ liệu bền vững một cách rõ ràng, không xoá nhầm volume đang dùng và có đường clone/backup mà không cần truy cập trực tiếp mountpoint bằng root.

### 6.1 What to implement

#### 6A — Core, bắt buộc cho v0.1

1. `list_volumes` + cross-reference container mounts để xác định `in_use` và danh sách container liên quan.
2. Load usage riêng, cache 30–60s:
   - gọi verbose `Docker::df(None)` rồi map volume `usage_data.size/ref_count`;
   - không dùng `DataUsageOptions.type(Vec)` cho tới khi integration test xác nhận repeated query encoding của Bollard 0.22;
   - size/refcount thiếu hoặc `-1` → `Unknown`.
3. Table: name, driver, created, size, in-use/refcount, labels/actions; search/sort; mountpoint chỉ ở Inspect vì có thể lộ host path.
4. Create: name, driver mặc định `local`, labels và driver options advanced; validate name/options.
5. Remove chỉ enable trực tiếp cho unused; in-use cần force path riêng, liệt kê containers và double confirmation. Prune preview unused candidates + result.
6. Detail/inspect JSON và related containers.

#### 6B — P1 trong milestone Volumes

1. `VolumeHelperService` tạo short-lived helper container với labels `io.dokinux.helper=true`, operation ID và timestamp.
2. Utility image pin theo version/digest được document; nếu chưa có thì hỏi trước khi pull. Không silently pull arbitrary `latest`.
3. Clone:
   - source mounted read-only tại fixed path;
   - destination mounted writable;
   - command/script hoàn toàn constant, không interpolate volume/user path;
   - destination phải mới/empty trừ khi user chọn overwrite rõ ràng.
4. Export/import:
   - export tar stream từ helper source read-only tới user-selected path;
   - import tar vào destination qua archive upload;
   - progress bằng bytes, checksum optional, cancel và partial-file handling.
5. RAII cleanup trong success/error/cancel; startup sweeper chỉ xoá stale containers có exact Dokinux labels và age threshold.
6. Browse volume được defer trừ khi spike chứng minh filename-safe protocol (NUL/base64) và bounded listing; không parse `ls -la` output như production API.

### 6.2 Documentation references

- [Bollard volume/system methods](https://docs.rs/bollard/0.22.0/bollard/struct.Docker.html); `Volume.usage_data` và `SystemDataUsageResponse` models.
- [Docker Native Manager volume commands](https://github.com/pedrofariasx/dockernativemanager/blob/main/src-tauri/src/commands/volumes.rs#L47-L126).
- [Arcane helper lifecycle](https://github.com/getarcaneapp/arcane/blob/main/backend/internal/volume/helpers.go#L189-L234) và [archive capture](https://github.com/getarcaneapp/arcane/blob/main/backend/internal/backup/capture.go#L185-L253).
- [Docker Desktop Volumes UX](https://docs.docker.com/desktop/use-desktop/volumes/) chỉ làm behavior reference.

### 6.3 Verification checklist

- [ ] Volume list không block trong khi `df` đang tính; unknown không hiển thị 0.
- [ ] Tests cover size missing, refcount `-1`, container mount đang dùng và volume driver không support usage.
- [ ] Remove in-use bị chặn đúng và confirmation liệt kê impact.
- [ ] Clone giữ permissions/symlinks trong documented limits và source không bị mutate.
- [ ] Cancel/failure/restart app không để helper container chạy lâu; sweeper không chạm container ngoài Dokinux.
- [ ] Export/import hỗ trợ filename spaces/newlines và từ chối archive traversal.
- [ ] Helper image pull luôn explicit, pinned và visible trong operation UI.

### 6.4 Anti-pattern guards

- Không đọc host `Mountpoint` trực tiếp và không chạy app bằng root.
- Không giả định `list_volumes`/`inspect_volume` luôn có usage data.
- Không dùng suspected-broken multi-value `df type` query trước integration proof.
- Không dùng mutable `latest` utility image hoặc xoá helper theo prefix tên chung.
- Không dùng `ls` text parsing cho arbitrary filenames.

---

## Phase 7 — Builds: Buildx capability, history, active logs và builder cache

**How this serves the primary goal:** Người dùng theo dõi và chẩn đoán BuildKit builds bằng một Builds view gần với workflow Docker Desktop, nhưng vẫn chạy được trên plain Linux Docker Engine.

### 7.1 What to implement

1. `BuildxAdapter` dùng `tokio::process::Command`:
   - resolve `docker` executable once; diagnostics chỉ show version + sanitized path đã remove/replace user/home/security-sensitive components;
   - argv riêng, không shell;
   - set selected Docker context/environment có kiểm soát; selected builder phải nằm explicit trong argv của mọi builder-scoped operation, không dựa current builder hoặc `BUILDX_BUILDER`;
   - concurrent stdout/stderr readers, timeout/cancel giết child;
   - max line/frame size hữu hạn nhưng đủ raw JSON; stderr được sanitize.
2. Probe `docker buildx version` và command help; derive capability gates:
   - `<0.20`: Builds unavailable;
   - `0.20`: basic list/log/rm, no guaranteed inspect JSON;
   - `>=0.21`: full detail;
   - `>=0.23`: filter/export;
   - local/current recommended version displayed.
3. Builder selector:
   - parse `docker buildx ls --format json` JSONL;
   - show name/current/driver/status/nodes/platforms/BuildKit version/last activity;
   - detail drawer từ `buildx inspect --builder NAME` và cache usage từ `buildx du --builder NAME --format json`;
   - no create/remove builder v0.1.
4. History/Active tabs:
   - invoke `history ls --builder NAME --no-trunc --format json`; `buildx ls --format json` là all-builders exception duy nhất;
   - parser accepts JSONL lower snake case, JSON array và known casing variants;
   - normalize status case; split running vs completed/error;
   - table fields Name, short ID, Builder, Status, Duration, Created, cached/completed/total steps;
   - poll snapshot 1–2s chỉ khi Builds route visible; 30s/engine event không đủ vì build history không có Docker events tương đương.
5. Build detail:
   - `history inspect --builder NAME REF --format json` → source/context/Dockerfile/VCS/platform/timestamps/status/step counts/build args/config/materials/attachments;
   - không render build args như secrets-safe mặc định: collapse và warning vì values có thể nhạy cảm;
   - source/error/info sections dựa trên fields thật, không claim Dockerfile source nếu không có.
6. Logs:
   - `history logs --builder NAME REF --progress rawjson` cho active/completed;
   - parse `vertexes`, `statuses`, `logs`, `warnings` events;
   - base64-decode log `data`, group theo vertex, plain/timeline modes, same bounded log infrastructure;
   - active child process bị kill khi close/cancel.
7. Actions:
   - delete record bằng `history rm --builder NAME REF`; confirmation phải nêu selected builder + exact refs và chỉ xoá history record;
   - export `.dockerbuild` bằng `history export --builder NAME --finalize -o PATH REF` khi supported;
   - `history import` disabled trên plain Engine với explanation vì Buildx command nhắm Docker Desktop; chỉ enable sau capability/integration proof;
   - cache prune dùng cùng explicit builder cho `du --builder NAME --format json` preview, confirmation và `prune --builder NAME`; abort nếu builder đổi; không tự động prune.
8. Native BuildKit history được ghi future ADR only. Không lấy generated proto rồi tự nối private Bollard gRPC transport trong v0.1.

### 7.2 Documentation references

- [Docker Buildx history command](https://docs.docker.com/reference/cli/docker/buildx/history/), [`ls`](https://docs.docker.com/reference/cli/docker/buildx/history/ls/), [`inspect`](https://docs.docker.com/reference/cli/docker/buildx/history/inspect/), [`logs`](https://docs.docker.com/reference/cli/docker/buildx/history/logs/), [`export`](https://docs.docker.com/reference/cli/docker/buildx/history/export/).
- [Buildx v0.20.0 release](https://github.com/docker/buildx/releases/tag/v0.20.0), [v0.21.0](https://github.com/docker/buildx/releases/tag/v0.21.0), [v0.22.0](https://github.com/docker/buildx/releases/tag/v0.22.0), [v0.23.0](https://github.com/docker/buildx/releases/tag/v0.23.0).
- [Docker Desktop Builds view](https://docs.docker.com/desktop/use-desktop/builds/) làm UX/field reference.
- [Orca Buildx adapter](https://github.com/edvin/orca/blob/main/crates/orca-daemon/src/build_manager.rs#L222-L447) và [`BuildsPage.tsx`](https://github.com/edvin/orca/blob/main/gui/src/pages/BuildsPage.tsx).
- [BuildKit `control.proto`](https://raw.githubusercontent.com/moby/buildkit/v0.35.0/api/services/control/control.proto) để document future `ListenBuildHistory`, không dùng trong MVP.

### 7.3 Verification checklist

- [ ] Sanitized fixtures cover Buildx 0.20–0.39 output variants, JSONL/array/object, running/completed/error và malformed line.
- [ ] Missing Docker CLI, missing Buildx, old Buildx và broken builder tạo distinct user state.
- [ ] Active build xuất hiện trong Active tab và raw JSON logs update mà không freeze UI.
- [ ] Closing detail kills child and clears stream registry.
- [ ] Inspect details render absent/null fields gracefully; build args collapsed.
- [ ] Argv tests inject conflicting current builder/`BUILDX_BUILDER` và prove selected builder explicit cho inspect, history ls/inspect/logs/rm/export, du, prune; `buildx ls` unscoped.
- [ ] Delete confirmation binds selected builder + exact refs; prune preview/confirmation/execution dùng cùng builder và abort nếu selection đổi.
- [ ] Delete removes record only sau confirmation; external build process không bị mô tả là cancelled.
- [ ] Export creates valid `.dockerbuild`; import remains disabled unless environment integration test proves support.
- [ ] Cache prune requires explicit builder, preview và confirmation.

### 7.4 Anti-pattern guards

- Không parse table text mặc định; luôn machine format.
- Không giả định `--format json` luôn là JSON array hoặc một casing.
- Không invoke qua `sh -c` và không để builder/ref bắt đầu `-` biến thành option; luôn đặt flag/value có cấu trúc và validate discovered IDs.
- Không chạy builder-scoped operation thiếu explicit selected builder hoặc dựa vào current builder/`BUILDX_BUILDER`; `buildx ls` là exception duy nhất.
- Không gọi history CLI liên tục khi route hidden.
- Không quảng cáo cancel external build nếu API không có.
- Không implement private BuildKit h2c transport trong MVP.

---

## Phase 8 — Cross-cutting reliability, security, performance và accessibility

**How this serves the primary goal:** Phase này biến tập feature thành một app đáng tin cậy để dùng hằng ngày, đặc biệt vì Docker socket có quyền rất cao và các stream có thể chạy lâu hoặc sinh dữ liệu lớn.

### 8.1 What to implement

1. `StreamRegistry` chung:
   - opaque UUID, owner route/window, resource type, connection generation, start time, bound control/data channels;
   - next `control_seq`/`data_seq`, last successfully sent data sequence và exactly-one-end guard;
   - bounded MPSC/ring buffers;
   - CancellationToken + join timeout + abort fallback;
   - cleanup on unmount, engine switch, window close, app exit;
   - diagnostics count active streams/sessions/helpers/children.
2. Backpressure policies:
   - logs/build: batch theo 16–50 ms hoặc 64 KiB;
   - stats: latest-value coalescing, 1 Hz detail/2s overview default;
   - pull: latest per layer;
   - terminal: raw chunks bounded, không drop trừ khi session phải terminate với explicit error.
3. Security:
   - first-run warning Docker socket tương đương root-level control;
   - minimal custom-command/plugin capabilities;
   - strict CSP, no remote code/CDNs;
   - all host commands argv-only, binary path verified;
   - validated opener URLs;
   - React text/tokens only for daemon-controlled strings;
   - log redaction cho diagnostics; không telemetry;
   - confirmation levels nhất quán cho stop/remove/prune/force.
4. Error UX: error code + short message + expandable safe details + remediation + retry/copy; toast chỉ cho transient success/failure, persistent disconnect dùng banner.
5. Cache/query policy:
   - query keys luôn gồm connection generation;
   - event invalidation được debounce;
   - no cross-engine stale data;
   - long stream data ở component-local store/ring, không Query/Zustand persistence.
6. Performance budgets:
   - initial shell interactive nhanh trên baseline machine;
   - virtualize tables/logs;
   - no unbounded retained samples;
   - bounded inspect/platform enrichment concurrency;
   - charts Canvas2D; không bắt buộc WebGL.
7. Accessibility:
   - keyboard reachable actions, visible focus, proper table/dialog/tab semantics;
   - icon actions có accessible name/tooltip;
   - status không dựa chỉ màu;
   - confirm dialog focus trap/return;
   - reduced motion và contrast light/dark.
8. Diagnostics export: app/Tauri/WebKit/OS/Engine/API/Buildx versions, capability matrix và recent redacted app logs; Docker executable chỉ có version + sanitized path đã remove/replace user/home/security-sensitive components; không include unredacted user-specific paths, container env/labels/inspect/log output, context cert paths hoặc environment values.

### 8.2 Documentation references

- [Tauri capabilities](https://v2.tauri.app/security/capabilities/), [permissions](https://v2.tauri.app/security/permissions/), [CSP](https://v2.tauri.app/security/csp/).
- [Tauri Channel semantics](https://v2.tauri.app/develop/calling-frontend/#channels).
- [Docker daemon attack surface](https://docs.docker.com/engine/security/protect-access/).
- [Tauri Linux graphics troubleshooting](https://v2.tauri.app/develop/debug/linux-graphics/).

### 8.3 Verification checklist

- [ ] Stress test repeatedly opens/closes logs/stats/exec/build streams; registry returns zero and memory stabilizes.
- [ ] Golden vectors cover v1 10-byte frame header, BE sequence, every kind, gap/duplicate/regression/unknown/malformed; test `end(last_data_seq)` đến trước data và frontend vẫn chờ đủ.
- [ ] Switch engine during every stream type; no old data leaks into new connection.
- [ ] Command-injection fixtures include names/refs/paths with spaces, quotes, newlines và leading `-`.
- [ ] CSP test chứng minh remote script fetch bị block; production config không có dev origins.
- [ ] Accessibility audit bằng axe + keyboard-only smoke; destructive dialogs announce impact.
- [ ] Diagnostics snapshot contains no known secret fixtures.
- [ ] NVIDIA/Wayland fallback flags chỉ được đề xuất theo troubleshooting order, không set global mặc định.

### 8.4 Anti-pattern guards

- Không tăng channel throughput bằng unbounded queue.
- Không tạo wire format thứ hai ngoài typed control + v1 `Channel<Response>` frames hoặc finalize trước `last_data_seq`.
- Không render ANSI/JSON bằng raw HTML.
- Không cho frontend spawn host process.
- Không persist terminal/log/build data.
- Không expose socket/cert/env details trong crash report mặc định.
- Không bật `WEBKIT_DISABLE_*` cho mọi user nếu chưa cần.

---

## Phase 9 — Linux packaging, CI, documentation và release candidate

**How this serves the primary goal:** Người dùng Linux phải cài và chạy Dokinux như một desktop app thực sự, không chỉ từ source hoặc môi trường dev của tác giả.

### 9.1 What to implement

1. Linux dev prerequisites document:
   - Debian/Ubuntu: `libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev`;
   - Fedora: `webkit2gtk4.1-devel openssl-devel curl wget file libappindicator-gtk3-devel librsvg2-devel libxdo-devel` + C development group;
   - Arch: `webkit2gtk-4.1 base-devel curl wget file openssl appmenu-gtk-module libappindicator-gtk3 librsvg xdotool`.
2. Windows development guidance:
   - frontend/Rust unit tests chạy native Windows;
   - Linux `tauri dev/build` chạy trong WSL2/WSLg hoặc Linux VM;
   - cài toolchain/deps trong WSL, enable Docker Desktop WSL integration;
   - clone under `~/projects`, không `/mnt/c`, để tránh file-watch/build slowdown.
3. Bundle config targets `deb`, `rpm`, `appimage`; desktop entry, app icon, categories, MIME cho `.dockerbuild` chỉ khi import thực sự supported; dependency metadata.
4. Build AppImage/deb trên oldest supported base Ubuntu 22.04 để giữ glibc compatibility; RPM job trên Fedora. x86_64 bắt buộc, aarch64 khi runner native available; không giả cross-compile WebKitGTK.
5. GitHub Actions:
   - frontend checks;
   - Rust fmt/clippy/unit;
   - integration Docker Engine;
   - Tauri bundle với `tauri-apps/tauri-action@v1`;
   - WebDriver smoke bằng `@wdio/tauri-service` hoặc `tauri-driver` + WebKitWebDriver + Xvfb;
   - upload artifacts, checksums và SBOM/license inventory.
6. Docs: README, install/uninstall, Engine setup/permissions, compatibility matrix, security model, troubleshooting rootless/context/Buildx/WebKitGTK, screenshots, contributing/testing.
7. `LICENSE-MIT`, `LICENSE-APACHE`, `THIRD_PARTY_NOTICES.md` nếu chọn dual permissive default; chạy dependency license audit và chặn accidental GPL dependency/copy.
8. Release candidate smoke trên Ubuntu 22.04/24.04, Debian 12, Fedora current và một Wayland/NVIDIA test nếu có hardware; AppImage `--appimage-extract-and-run` fallback documented khi FUSE thiếu.

### 9.2 Documentation references

- [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/), [Debian bundle](https://v2.tauri.app/distribute/debian/), [AppImage](https://v2.tauri.app/distribute/appimage/), [Flatpak](https://v2.tauri.app/distribute/flatpak/), [GitHub pipeline](https://v2.tauri.app/distribute/pipelines/github/).
- [Tauri WebDriver tests](https://v2.tauri.app/develop/tests/webdriver/) và [mocking](https://v2.tauri.app/develop/tests/mocking/).
- [`tauri-apps/tauri-action`](https://github.com/tauri-apps/tauri-action).

### 9.3 Verification checklist

- [ ] Clean Ubuntu 22.04 VM cài `.deb`, launch, connect Engine và hoàn thành core smoke.
- [ ] `.rpm` cài/uninstall sạch trên Fedora; AppImage chạy trên Ubuntu 22.04 và 24.04.
- [ ] Desktop file/icon/category đúng, single-instance hoạt động, window state restore không off-screen.
- [ ] CI build không tải remote frontend assets ở runtime.
- [ ] Dependency/license/SBOM artifacts được tạo và không có license ngoài policy.
- [ ] README nêu rõ “requires an existing Docker Engine” và Docker socket privilege warning.
- [ ] Release artifact checksums reproducible trong cùng toolchain/lockfile constraints ở mức khả thi.

### 9.4 Anti-pattern guards

- Không build AppImage trên distro mới rồi claim support distro cũ.
- Không xem WSLg là thay thế distro/Wayland packaging tests.
- Không bundle Docker daemon/buildx binary mà chưa có update/security ownership plan.
- Không thêm Flatpak vào v0.1 bundle matrix; sandbox/socket/filesystem permissions cần một plan riêng.
- Không release khi license/third-party notices chưa hoàn tất.

---

## Phase 10 — Final verification và release gate

**How this serves the primary goal:** Phase cuối chứng minh toàn bộ luồng người dùng hoạt động trên Linux thực, implementation đúng API đã document và không còn anti-pattern làm app sai, rò rỉ hoặc không đóng gói được.

### 10.1 Documentation/API conformance

- [ ] So sánh Cargo/npm manifests với version table và đọc lại changelog của mọi version đã thay đổi.
- [ ] Grep không còn Bollard options API cũ, Tauri v1 imports/allowlist/`emit_all`, unscoped xterm, `csp: null`, shell plugin hoặc `sh -c` host process.
- [ ] Mỗi command được đăng ký đúng typed binding và capability permission; không có orphan allow permission.
- [ ] `Docker::negotiate_version()` xuất hiện trên mọi connection path.
- [ ] Buildx adapter không claim direct/native history và không parse human table output.
- [ ] Generated bindings và docs compatibility clean.

### 10.2 Automated test gate

- [ ] `pnpm install --frozen-lockfile`.
- [ ] frontend lint/typecheck/unit/component tests.
- [ ] `cargo fmt --check`, Clippy `-D warnings`, Rust unit/integration tests.
- [ ] parser/property tests cho stats, Buildx JSON variants, inspect-to-run serializer, archive traversal và command argv.
- [ ] Docker integration suite tạo resource có prefix riêng và cleanup idempotently.
- [ ] Tauri WebDriver smoke trên Linux/Xvfb.
- [ ] package build cho deb/rpm/AppImage; artifact install smoke.

### 10.3 End-to-end acceptance scenarios

1. First launch với Engine rootful → app connected và load Containers/Images/Volumes.
2. First launch không có socket → đúng “not found”; permission denied → remediation khác; app không xin sudo.
3. Compose project + standalone containers → grouping/search/filter/column persistence đúng.
4. Start/stop/restart/pause/remove container và partial project action → state cập nhật qua events.
5. Logs follow/pause/search; stats charts; interactive exec + resize; close route không leak tasks.
6. Pull public multi-platform image → progress đúng; run dialog tạo/start container; delete/prune có impact confirmation.
7. Volume size available/unknown đều hiển thị đúng; create/remove/prune; clone/export/import nếu P1 gate pass và helper cleanup sạch.
8. Buildx >=0.23 → builders/history/active/inspect/raw logs/delete/export/cache prune; missing/old Buildx → degraded UI có hướng dẫn.
9. Daemon restart, network/context switch và app window close trong mọi stream → reconnect/cancel đúng.
10. Install artifact trên clean supported distro → launch, connect, complete core workflow mà không cần dev toolchain.

### 10.4 Manual quality/security gate

- [ ] Keyboard-only + screen reader labels trên navigation, table actions, tabs và dialogs.
- [ ] Light/dark/125–200% scale, 1024px minimum layout, long names/IDs/localized timestamps.
- [ ] Logs/inspect/build args/diagnostics reviewed for secret exposure behavior.
- [ ] Docker socket privilege warning và destructive confirmations reviewed.
- [ ] Original Dokinux branding/assets; không sử dụng Docker Desktop assets.
- [ ] Không có helper containers, child processes, exec sessions hoặc temp archives còn lại sau test.

### 10.5 Release decision

Release v0.1 chỉ khi toàn bộ core scenarios 1–6, 8–10 pass. Volume helper P1 có thể tắt bằng capability/feature gate nếu 6B chưa đạt cleanup/security criteria; core volume CRUD/usage vẫn là release blocker. Container Files, Build import trên plain Engine và native BuildKit gRPC không được “lách” vào RC.

---

## Milestone checkpoints

| Checkpoint | User-visible result | Gate để đi tiếp |
|---|---|---|
| Sau Phase 2 | App cài/chạy và kết nối Engine, báo lỗi đúng | Context/reconnect/error tests pass. |
| Sau Phase 3 | Containers overview dùng được hằng ngày | Lifecycle + grouping + stats match CLI. |
| Sau Phase 5 | Containers + Images hoàn chỉnh | Stream cleanup, pull/run/delete tests pass. |
| Sau Phase 7 | Đủ bốn khu vực Containers/Images/Volumes/Builds | Buildx/version degradation và volume safety pass. |
| Sau Phase 9 | Release candidate Linux | Clean-machine package smoke pass. |
| Sau Phase 10 | v0.1 releasable | Toàn bộ release blockers pass, không có known high-severity security/correctness issue. |

## Risk register

| Risk | Impact | Mitigation / proof |
|---|---|---|
| Docker socket cho quyền gần root | Rất cao | Existing-engine warning, minimal capabilities, no remote content/shell, security docs. |
| Bollard/API drift | Cao | Pin 0.22, wrapper + owned DTOs, negotiation, fixtures nhiều API version. |
| Buildx output thay đổi | Cao | Version gates, JSONL/array/casing parsers, sanitized fixtures 0.20–0.39. |
| Tauri Channel không backpressure | Cao | Bounded queues, batching/coalescing, cancellation, stress tests. |
| Buildx child/exec/helper leak | Cao | Registry + CancellationToken + kill/RAII + startup sweeper exact labels. |
| Stats sai với cgroup/version | Trung–cao | Docker CLI formula, v1/v2 fixtures, integration compare. |
| Image platform gây N+1 | Trung bình | Manifests API first, visible-row fallback + bounded cache. |
| Volume browse/clone corrupt dữ liệu | Cao | Read-only source, new/empty destination default, pinned helper, cleanup tests; browse deferred. |
| Remote/Podman khác Docker | Trung bình | Official local Docker support boundary, capability gate, no false parity claim. |
| WebKitGTK/NVIDIA/Wayland | Trung bình | Canvas/DOM fallback, oldest-base builds, targeted env workaround order, distro smoke. |
| RC dependency `tauri-specta` thay đổi | Trung bình | Exact pins, generated binding CI, isolate binding layer; ADR fallback to stable `ts-rs`. |
| GPL/unknown-source contamination | Cao | THIRD_PARTY_NOTICES, license allowlist/audit, GPL sources study-only. |

## Source index

- [Tauri v2 docs](https://v2.tauri.app/)
- [Bollard 0.22 docs](https://docs.rs/bollard/0.22.0/bollard/)
- [Bollard v0.22 source](https://github.com/fussybeaver/bollard/tree/v0.22.0)
- [Docker Engine API version history](https://docs.docker.com/reference/api/engine/version-history/)
- [Docker contexts](https://docs.docker.com/engine/manage-resources/contexts)
- [Docker Buildx history](https://docs.docker.com/reference/cli/docker/buildx/history/)
- [Docker Desktop Builds reference](https://docs.docker.com/desktop/use-desktop/builds/)
- [BuildKit control proto](https://github.com/moby/buildkit/blob/v0.35.0/api/services/control/control.proto)
- [Podman Docker-compatible service](https://docs.podman.io/en/latest/markdown/podman-system-service.1.html)
- [runlike](https://github.com/lavie/runlike)
- [Orca](https://github.com/edvin/orca)
- [DockPilot](https://github.com/WuYiLingOps/dockpilot)
- [DockerLite](https://github.com/quevon24/dockerlite)
- [Nookat](https://github.com/nookat-io/nookat)
- [Arcane](https://github.com/getarcaneapp/arcane)
- [Podman Desktop](https://github.com/podman-desktop/podman-desktop)
