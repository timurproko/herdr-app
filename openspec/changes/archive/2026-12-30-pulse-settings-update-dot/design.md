# Design

## Context

`footerIcon` in `src/features/workspace-chrome/main.js` already places a six-pixel `t.accent` circle two pixels from the top and right. App readiness, confirmed Custom availability or a pending connected plugin update lights it. Core readiness alone only contributes to Updates navigation. The footer reads state; it does not own polling.

## Goals / Non-Goals

Give the expanded Settings gear and collapsed More trigger identical feedback while Settings is visible in the footer. Preserve click and drag targets, menu and navigation markers, check cadence, ownership and update actions. Do not store a separate busy flag, infer work from button text or add timers to the footer.

## Decisions

- Read the native `updates()` snapshot, Custom launch/job decision shared with the row, and plugin snapshot with its existing expiry rules. Count unmanaged Core updates, live Custom launches/jobs and running plugin batches even after Settings closes.
- Qualify checking with the existing explicit Check now request and Settings window witness. Retire that attribution on close or expiry so a stale checking flag cannot animate. Scheduled checks, plugin discovery, status reads, pending retries and recent success feedback stay quiet.
- Any active source wins over availability. Render one corner dot using `activity(t.accent)` from `src/ui/ui.js`, the native opacity loop behind `statusBulb`, sized to the existing six pixels. The working preset would switch to blue and seven pixels. Keep the existing steady dot when idle and available; otherwise render nothing. Failure creates no marker.
- Exercise the actual mounted footer in `tests/update-markers.test.mjs` with simulated host and shared-state changes. Assert geometry, color, native loop presence and removal, both footer widths and unchanged menu/navigation markers and no footer polling. Preserve existing availability coverage in `tests/update-row.test.mjs` and footer fixtures.

## Risks / Trade-offs

- The native interface exposes checking and Core updating, not a separate App download flag. Use native checking for explicit checks and Core updating for installations; an unreported App download cannot be distinguished from idle. Never guess from readiness: never treat `app.updates` (capability) or `app.ready` (waiting for restart) as progress.
- Closing Settings or a stale receipt could outlive a runner. Check completion and expiry against the existing controller publications with Settings closed. If a stale active state persists, correct it in the owning update path with a regression test, not a second watcher. Likewise fix any reproduced pulse defect in the shared helper with focused coverage.
- Windowless checks can assert the native animation parameters, not rendered pixels. No live update, display window or deployment is needed.
