# Tasks

Approved for all nine outcomes, including the flagged defaults and migrations. Execution order is 1, 3, 6, 7, 8, 9, 2, 4, 5; group numbers and PR outcome identities stay stable. No favicon or tiled-image implementation is included. Outcome 1 is blocked at the hard Windows containment gate documented in design.md: a real taskbar entry appears before post-creation styling, pre-running polling is racy, and protocol-hidden targets do not render. No production changes have shipped and no box is complete; resolve this pause before continuing.

## 1. Ordinary headed browser with contained owned windows

- [ ] 1.1 Replace headless launch with ordinary installed headed Edge/Chrome, persistent private profile and pipe; add focused launch/domain tests proving no identity/automation suppression or unnecessary permanent CDP enables.
- [ ] 1.2 Package an exact-owner Windows window helper and no-startup-window/initial off-screen target placement with measured scheduling switches; prove two page streams/input, work-area containment and safe creation readiness using disposable native receipts.
- [ ] 1.3 Add ownership/focus/taskbar/Alt-Tab/first-run/sleep/last-tab/crash and GUI-local remote-route regressions; require startup/new-window and full-input native no-flash/no-focus-steal recording before selecting this default.
- [ ] 1.4 Document actual platform support, tested site acceptance/refusal and remaining risks in docs/BROWSER.md; explicitly refuse an unproven containment path rather than silently spawning a visible/headless fallback.

## 2. One-click honest system-browser alternative

- [ ] 2.1 Add the supported external-open menu/error action with current owned HTTP(S) URL validation and no automatic opening; focused tests cover unsupported schemes, credentials, retired pages and GUI-local remote-space routing.
- [ ] 2.2 Document separate cookies/login state and continuing site-refusal limits; capture an actual native explicit external-open action without challenge solving or personal-profile access.

## 3. Quiet startup without loading prose

- [ ] 3.1 Remove blue-dot startup text and generic body Loading placeholders at every duration while retaining frames and genuine errors; chrome tests cover blank, fast, slow, failed and retired starts.
- [ ] 3.2 Bound startup to the documented deadline with reconnect/requirements feedback; record before/after native startup images and update Browser guidance, with no delayed startup-text threshold.

## 4. Physical-pixel Quality tiers and safe migration

- [ ] 4.1 Add bounded current-host-monitor/DPI resolution using supported host bounds and an unambiguous Windows query, coalesced on existing lifecycle changes; tests and disposable mixed-DPI proof cover moves, multiple windows, ambiguous mapping and generation-safe input.
- [ ] 4.2 Implement Low 0.5x/JPEG60, Medium old-Max-equivalent 1x/JPEG100 and native lossless High; parse actual encoded dimensions and prove geometry, format, 4096-axis, 8 MiB and decoded-memory bounds in targeted tests.
- [ ] 4.3 Add one bounded epoch-guarded 2x-physical PNG Max idle refinement without changing CSS layout or blocking input; tests cover renewed motion/navigation/resize, caps and absence of idle screenshot loops, and matched native crops must establish a real High-to-Max improvement.
- [ ] 4.4 Migrate authoritative v1 per-tab/remembered choices to v2 once, Max-to-Medium, Low-to-Low and Medium/High-to-Medium, preserving Zoom and unsupported schemas; focused persistence tests cover revisions, stale contexts, missing records and unchanged profile data.
- [ ] 4.5 Document the default/migration cost changes, caps and effective scale; deliver native small-text crops against a real browser at available OS/app scales and per-tier byte/capture/published/visible rates and latency, explicitly labeling unavailable scales and filtering evidence.

## 5. Bounded lower-latency input and adaptive capture

- [ ] 5.1 Decouple bounded trailing cursor queries from input replies and keep input/ACK independent of frame preparation/refinement; run affected cursor/cleanup/ACK saturation tests, including reserved releases, OOPIFs and viewport transitions.
- [ ] 5.2 Coalesce wheel bursts within gesture/modifier/generation barriers into one active and one bounded pending sum; targeted tests cover directions, caps, press/key/navigation ordering and retired gestures.
- [ ] 5.3 Add transient 0.75x/JPEG80 wheel/drag capture and 150 ms quiet restoration without changing saved Quality or input geometry; tests cover stale sharpening, continuous animation and capture/backlog bounds.
- [ ] 5.4 Compare 50/33/25 ms publication in disposable native animation/article scroll/hover proof; select only a coherent lower cadence, report p50/p95 input-to-visible with sampling uncertainty, blanks/backwards frames and per-stage costs, and retain 50 ms if lowering fails coherence.
- [ ] 5.5 Update Browser performance documentation with measured results versus targets and the image-streaming ceiling; explicitly leave tiles/video/native sampling work out of this implementation.

## 6. Standard left-aligned Zoom section

- [ ] 6.1 Compose the shared Zoom heading and left-aligned ui.js iconButton controls with insetActionChrome/subtleActionFill and a fixed 44-unit percent slot; chrome/keyboard tests cover alignment, glyphs, hover, boundaries, focus and repeated zoom without dismissal.
- [ ] 6.2 Deliver matched before/after native menu captures against the supplied menu and Spaces buttons at several percentages/app zooms; document the non-circular no-magnifier layout and preserve shared menu dismissal behavior.

## 7. Default-off client-wide Show FPS

- [ ] 7.1 Add the checked Show FPS row after Quality and v2 global client-local false-by-default preference; persistence tests cover old records, two live tabs, new tabs, restart and cross-view revision races without changing portable preferences.
- [ ] 7.2 Remove the slot/spacer entirely when off, restore fixed width when on and stop FPS-only timers when hidden or settled at zero; chrome/timer tests and native captures prove address expansion, right-anchored menu and unchanged digit geometry.
- [ ] 7.3 Document the intentional upgrade disappearance and cheap internal per-arrival-only counting; native two-tab/restart proof distinguishes retained safety timers from forbidden hidden-FPS refresh work.

## 8. Shared Git and Browser loading line

- [ ] 8.1 Extract Git's current renderer/controller/motion handling into shared packaged UI without copying visuals; targeted Git loading and motion tests plus matched native captures preserve cold feedback, 1-unit track, accent gradients, 2400 ms cadence and fade/arm behavior.
- [ ] 8.2 Connect Browser startup and loader-guarded main-frame Page load/stop/failure events to the shared overlay, with a 30-second navigation deadline and no network-idle dependency; service/view tests cover redirects, old events, same-document/subframe activity, long polling, errors and retirement.
- [ ] 8.3 Deliver before/during/after startup and navigation native captures with reduced motion and error recovery; tests prove no idle animation/timer or toolbar/page layout shift, and docs explain the no-text progress contract.

## 9. Safe automatic page titles with user-name precedence

- [ ] 9.1 Route owned main-target title changes from existing Target discovery into a sanitized bounded expiring client-local projection; targeted tests cover controls/bidi/length, empty title/hostname, stale sessions and private cleanup/export exclusion.
- [ ] 9.2 Open new Browser tabs without explicit names and project automatic titles in the Custom tabs and drag labels only for unnamed unambiguous Browser tabs, using existing ellipsis; tab-label/rename tests prove no automatic Core rename, tab selection or focus changes.
- [ ] 9.3 Preserve F2/native/manual and legacy named Browser titles, with cleared name restoring automatic behavior; focused and disposable native tests cover loading fallback, dynamic titles, restored tabs, remote-qualified identities and mixed panes.
- [ ] 9.4 Keep the pane header Browser and the globe unchanged; document explicit legacy reset and private shared backing of expiring title facts, with native before/after title proof and no favicon fetch/cache implementation.
