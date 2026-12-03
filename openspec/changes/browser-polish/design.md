# Design

## Context

See proposal.md for the requested behavior. All eleven supplied screenshots, including the later grid-offset screenshot, were inspected; terminal prompt text was ignored. The coordinator additionally reported real-page interactive throughput of 1–3 fps. Planning initially had no native reproduction. Subsequent isolated App 0.1.18 trials at 100%/130% app zoom and recorded OS DPI 2 reproduce the scaled cropping: a roughly 1280-window-unit frame box is passed back as builder width at 130%, rendering about 1663 window units into a 1280-unit viewport. Received input remains in the uncorrected 1280-coordinate space. The reported real-page 1–3 fps case has not yet been profiled.

Observed source facts:

- `src/plugins/browser/mod/main.js` feeds root size directly into CDP resize, subtracts the unscaled 34-unit toolbar, maps event-local coordinates with `fit`/`toPage`, and has no explicit app/display scale conversion. Other native consumers contain differing size-unit assumptions, so blindly dividing everything by app zoom is not justified.
- `input.js` fits metadata dimensions to the pane, divides pointer coordinates by that scale, and does not model content offsets, clipping, viewport CSS dimensions, page zoom or capture generations.
- `service.cjs` forces `deviceScaleFactor:1` and starts JPEG screencasting at quality 80 with fixed maximum dimensions 3840×2400. These are plausible sharpness/geometry contributors, not a measured diagnosis.
- CDP frame acknowledgement is already dispatched immediately on arrival. UI publication acknowledgement is separate, serialized behind input, with a reserved slot and exact-frame retries from PR 159; retain that regression protection.
- Unpressed movement is nominally forwarded already, but `move()` discards later positions while one move is pending. Therefore the hover report needs native event/mapping proof, not simply adding an existing handler again.
- `frames.cjs` writes a new quarter-intrinsic-size SVG with embedded JPEG per frame, rereads it for hashing, updates an ownership manifest and retains three layers/40 recent files. The view assigns each path a new image identity and acknowledges before any proven decode/presentation. The existing docs acknowledge blank samples and only ~12 published fps on a small animation fixture.
- Shared Settings card/status rails, `programIcon`, `menuSurface`, `menuRow`, `dropdown` and `panel-kit` options helpers already exist. The Settings stepper is a view-local bordered control, not the circular Zoom row in reference H; no reusable reference-matching zoom row was found in the inspected source.

## Goals / Non-Goals

**Goals:** make units explicit, keep page layout independent from capture quality, keep critical acknowledgement/release work live, retain confirmed imagery through replacement, and measure native interaction rather than inferring it from synthetic dispatch.

**Non-Goals:** native App/Core modifications, replacing the screencast with a webview, production deployment, global display-setting changes, accessing personal logins, stealth/anti-bot measures, new arbitrary CDP/evaluation APIs, or a promised minimum FPS on every site.

## Decisions

### 1. Shared chrome and minimal reusable controls

Implement Disabled once in `features/settings/plugins-ui.js` using existing badge/status-rail and Settings trailing-column helpers, including plugins without Requirements. Preserve requirement check semantics and the PR 158/160 action/switch/chevron axes. Move plugin open contributions below both worktree rows with a conditional separator and recalculate the popup footprint; do not special-case Browser between worktree actions.

Use the existing Browser globe asset through normal packaging and `programIcon` sizing for pane headers, tabs and drag previews. Keep stable mod IDs; change only display metadata/presentation. Remove only redundant blank-page copy, retaining genuine starting/loading/error feedback. Reserve one constant-width fps slot sized for the largest formatted supported readout, with tabular digits where supported.

Reuse Spaces' native Popover trigger/menu shell, more glyph, placement and focus behavior. Compose a shared circular zoom-row primitive only if no matching host/source component is available; do not import Settings' whole view or imitate the bordered Settings stepper. It must support repeated minus/plus operations without accidental menu dismissal. Quality uses ordinary checked menu choices. Alternatives rejected: independent overlay/menu styling, raw mod-name replacements in service identity, or a Browser-only Disabled badge.

### 2. Explicit frame/viewport contract and per-tab settings

The model distinguishes host event units, builder layout units, OS physical pixels, viewport CSS pixels, page zoom and capture pixels. Native measurements establish which host callbacks already include app zoom/DPI; record the actual factors rather than multiplying or dividing twice. Measure the page region itself, avoiding scaled-root-minus-unscaled-toolbar arithmetic.

