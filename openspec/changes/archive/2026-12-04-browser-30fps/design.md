# Design

## Context

See proposal.md for motivation. This checkout already has physical-resolution PNG High, input-triggered 0.75x/JPEG80 motion capture, bounded Max refinement, an independent exact-frame ACK lane and three retained native image entities. `service.cjs::publishFrame` waits until 50 ms after its last publication, then performs file preparation; a UI receipt ACK unlocks the next publication. It is not a displayed-frame acknowledgement. `main.js::present` increments `FrameRate` before native decode or paint.

`frames.cjs` already times parsing/base64/preparation/hash/write/manifest and protects retained immutable paths under private data. `transport.cjs` times JSON parsing but not full pipe transfer or browser encoding. Existing native proof tooling samples a visual counter and records ACK/file metrics. It lacks a complete controlled-video workload and independently exposed host decode/paint timings.

Historical evidence in docs/BROWSER.md is not a new baseline: around 15.5 visible updates/s at 50 ms, 20.5 at 33 ms and 25.8 at 25 ms on one Medium animation trial; faster trials had backwards markers. Earlier JSON/base64/file medians were small relative to frame time. The screenshots show 10.5 and 14.5 publication fps, not independently measured presentation. The Google screenshot is a challenge page, not proof of a motionless compositor.

The approved correction assigns the High fresh-install fallback exclusively to browser-menu-polish (PR 171). This change explicitly measures High and leaves display defaults and all saved choices unchanged. browser-menu-polish owns menu/empty-page/status-bar layout. browser-headed owns launch/containment. Neither is changed here.

## Goals / Non-Goals

**Goals:**
- Establish a stage budget against 33.33 ms per changing-content update before choosing optimizations.
- Reach coherent sustained 30 displayed updates/s at High when supported, otherwise deliver the best demonstrated safe improvement and quantified limiting budget.
- Keep settled High text lossless and native-resolution; preserve input geometry, ACK independence, file ownership and memory bounds.
- Keep numeric post-coalescing view-delivery FPS distinct from publication and actual presentation, with an explicit on-screen-rate caveat.

**Non-Goals:**
- Native binary, renderer, GPU filtering, SDK or Core modifications; native changes can only be recommended with measurements.
- Video transport/webviews, generic CDP access, browser launch changes, stealth, challenge solving or personal-profile access.
- Menu/readout relocation, blank-tab messaging, loading/title redesign or broad refactoring.
- Artificially repainting static pages just to show 30 fps.

## Decisions

### 1. Measure before optimizing, with stage identities and honest boundaries

After plan approval, add opt-in bounded diagnostics/proof code first. Use a frame identity across browser metadata, pipe arrival, complete message parse, pending/latest selection, file completion, UI receipt, ACK and independent foreground screen observations. Use monotonic clocks for same-process durations; explicitly calibrate cross-process timestamps and report uncertainty rather than subtracting unrelated clocks. Keep production logging off and payloads/content/URLs out of exported diagnostics.

Baseline matrix: four Quality levels by static text, controlled article scrolling and real video playback. Add a deterministic animation/counter fixture and a reproducible local HTML video fixture with documented codec, dimensions and source rate; replay a public page where available without login/DRM or challenge bypass. Do not equate an inaccessible Prime page with a successful video trial. Record raster/pane dimensions, cap, browser/App versions, physical OS DPI, app zoom, page Zoom, power/hardware context, capture and publication settings. Repeat sustained changing trials at least three times for at least 15 seconds after warm-up; report median and p95 intervals, 1-second-window rate distribution, worst gaps, blank/backwards samples and actual sampler gaps. Sample above the target rate where possible; expose undersampling instead of calling a 30 Hz sampler proof of steady 30 fps.

