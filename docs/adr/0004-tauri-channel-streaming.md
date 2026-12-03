# ADR 0004: Stream bulk data through lifecycle-managed Tauri channels

## Status

Accepted

## Date

2026-12-04

## Context

Dokinux handles long-running and potentially high-volume logs, stats, exec terminal bytes, image-pull progress, and Buildx logs. Tauri events are multicast and serialize payloads as JSON strings; official guidance positions them for smaller, lower-volume messages and does not guarantee completion order for asynchronous handlers. Tauri channels are designed for fast, ordered delivery.

A channel alone is not a backpressure or lifecycle policy. Producers can outlive routes, windows, engine sessions, or child processes unless Dokinux owns cancellation and cleanup. Serializing terminal bytes as `Vec<u8>` also turns them into JSON number arrays rather than a raw binary payload. A single control/data sequence cannot establish ordering across two independent channels, so terminal signaling must explicitly identify the last data frame.

## Decision

Use one concrete, versioned two-channel protocol for every bulk stream. Tauri events remain limited to low-rate multicast invalidation/status signals.

### Stream binding

A stream-start command receives a freshly created control channel and data channel, registers them as one owner-scoped stream, and returns `StreamStart { stream_id, protocol_version: 1 }`. The first control message is `ready` and repeats the same `stream_id` to confirm the binding. The frontend must reject a mismatch.

Each channel pair belongs to exactly one `stream_id`; it is never reused. The ID is therefore channel-scoped and is not repeated in every raw data frame. Cancel commands, registry ownership, diagnostics, and connection-generation checks still address the opaque `stream_id`.

### Typed control channel

The control channel is `Channel<StreamControl>` and carries a tagged, generated-binding-safe envelope with:

- `control_seq: u64`, contiguous and monotonically increasing from 1;
- a variant `ready`, `warning`, `error`, or `end`;
- typed, user-safe fields for that variant; and
- `stream_id` only in `ready`, because subsequent messages are channel-scoped.

`warning` is non-terminal. `error` supplies typed error details but does not itself close the protocol. Exactly one final `end` follows with `reason: completed | cancelled | error` and `last_data_seq: u64`. `last_data_seq = 0` means no data frame was emitted. No control message may follow `end`.

### Raw data channel

The data channel is `Channel<Response>`. Every `Response::new(bytes)` contains exactly one frame:

```text
[version:u8][kind:u8][data_seq:u64 big-endian][payload:remaining bytes]
```

- `version` is `1` for this ADR.
- `data_seq` is contiguous and monotonically increasing from 1 for the channel-scoped stream.
- `payload` is never a JSON number array. Raw kinds remain opaque bytes; JSON kinds decode into owned typed DTOs, preserving the general typed-envelope requirement.

The v1 `kind` registry is fixed:

| Value | Kind | Payload |
|---:|---|---|
| `0x01` | terminal bytes | Opaque terminal byte chunk |
| `0x02` | archive bytes | Opaque archive byte chunk |
| `0x10` | log batch | UTF-8 JSON `LogBatch` DTO |
| `0x11` | stats sample | UTF-8 JSON `StatsSample` DTO |
| `0x12` | pull-layer batch | UTF-8 JSON `PullLayerBatch` DTO |
| `0x13` | build-event batch | UTF-8 JSON `BuildEventBatch` DTO |

Values not listed above are unknown in protocol v1 and must fail closed as `stream_protocol_error`.

The fixed header is the stable data envelope. The typed control envelope and kind-specific payload DTOs are the IPC contract; raw framing is not an exception to typed contracts.

### Cross-channel ordering and termination

Tauri preserves order within each channel but the protocol does not assume ordering between control and data channels. When `end(last_data_seq)` arrives, the frontend waits until it has processed a contiguous data sequence through `last_data_seq` before rendering the terminal state and releasing the stream. An early `end` is therefore valid. A duplicate, gap, regression, unknown version/kind, malformed payload, or bounded wait timeout is a `stream_protocol_error`: the frontend stops rendering data, requests cancellation, and reports truncation rather than silently completing.

If a backend data send fails, the producer cancels and, if the control channel remains usable, sends typed `error` then terminal `end(reason=error, last_data_seq=<last successfully sent>)`. If a control send fails, the stream is cancelled immediately and the data producer stops. Abrupt WebView/channel loss cannot guarantee delivery of `end`; registry cleanup and owner/window cancellation remain authoritative.