Each published frame carries its capture generation, raster dimensions, associated viewport/visual viewport facts and the transform needed for display/input. Draw inside the measured content rectangle with explicit containment and offsets. Normalize the native pointer into that displayed rectangle, reject its letterbox margins, then map its relative position into the frame's associated viewport CSS coordinates. Do not equate CDP metadata device dimensions, JPEG dimensions and viewport CSS dimensions without checking them. Both hover and clicks use this one transform. A resize/Quality/Zoom transition cannot route input using a newer viewport against an older displayed image: gate inconsistent input until a matching frame is ready.

Choose a sharp High default that captures at the measured physical content resolution, bounded by existing payload/dimension limits. Initial quality candidates, to be finalized by the native comparison rather than asserted as measurements:

| Quality | Raster scale relative to physical content | JPEG quality candidate |
| --- | ---: | ---: |
| Low | 0.5 | 60 |
| Medium | 0.75 | 80 |
| High (default) | 1 | 90 |
| Max | 1 | 100 |

Capture caps and device scale follow the measured pane, not a fixed oversized surface. Reducing Quality never changes CSS viewport size or page zoom. At a cap, document the clamp instead of silently claiming full native resolution. Page Zoom is page-scoped CDP control, independent of global `app.zoom_*`; consume actual visual viewport/scale facts in the mapping. Support at least the 75/100/125/150% validation values.

Persist only bounded versioned display choices in the Browser mod's `localStorage`, key `custom.browser.display`, keyed by machine-qualified native pane identity (one page per Browser pane). Keep at most 256 records, validate values and preserve unsupported records without destructive rewriting. New tabs start at 100% Zoom and the last Quality explicitly chosen by the person (High only when there is no remembered choice); restored tabs reuse their own record. Store that remembered Quality alongside the versioned per-tab records, never as browsing data. This local store is not plugin portable settings, contains no URL/history/profile/token data and is not included in preference exports. Compare captured pane/generation before every save/control action.

Alternatives rejected: fake sharpness by only raising JPEG quality, a constant click offset, global app zoom for page zoom, or storing per-tab runtime identities in portable plugin preferences.

### 3. Reliable input without acknowledgement starvation

Keep at most one pending latest unpressed move in addition to the active move; flush the newest position, rather than dropping the pointer's final location. Preserve event ordering around presses/releases, button masks, click count and focus. Scope state to the page generation; release/cancel pressed state on loss/retirement and handle native outside release through supported APIs. Hover, wheel and clicks share geometry; propagate cursor feedback only through supported host cursor primitives.

First prove root-session hit testing on a local cross-site iframe. Use separate loopback sites and Chromium's existing site isolation to verify the child is genuinely out of process, not merely cross-origin. If root dispatch fails for that target, track only this page's attached iframe sessions and route with verified child bounds/coordinate conversion; retire on navigation/detach. Do not dispatch blindly to all sessions, guess a target by URL or access unrelated targets. No general evaluation endpoint is added.

Keep immediate CDP screencast acknowledgements out of input admission and preserve the UI's reserved, coalesced exact-frame acknowledgement/retry behavior. Prioritize acknowledgement/control progress if profiling demonstrates FIFO delay; move coalescing must not reorder down/up or replay uncertain user actions. Tests must include saturated input, a failed acknowledgement, stale/duplicate acknowledgements, disable/re-enable and disconnect. Alternatives rejected: unbounded hover queues, mouse replay after timeouts, ignoring out-of-process frames, and anti-bot spoofing.

### 4. Ready-frame handoff and measured cost reduction

Treat frame receipt, file readiness, image decode readiness, committed display and retirement as distinct stages. Keep the prior ready image mounted/protected while preparing one replacement and retaining at most one latest pending capture. Promote only after a supported native image-ready/preload signal or an independently verified equivalent proves readiness. A render callback or elapsed timeout alone is not decode proof. Failed preparation keeps last-good content and releases its candidate safely.

Inspect the installed read-only SDK image APIs and compare plain JPEG/PNG paths with the SVG workaround in the disposable host before choosing the path. Prefer a plain raster if the supported host loads it correctly and it wins the measured decode/quality comparison; otherwise retain a proven bounded wrapper. Eliminate quarter-size intrinsic rasterization if it is the observed blur source. Hash the bytes already in memory rather than rereading only if equivalent conservative crash-ownership guarantees remain. Never rotate/overwrite a still-displayed resource or delete a protected frame early. Do not replace the current layering hack with an unverified timeout hack.

Instrument monotonic timestamps/counters for CDP arrival/ack, base64 handling, file creation/hash/manifest, publication, UI receipt, readiness, repaint evidence and publication-ack round trip. Separate queue wait from service time and avoid subtracting unrelated clocks without calibration. Collect counts, byte sizes and latency percentiles, not just averages. No page content, auth data or browsing history enters diagnostics. Audit `everyNthFrame`, capture caps, format/quality, frame interval and the 500ms fps notification timer; keep zero artificial interval unless a measured bound improves observed presentation. Only notify on changed state/readout and keep instrumentation opt-in or bounded.

