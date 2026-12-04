# Proposal

## Why

The person reports 10.5 fps on a video-heavy Prime Video page and 14.5 fps on a Google page at High, while the existing counter measures publication rather than display. We need a measured path toward steady 30 displayed updates per second on changing content without sacrificing settled text fidelity or concealing the native image pipeline's limits.

## What Changes

- Add bounded, opt-in frame diagnostics and a reproducible native static/scroll/video matrix at Low, Medium, High and Max before optimizing; separate directly measured stages from residual or unavailable timings.
- Optimize capture, pacing and retained-image handoff using that baseline, including autonomous content motion, not only wheel/drag. Target 30 coherent displayed updates/s at High and deliver the best measured improvement if supported host images cannot reach it.
- Restore native-resolution lossless High text after motion and retain bounded Max refinement while preserving explicit saved Quality choices and Zoom. Treat High as the default assumption; PR 171 alone owns the fresh-install default change.
- Per the approved review revision, retain numeric FPS for distinct current frames delivered to the view after coalescing, with the tooltip/accessibility caveat that on-screen rate may be lower. Show unavailable only without a Browser frame source; retain separate private publication diagnostics and do not claim compositor FPS.
- Document baseline/candidate budgets, sampling uncertainty, text fidelity, ceilings and the specific host API improvement needed if presentation throughput or observation remains limited.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `browser-tabs`: measured throughput, motion-adaptive capture and settled High fidelity; existing ownership, geometry, bounded storage and input guarantees remain.

## Impact

Frame pipeline only: `src/services/browser/{capture,config,frames,transport,service}.cjs`, `src/plugins/browser/mod/{fps,main}.js` frame handling, focused tests/native proof tooling and Browser performance documentation. No new production dependency is assumed. The runtime FPS source is separate from the concurrent menu/status-bar placement work; browser executable launch and containment remain owned by browser-headed. No menu, blank-page copy, launch policy, stealth/spoofing, personal browsing data, Herdr binary or native renderer changes.

Implementation was approved with one correction: default Quality belongs exclusively to browser-menu-polish (PR 171). New baseline measurements precede optimization; historical measurements remain context, not a new experiment or a proven ceiling.