| Stage | Planned observation | Interpretation |
| --- | --- | --- |
| Browser capture/encode | Browser trace capture/encode spans correlated with screencast metadata when available | Direct duration only if actual spans exist; otherwise bracketed source-side bound |
| CDP pipe | First byte to complete message, message size and parse duration; calibrated capture timestamp to arrival | Transfer includes buffering; do not relabel an encode-plus-transfer residual as pipe-only time |
| Queue/pacing | Arrival to selected frame and intentional wait | Split intentional delay from dropped/coalesced demand |
| Storage | Base64/header, hashing, atomic file write/rename and ownership manifest separately | Direct local timers, include protected-file pruning |
| Bridge/UI | File completion to UI receipt and exact-path ACK round trip | Receipt/admission only, not decode/presentation |
| Host image load/decode/upload | Supported frame-correlated host tracing/API if available | Otherwise publish a combined file-ready-to-first-visible bound, not fabricated component timings |
| Paint/display | Foreground-PID-validated timestamped visual counter/marker sampling | Visible-update lower bound with readback cadence/uncertainty; hidden/covered windows do not count |

Do not sum overlapping stages as serial costs; report critical-path latency separately from throughput bottlenecks. Preserve raw receipts privately in the crew task folder; commit only nonprivate tooling/tests and aggregate budgets/docs.

### 2. Optimize only demonstrated costs and coherence failures

Use measured baseline to compare a bounded candidate matrix: current 50 ms against 33/25/0 ms pacing; existing retained-layer policy against safer ordered candidate promotion using only supported host image mechanisms; native PNG against native-resolution high-quality JPEG during sustained motion and the current smaller motion capture. Prefer eliminating idle wait/redundant work without reducing text resolution if the numbers support it. Never ship a faster publication counter with more backwards/blank samples.

Extend transient capture demand to sustained autonomous page changes as well as input. Maintain one capture-control flight plus one latest desired mode, current viewport/navigation/capture epochs and bounded latest-frame demand. Motion onset/quiet hysteresis must use observations that distinguish mode-switch frames from page changes, avoiding self-triggered oscillation. Debounce a single settle to lossless native High after quiet; Max can then use its existing bounded refinement. New motion invalidates stale settling. No polling screenshot loop, saved transient Quality, unbounded encodes/writes or capture restart on every static frame.

Choose exact thresholds/encoding from the baseline/candidate measurements within this policy; document chosen values and rejected alternatives. Do not edit the display model/default; PR 171 owns that independently. Existing explicit Low/Medium/High/Max behavior and migration remain. Register any new emitted helper in customization mappings.

If no supported coherent-image policy sustains 30, retain the best measured policy rather than stopping the delivery. Demonstrate the residual with controlled, repeated trials and read-only host API/source evidence where available. Recommend a specific missing facility, such as bounded decoded-image handles with ordered atomic promotion and frame-correlated presentation feedback, only if the findings support it. Do not claim a universal hardware ceiling from one site/trial or silently patch the host.

### 3. Numeric view-delivery FPS with honest presentation limits

The approved review revision supersedes the initially implemented unavailable-only readout. Keep receipt/publication diagnostics private and maintain a separate bounded two-second window for distinct current images included in returned Herdr view snapshots after coalescing. A file receipt, decoded preload, overwritten promotion, independently retained child, duplicate render, ACK or layout callback adds no sample. Hidden windows and stale viewport/generation work do not count; connection/navigation resets exclude the retained old image.

Show a numeric rate such as `11.3 fps`, decaying to `0.0 fps` with an idle source. Reserve `— fps` for no Browser frame source. The tooltip/accessibility wording is “Frames delivered to the view; on-screen rate may be lower.” The host still lacks frame-correlated presentation feedback: view delivery is not compositor FPS, and render/layout intent cannot manufacture presentation observations.

Keep Show FPS preferences, placement, fixed 64-unit slot and defaults unchanged. The existing safety/lease callback publishes numeric delivery facts without per-frame cross-mod writes; hidden FPS adds no timer or rate-refresh work. Independent disposable proof supplies measured visible rates separately. The revision is covered by targeted CI-plan tests, not a newly rerun native performance matrix.

## Risks / Trade-offs

- [Faster asynchronous image loads expose older layers] → Require zero new blank/backwards regressions in matched repeated counter and hover/scroll trials; keep immutable paths and protected retained images.
- [JPEG motion can soften colored text] → Compare motion crops, favor native resolution when practical, and require settled PNG crops to match the lossless High baseline without visible text loss.
- [Mode switches look like page motion] → Capture epoch checks, hysteresis and static no-loop tests; settle exactly once per quiet episode.
- [No presentation callback or separate decode/paint timing] → Label numeric FPS as view delivery with an on-screen-rate caveat; keep sampled native proof and combined stage bounds separate, never manufacture presentation precision.
- [OS scale unavailable] → Attempt actual 100% and 200% in disposable environments only; do not change the person's global display setting. Emulated DSF is a separate supplementary experiment, not physical-scale proof.
- [Task overlap] → Restrict service edits to frame event/capture/publication sections, main.js to frame/FPS handling; do not edit display.js or its defaults. Coordinate any irreducible semantic binding with menu-polish; avoid launch code entirely.