If the public host offers no reliable readiness/presentation capability, report the exact unsupported operation and residual flicker as a blocking gap rather than claim completion or patch native code. Initial inspection of the checksum-verified 0.1.18 host's generated SDK finds only `image(path): NativeElement` (plus AvatarImage), with no exposed image preload/decode-ready callback, decoded image handle or cache-pinning operation. The decoded-ready handoff is therefore an unresolved implementation gate, not a feature certified by the chrome screenshots. Raster/wrapper comparisons and any independently verified equivalent remain unfinished; absence of a documented callback alone does not establish that every alternative is impossible. No fixed FPS target is invented before profiling. The deliverable is measured improvement at the dominant costs with explicit remaining ceiling, not the highest publication number at the expense of visible correctness.

### 5. Disposable native matrix and affected-scope CI parity

Extend `tests/features/browser-native.mjs` and existing view/service harnesses rather than build an unrelated demo. Before edits in each outcome, capture its baseline in the same disposable host. Proof pictures, receipts and benchmark output go under `C:/Users/tprokopiev/.crew/tasks/browser-polish`, not into Git. Use a disposable App/Core home and dedicated Browser profile; stop every owned instance/server in finally and record shutdown before reporting.

Native input must originate from pointer events addressed only to the disposable window. The fixture draws a labeled grid, received-coordinate crosshair, corner/centre targets, a hover menu/tooltip and an isolated cross-site checkbox; do not use a CAPTCHA as the coordinate fixture or solve challenges. Exercise 100/125/130/150% app scale with the underlying OS DPI recorded; independently vary disposable-process display scale when supported. Do not conflate app zoom emulation with proof of every physical display DPI. Test page zoom 75/100/125/150% and every Quality, resize/letterboxing and Quality changes. Use tolerance no larger than one native physical pixel after conversion, with explicit rounding facts.

Capture before/after for each brief item, plus high-cadence/continuous frame sentinel evidence. Benchmark both deterministic animation and a named public content-heavy page during repeatable scrolling and hover at every scale/Quality. Use the same dimensions, durations, workload and browser/host versions before/after; identify missing or externally blocked trials rather than substitute a fixture silently. Report all stage timings, CDP/published/observed FPS, image sizes, blanks and the remaining host ceiling. Static-page low fps is expected.

Before implementation pushes, build customization outputs and select the affected entries from `ciTestPlan()` in `scripts/test-ci.mjs`, including packaged regressions. Search every fixture/mock of touched imports (`ui.js`, `panel-kit.js`, `program-icon.js`, Settings row helpers, Browser exports) and run their affected callers with CI's VM flags/disposable environment. Include Browser plugin/view/service/review suites, shared Settings badge/trailing-grid tests, + menu/pane/tab regressions and architecture/packaging checks as selected by the actual diff. Do not run the full suite. Planning publication runs only pinned OpenSpec/body validation because it changes no executable code.

## Risks / Trade-offs

- **Conflicting native unit assumptions** → Measure callback/event bounds in the actual disposable host and use one explicit transform; no speculative blanket scale fix.
- **Higher capture fidelity costs FPS** → Physical-resolution High plus measured lower tiers, byte/stage tables and explicit caps; no quality-independent minimum FPS claim.
- **No supported image-ready signal or observable repaint stage** → Identify the exact SDK limitation; leave completion blocked rather than certify publication as presentation or change native binaries.
- **An iframe is cross-origin but not out of process** → Verify target/session evidence before claiming out-of-process input coverage.
- **A site blocks automation or changes during benchmarking** → Preserve honest failure evidence, use a repeatable public workload, and describe external browser/headed off-screen as options, not stealth fixes.
- **Large scale/quality/zoom matrix** → Automate targeted fixtures and baseline/after receipts, preserve isolated ownership and bounded test durations.
- **Shared helper import drift** → Search partial mocks and run the actual affected CI entries locally after rebuilding, rather than only the new Browser tests.

## Migration Plan

No production deployment in this task. After approval, implement the four PR outcomes in order with their tests/tasks and ticks; use normal guarded build/deployment only for the disposable host. Existing tab display preferences default safely when absent; private browser profiles and unrelated settings remain intact. A normal later deployment ships compatible UI/worker packages together. Rollback uses the repository's existing guarded ownership/backup path, not manual runtime edits. Leave the PR draft and unmerged for maintainer review.
