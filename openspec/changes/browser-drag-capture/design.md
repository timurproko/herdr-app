# Design

## Context

See proposal.md for motivation. `main.js` already registers `on_window_mouse_move` and `on_window_mouse_up` on `browser-page`; replacing them with element-only handlers would regress release delivery. `move()` currently maps the first outside point to hover's `(-1,-1)` and drops subsequent outside points through `pointerInside`, including when `pressed` is set. That is a confirmed code-path defect, not yet native proof of every reported jump.

`flushMove()` has one active promise and one latest pending event, but maps the event only at dispatch using the then-current frame. `release()` discards pending motion. There is no gesture identity on pending movement. The FIFO already reserves a single-use release slot and keeps ACK/title/display control independent. The service dispatches one root-widget mouse event, scales through `viewScale`, validates coordinates to +/-8192 and does not synthesize wheel events for a drag. Cursor reads and capture-mode updates are asynchronous rather than awaited prerequisites of mouse dispatch. No duplicate child-iframe dispatch or explicit frame-publication wait was found in the inspected mouse operation.

Host audit: the generated App 0.1.18 SDK describes window moves/up as passive observers; `with_window_mouse` in the read-only host materialization source uses `window.observe_mouse_event` and element-relative positions from painted bounds. No public exclusive capture/release API is exposed. Calling `stop_propagation()` from a passive observer cannot be treated as exclusive capture. The host's QuickJS `dispatch_mouse_move` omits `pressed_button` when none is held; both omission and null must trigger re-entry cleanup.

## Goals / Non-Goals

**Goals:** Fix gesture continuity and stale/final move ordering using existing supported delivery; establish input correctness separately from presentation coherence. Keep code localized to Browser input and its tests.

**Non-Goals:** Native Rust/GPUI changes, global hooks, terminal injection, modal overlays that steal window focus, exclusive suppression of unrelated native controls, changes to frame pacing/publication, menu appearance, headed launch, new preferences or protocol expansion.

## Decisions

### Use passive window delivery honestly

Retain current window-wide handlers. An admitted page gesture bypasses hover-leave filtering; outside presses remain rejected. Do not release simply because the pointer leaves the image. Finish on matching window up, existing resize/focus-loss/retirement cleanup, or a later trustworthy no-button observation. The best-supported behavior continues while the host delivers window events and resumes on re-entry if still held.

Exclusive hover/click suppression is an unmet part of the desired native-browser behavior on this host. Document it explicitly; do not pretend passive callbacks provide it. A full-window modal would change unrelated focus/topology and still would not be OS pointer capture, so it is rejected. Adding native capture requires a separately authorized host change.

### Bind coordinates and pending motion to the admitted gesture

Keep ordinary `toPage` rejection for hover, wheel and presses. Add a dedicated held-coordinate path using a copy of the press's mapping and viewport generation. Snapshot CSS positions on event receipt instead of retaining a raw event for remapping through a later frame. Clamp each axis independently to the page's interior edge (zero through viewport dimension minus one CSS pixel). This retains movement along an edge without changing both axes to a synthetic corner or hover's sentinel. Apply the same mapping to the matching physical release; keep the off-content sentinel only for explicit cleanup without a usable point. Resize already releases before changing generation and remains authoritative.

The service additionally reads `Page.getLayoutMetrics` once per press to distinguish the CSS content edge from the native scrollbar gutter. Text/slider gestures clamp before that gutter, while presses in a scrollbar retain the full widget bounds. This internal page-scoped read changes no protocol, starts no per-move query and allows only one unresolved query per page with a 200 ms budget before falling back to widget clamping if metrics are unavailable or slow; explicit off-content cleanup remains off-content. The initial raw beyond-widget approach was rejected after real Edge CDP proof: leaving the widget cleared the selected text even though input ordering was correct. The coordinator approved edge-clamping instead. This preserves selection and monotonic scrollbar tracking without enlarging the service API; distance beyond an edge is intentionally not represented.

### One active plus one latest, with a final ordered barrier

Attach a gesture token/sequence and generation to move demand. Preserve arrival order, replace only the pending point and invalidate old demand on gesture replacement or cleanup. Seal the latest valid held point before its matching release; use bounded cleanup headroom without consuming the release's single-use reservation, creating a second ordinary-input flight or adding automatic action retries. Keep callbacks from an earlier flight from restarting an old gesture. Avoid immediate retry loops at saturation; any pending-admission wake must be tied to existing queue settlement and recheck gesture identity.

Tests must hold move replies, inject many monotonic points including repeated outside positions, stop, and then release. Assert bounded pending work, monotonic wire coordinates, final-position ordering, one release, and no movement after release. Include rapid successive gestures and frame changes with unchanged viewport. Preserve existing independent ACK behavior. Held movement never manufactures wheel deltas.

### Separate input and visual evidence

Extend existing CI-plan entries: `browser-pointer`, `browser-input-cleanup`, `browser-geometry`, `browser-responsiveness` and any other directly affected input test. Add real Chromium proof of slider/selection/scrollbar movement and settling under a held dispatch. For native Herdr proof, coordinate the foreground turn with browser-headed and browser-30fps, then use an owned disposable host/fixture at 100% and 130% app zoom. Record pointer coordinates, CDP/page events and scroll offsets separately from visible screenshot samples. If the wire is ordered but the streamed image rewinds, hand that evidence to browser-30fps instead of retuning its publication path here.

## Risks / Trade-offs

- Passive observers cannot prevent other Herdr hover/click handlers or guarantee OS-global delivery -> expose this limitation in docs/report; no unsupported capture claim.
- No-button state is omitted in the audited host serialization -> treat omission/null as release cleanup and explicitly label held synthetic test events.
- Slow move responses and release saturation can lose the final point -> retain one scoped pending point and an ordered bounded final barrier, preserving release admission.
- Page geometry can change during a gesture -> snapshot press mapping and retire on resize/generation changes; never remap old motion through a replacement frame.
- The observed inside-image jump may also contain presentation reordering -> establish page scroll/input monotonicity and separately report native sample ordering with browser-30fps.
- Concurrent Browser work touches the same entrypoint -> t1vc confirmed its ownership is FrameLayer/present/frame-stack/FPS semantics, not input.js or mouse/release handlers; keep diffs disjoint.

## Migration Plan

No durable data migration or companion protocol change. A compatible already-running worker is not forcibly replaced: after deployment, close all Browser tabs, allow up to 45 seconds for owned cleanup, and reopen to load the new companion content-edge clamp. Document this without a desktop restart or profile deletion. After approval, implement through the existing guarded customization build/deploy path. Run only affected CI-plan entries and opt-in disposable input proof; stop every owned app/browser/server before reporting. Reverting the narrow input changes restores the previous behavior without changing private browser profiles or other tasks' output.