## Migration Plan

Preserve current per-tab/remembered Quality, unknown-schema refusal and the default owned by PR 171. Frame diagnostics are opt-in and bounded. Existing companion ownership/update refusal stays; any necessary changed wire contract must use explicit compatibility checking, never adopt an old worker or replay input. Exercise build packaging only when implementation changes mappings.

Use the normal publication path for implementation, not live deployment into the person's app. Native experiments use isolated App/Core homes, private browser profiles and owned fixture servers. Every started process/server must have a bounded shutdown path and receipt, including failing trials. Rollback uses the prior source/deployment revision; no personal-profile or global-display reset is needed.

## Measurement-dependent details

Exact encoding, hysteresis and publication interval remain measurement outputs inside the approved approach, not promised wins. Host presentation feedback and true 100% monitor availability are unestablished; the view-delivery caveat and scale disclosures cover both without expanding scope. Runtime measurements are the first approved implementation work, before pipeline optimization.

## Selected implementation after measurement

The complete before/after budgets and rejected variants are in `docs/BROWSER-PERFORMANCE.md`. High noisy video improved from 2.73–3.01 to 26.20–27.55 OS-observed coherent updates/s in three 15-second trials; 30 sustained was not reached. Final all-quality cells have no blanks/backwards markers. Do not call the ~13/s stable scroll source a 30/s source: the old ~26/s count included about 100 capture restarts per 15-second hysteresis-boundary trial, and old visible scrolling was modestly faster (14.73–15.00 versus 12.94–13.20). Coherence/capture-churn and median-input-latency trade-offs remain explicit gaps, not concealed wins.

- Replace growing-message concatenation with bounded 64 KiB blocks and one full join, preserving UTF-8, the 12 MiB limit and pending-call bounds.
- Detect autonomous changed data (three samples within 500 ms over at least 40 ms); use existing inexpensive 0.75x/JPEG80 relative to the capped base raster, settle after 250 ms quiet and retain lossless native High / bounded Max refinement. Preserve source capture-time ordering across mode/viewport changes as well as dispatch epochs.
- Use one atomic parent image snapshot instead of independently updated child entities. Intrinsic Div geometry supplies decode readiness; direct Image observers are ignored by this pinned host. A 33 ms subscription delay avoids redundant initial geometry traffic without asserting readiness from elapsed time.
- Prepared images queue behind native current-snapshot layout admission; neither that event nor the bounded lost-callback watchdog is presentation feedback. Out-of-order/late callbacks cannot rewind; viewport/navigation replacement cancels queued preparation, including already decoded candidates.
- Permit current plus up to three cheaper preloads only within three nominal raster pixel budgets, never more than 192 MiB decoded RGBA. Full-size images still fit only three. Advertise the optional budget and pin at most four owned paths, but trim recent history so the existing 43 live / 44 in-progress file bound and conservative recovery ledger stay unchanged. Older companions/consumers retain three-image/50 ms behavior; protocol 2 remains compatible.
- Preserve the original measured ACK call ordering. An eager-ACK variant regressed sustained publication/visibility and was rejected. Reject unordered 0/25/33 ms variants despite their higher publication counters.
- Add an opt-in owned-row DXGI observer with accumulated-frame/missed-update metadata. Offline source-image marker correlation provides joint file-ready-to-visible bounds with ±16 ms uncertainty, not invented separate encode/decode/paint timings. Every native trial stops its App/Core/browser/server before offline decoding.

Actual OS DPI2, 100% app/page zoom and active 3840×2160/30 Hz were measured; physical 100% OS scale is unavailable. Aligned High settled crops have zero differing pixels across 768,000 black/blue/red text pixels. The required future native facility is bounded encoded-frame/decoded-image handles, render-cadence atomic promotion and frame-correlated presentation/visibility timestamps, rather than a production screen-capture service or another renamed counter.
