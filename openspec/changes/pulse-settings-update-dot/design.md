# Design

## Context

`footerIcon` in `src/features/workspace-chrome/main.js` already places a six-pixel `t.accent` circle two pixels from the top and right. App readiness, confirmed Custom availability or a pending connected plugin update lights it. Core readiness alone only contributes to Updates navigation. The footer reads state; it does not own polling.

## Goals / Non-Goals

Change only the expanded Settings gear’s feedback. Preserve the click and drag target, other markers, check cadence, ownership and update actions. Do not store a separate busy flag, infer work from button text or add timers to the footer.

## Decisions

- Read the same `updates()` snapshot as Settings (`checking`, unmanaged `core.updating`), `customizationUpdateSnapshot()` and `pluginUpdateSnapshot()`. Reuse the Custom row model’s checking and live launch/job decision, exposing that decision if needed rather than copying deadline logic. Use the plugin snapshot’s unexpired scan or running batch. Count active checks including scheduled ones, not status reads, pending retries or recent success feedback.
- Any active source wins over availability. Render one corner dot using `activity(t.accent)` from `src/ui/ui.js`, the native opacity loop behind `statusBulb`, sized to the existing six pixels. The working preset would switch to blue and seven pixels. Keep the existing steady dot when idle and available; otherwise render nothing. Failure creates no marker.
- Exercise the actual mounted footer in `tests/update-markers.test.mjs` with simulated host and shared-state changes. Assert geometry, color, native loop presence and removal, unchanged other surfaces and no footer polling. Preserve existing availability coverage in `tests/update-row.test.mjs` and footer fixtures.

## Risks / Trade-offs

- The native interface exposes checking and Core updating, not a separate App download flag. Follow reported activity through download/install; never treat `app.updates` (capability) or `app.ready` (waiting for restart) as progress.
- Closing Settings or a stale receipt could outlive a runner. Check completion and expiry against the existing controller publications with Settings closed. If a stale active state persists, correct it in the owning update path with a regression test, not a second watcher. Likewise fix any reproduced pulse defect in the shared helper with focused coverage.
- Windowless checks can assert the native animation parameters, not rendered pixels. No live update, display window or deployment is needed.