### Registry, backpressure, and cleanup

Every stream is registered in a shared `StreamRegistry` with owner window/route, resource kind, connection generation, start time, both channels, next control/data sequence numbers, `CancellationToken`, and task/child handle.

Backpressure is resource-specific:

- logs/build logs: batch for 16–50 ms or up to approximately 64 KiB;
- stats: retain/coalesce only the latest pending sample;
- image pull: retain the latest state per layer;
- terminal/archive: use bounded raw chunks and terminate explicitly rather than silently drop bytes.

Cancellation occurs on explicit cancel command, route/window cleanup, engine switch, app shutdown, protocol failure, or channel-send failure. Cleanup waits for a bounded join period, then aborts/kills and reaps as a fallback. Registry removal is idempotent. Frontend Tauri event listeners call `UnlistenFn`; stream owners drop channel callbacks and invoke cancel during teardown.

Do not use `Channel<Vec<u8>>`, `Channel<InvokeResponseBody>`, a second alternative wire format, or global events for bulk data. `Channel<Response>` with the frame above is the sole v0.1 binary data protocol.

## Consequences

- Stream identity, lifecycle, data framing, and terminal ordering are deterministic and testable.
- Bulk traffic avoids global event listeners and JSON number arrays.
- Separate sequence spaces correctly reflect independent channel ordering; `last_data_seq` closes the cross-channel race.
- Frontend and backend need shared frame constants/decoders plus typed DTO tests.
- The application, not Tauri Channel itself, implements batching, bounded queues, cancellation, and terminal-state semantics.
- Connection generation prevents stale streams from a previous engine from updating the current UI.

## Alternatives rejected

- **Global Tauri events for all streams:** rejected because events are JSON-oriented multicast and unsuitable for large, latency-sensitive streams.
- **One untyped raw channel for data and lifecycle:** rejected because lifecycle/error handling and cross-channel completion would be implicit and hard to generate-bind.
- **Two channels without `last_data_seq`:** rejected because a control `end` may arrive before already-sent data on the independent data channel.
- **Repeat `stream_id` in every frame:** rejected as redundant because each fresh channel pair is bound to exactly one stream; the ready handshake verifies the binding.
- **Support both `Response` and `InvokeResponseBody` wire formats:** rejected because multiple equivalent protocols invite decoder drift. v0.1 standardizes on `Channel<Response>`.
- **Unbounded async queues:** rejected because a fast daemon or child process can exhaust memory when the WebView is slow or hidden.
- **Store logs/stats in TanStack Query or persisted Zustand:** rejected because high-volume stream state needs bounded component-local rings.

## Verification notes

- Golden-vector tests must cover the 10-byte v1 header, big-endian `data_seq`, every `kind`, empty payloads, maximum frame size, unknown versions/kinds, malformed JSON, gaps, duplicates, and regressions.
- Sequence tests must independently assert contiguous `control_seq` and `data_seq`, exactly one `end`, no control after end, and frontend waiting through `last_data_seq` when end arrives first.
- Start tests must prove the returned and `ready` stream IDs match and that raw frames omit `stream_id` because channels are not reused.
- Binary IPC tests must observe `ArrayBuffer`, not a JSON number array.
- Stress tests must repeatedly open/close every stream type and assert the registry returns to zero and memory stabilizes.
- Engine-switch tests must drop old-generation messages and terminate old Docker streams, exec sessions, and Buildx children.
- Queue-saturation and channel-failure tests must verify documented coalescing/batching/error/end behavior without silent truncation.

## References

- [Tauri channels and event guidance](https://v2.tauri.app/develop/calling-frontend/#channels)
- [Tauri JavaScript core `Channel` raw response behavior](https://v2.tauri.app/reference/javascript/api/namespacecore/)
- [Tauri 2.13.0 `Channel<T>` API](https://docs.rs/tauri/2.13.0/tauri/ipc/struct.Channel.html)
- [Tauri 2.13.0 `Response`](https://docs.rs/tauri/2.13.0/tauri/ipc/struct.Response.html)
- [Tauri 2.13.0 `InvokeResponseBody`](https://docs.rs/tauri/2.13.0/tauri/ipc/enum.InvokeResponseBody.html)
- [DockPilot log cancellation study source, pinned](https://github.com/WuYiLingOps/dockpilot/blob/ac9e2bfcd950531169d06835d02276d86918125f/src-tauri/src/docker/logs.rs#L12-L64)
