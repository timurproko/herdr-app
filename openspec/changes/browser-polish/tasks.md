# Tasks

## 1. Consistent plugin and Browser chrome

- [x] 1.1 Capture the untouched shared card, + menu, Browser pane/tab/blank page and fps geometry in a disposable host at 100% and 125–150%; retain baseline pictures and host/DPI receipts outside the checkout.
- [x] 1.2 Add Disabled in the shared plugin card with existing status-badge/right-column helpers, including plugins without requirements; pass targeted plugin-status, prerequisite and Settings trailing-grid regressions without changing check/enable behavior.
- [x] 1.3 Move Open Browser below both worktree entries into a separated bottom group and update footprint calculation; pass production-menu order/geometry and packaged + menu regressions.
- [x] 1.4 Supply Browser name/globe to pane headers, tabs and drag previews using existing icon slots and packaging; pass pane/tab render and dependency-fixture regressions.
- [x] 1.5 Remove redundant blank-page copy and fix fps slot width/tabular formatting; pass blank/error/loading and changing-digit layout assertions, then capture paired native pictures for brief items 1–6.
- [x] 1.6 Update Browser/testing docs for the delivered chrome, rebuild, search touched-module mocks and run this outcome's affected CI-plan entries with CI VM flags before its push.

## 2. Per-tab display controls and scale-correct sharp capture

- [ ] 2.1 Add the local labeled grid/crosshair fixture and capture baseline coordinate, crop and text-sharpness evidence at 100/125/130/150% app scale with OS DPI recorded; receipts must distinguish OS display scale from app zoom.
- [ ] 2.2 Measure native page-region/event units and implement one frame-generation-aware viewport/render/input transform, including content offsets, clipping and letterbox rejection; pass pure mapping tests for corners, centre, resize and stale frames.
- [ ] 2.3 Add the shared-style three-dots Popover after fps with the reference-matching circular Zoom row and checked Quality choices; pass native pointer/keyboard opening, repeated zoom changes, same-trigger/outside/Escape dismissal and focus-return checks.
- [ ] 2.4 Persist bounded per-pane Zoom/Quality choices plus the last explicitly chosen Quality as the new-tab default in versioned localStorage custom.browser.display, excluding browsing data and portable export; pass restoration, new-tab inheritance, independent-tab, invalid-data, stale-callback and disable-generation tests and document the exact store.
- [ ] 2.5 Separate viewport CSS size, page zoom and capture raster scale; replace fixed-DPR capture defaults with physical-resolution High and measured Low/Medium/High/Max tradeoffs, preserving layout across tiers; pass service parameter/payload bounds and renderer sharpness/crop tests.
- [ ] 2.6 Complete native four-corner/centre grid clicks at all four host scales, page zooms 75/100/125/150% and every Quality, including resize/letterboxing/tier changes; record intended/received cells, crosshairs, rounding errors and before/after screenshots for items 7–8 and the scale-offset report.
- [ ] 2.7 Document geometry, tier mappings/caps and control semantics; rebuild, search import mocks and run affected Browser/menu/Settings CI-plan entries before this outcome's push.

## 3. Reliable hover, clicks and cross-origin iframe input

- [ ] 3.1 Implement latest-move coalescing for unpressed hover using the corrected transform, preserving down/up ordering, button masks, click count and focus; pass move-storm, final-pointer, drag, outside-release and lifecycle regressions.
- [ ] 3.2 Add a local cross-site iframe checkbox fixture with independent out-of-process target/session evidence; prove native toggles, focus and coordinate delivery across scales/page zoom/Quality and correct root or child session routing only if required.
- [ ] 3.3 Invalidate iframe routes and pressed/move state on navigation, detach or tab retirement; pass cross-origin session ownership, stale-route and independent-tab tests without a general CDP/evaluation endpoint.
- [ ] 3.4 Preserve immediate CDP acknowledgements plus reserved coalesced exact-frame UI acknowledgement retries; pass existing browser-review saturation/failed-ack/stale-ack tests and new hover/input-storm progress cases.
- [ ] 3.5 Capture native hover, tooltip/menu, supported cursor feedback and iframe-checkbox before/after evidence for items 10–11; document any remaining automated-site refusal and honest alternatives without evasion.
- [ ] 3.6 Update input/security/testing docs, rebuild, search all affected view/service/mock contracts and run the outcome's targeted CI-plan entries before its push.

## 4. Flicker-free frame handoff and higher interactive throughput

- [ ] 4.1 Profile the baseline deterministic animation and public content-heavy scrolling/hover workloads at 100/125/130/150%: record CDP arrival/ack, base64/JPEG, SVG/file/hash/manifest, UI load/decode, repaint evidence and publication-ack wait/round-trip times, plus frame byte sizes and unavailable-stage limits.
- [ ] 4.2 Compare supported plain JPEG/PNG image paths against the SVG workaround in the disposable native host, including intrinsic-size rasterization, cache behavior and decoded readiness; retain comparable timing/sharpness/flicker evidence before selecting the supported path.
- [ ] 4.3 Implement bounded candidate preparation and decoded-ready promotion while preserving/protecting the previous ready frame; pass delayed/failed decode, stale generation, resize/Quality transition, conservative crash cleanup and continuous-animation no-blank regressions.
- [ ] 4.4 Reduce measured dominant costs in capture caps/format/quality/everyNthFrame, file/hash/wrapper work, acknowledgement scheduling and unchanged fps notifications as warranted; pass throughput/backpressure bounds with no dropped acknowledgement or input correctness regression.
- [ ] 4.5 Repeat animation and real-page scrolling/hover trials for each Quality at every host scale with equivalent baseline dimensions/durations; report received/published/observed FPS, stage percentiles, bytes, blank intervals, visual sharpness and the remaining host ceiling for items 8–9 and 12.
- [ ] 4.6 Complete per-item before/after proof index and documentation in docs/BROWSER.md and applicable testing guidance, clearly separating native evidence, unit evidence and blocking gaps; no unobservable decode/presentation or unsupported display-DPI trial counts as a pass.
- [ ] 4.7 Rebuild and run all affected source/plugin/packaged CI-plan entries selected from the final diff, including partial-mock callers; record exact commands/results without running the full suite, and stop all disposable app/Core/browser/server instances with shutdown receipts.
- [ ] 4.8 Complete acceptance text, pinned validation and current report with measured results/limits after the final implementation push, leaving readiness and merge to the designated owners.
