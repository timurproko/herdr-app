# Tasks

The coordinator approved rescoping PR 167 to the eight implemented headless outcomes. The original headed outcome is removed from this change and preserved, with findings and unimplemented integration work, in [the headed Browser follow-up](/docs/planning/browser-headed-follow-up.md), pending the person's choice. Production stays headless with explicit Open in system browser. That rescope was documentation-only; the subsequent blocking navigation/companion-upgrade fixes remain within these eight outcomes. All 26 remaining implementation tasks are complete.

Groups below match the eight PR outcomes in order (original outcome identities 2–9). Implementation landed in original order 3, 6, 7, 8, 9, 2, 4, 5. No favicon, tiled transport, headed helper or native App/Core implementation is included.

## 1. One-click honest system-browser alternative

- [x] 1.1 Add the supported external-open menu/error action with current owned HTTP(S) URL validation and no automatic opening; focused tests cover unsupported schemes, credentials, retired pages and GUI-local remote-space routing.
- [x] 1.2 Document separate cookies/login state and continuing site-refusal limits; capture an actual native explicit external-open action without challenge solving or personal-profile access.

## 2. Quiet startup without loading prose

- [x] 2.1 Remove blue-dot startup text and generic body Loading placeholders at every duration while retaining frames and genuine errors; chrome tests cover blank, fast, slow, failed and retired starts.
- [x] 2.2 Bound startup to the documented deadline with reconnect/requirements feedback; negotiate worker compatibility before acquisition/readiness with explicit profile-preserving old-worker recovery, fractional resize and new Quality regressions; record before/after native startup images and update Browser guidance, with no delayed startup-text threshold.

## 3. Physical-pixel Quality tiers and safe migration

- [x] 3.1 Add bounded current-host-monitor/DPI resolution using supported host bounds and an unambiguous Windows query, coalesced on existing lifecycle changes; tests cover independent windows/moves, ambiguous mapping and generation-safe input. Native proof covers available Windows 200%; physical 125/150% and mixed-DPI moves were unavailable and remain unverified.
- [x] 3.2 Implement Low 0.5x/JPEG60, Medium old-Max-equivalent 1x/JPEG100 and native lossless High; parse actual encoded dimensions and prove geometry, format, 4096-axis, 8 MiB and decoded-memory bounds in targeted tests.
- [x] 3.3 Add bounded generation-guarded up-to-2x-physical PNG Max idle refinement using a stable larger view and capture-cap changes, without screenshot readback, CSS-layout changes or blocking input; cover renewed input/navigation/resize, late refinement, caps and no idle restart loop. Native full-2x fine-line coverage improves; document softer hinting and the fractional-cap limitation.
- [x] 3.4 Migrate authoritative v1 per-tab/remembered choices to v2 once, Max-to-Medium, Low-to-Low and Medium/High-to-Medium, preserving Zoom and unsupported schemas; focused persistence tests cover revisions, stale contexts, missing records and unchanged profile data.
- [x] 3.5 Document the default/migration cost changes, caps and effective scale; deliver native small-text crops against a real browser at available OS/app scales and per-tier byte/capture/published/visible rates and latency, explicitly labeling unavailable scales and filtering evidence.

## 4. Bounded lower-latency input and adaptive capture

- [x] 4.1 Decouple bounded trailing cursor queries from input replies and keep input/ACK independent of frame preparation/refinement; run affected cursor/cleanup/ACK saturation tests, including reserved releases, OOPIFs and viewport transitions.
- [x] 4.2 Coalesce wheel bursts within gesture/modifier/generation barriers into one active and one bounded pending sum; targeted tests cover directions, caps, press/key/navigation ordering and retired gestures.
- [x] 4.3 Add transient 0.75x/JPEG80 wheel/drag capture and 150 ms quiet restoration without changing saved Quality or input geometry; tests cover stale sharpening, continuous animation and capture/backlog bounds.
- [x] 4.4 Compare 50/33/25 ms publication in disposable native animation/article scroll/hover proof; select only a coherent lower cadence, report p50/p95 input-to-visible with sampling uncertainty, blanks/backwards frames and per-stage costs, and retain 50 ms if lowering fails coherence.
- [x] 4.5 Update Browser performance documentation with measured results versus targets and the image-streaming ceiling; explicitly leave tiles/video/native sampling work out of this implementation.

## 5. Standard left-aligned Zoom section

- [x] 5.1 Compose the shared Zoom heading and left-aligned ui.js iconButton controls with insetActionChrome/subtleActionFill and a fixed 44-unit percent slot; chrome/keyboard tests cover alignment, glyphs, hover, boundaries, focus and repeated zoom without dismissal.
- [x] 5.2 Deliver matched before/after native menu captures against the supplied menu and Spaces buttons at several percentages/app zooms; document the non-circular no-magnifier layout and preserve shared menu dismissal behavior.

## 6. Default-off client-wide Show FPS

- [x] 6.1 Add the checked Show FPS row after Quality and v2 global client-local false-by-default preference; persistence tests cover old records, two live tabs, new tabs, restart and cross-view revision races without changing portable preferences.
- [x] 6.2 Remove the slot/spacer entirely when off, restore fixed width when on and stop FPS-only timers when hidden or settled at zero; chrome/timer tests and native captures prove address expansion, right-anchored menu and unchanged digit geometry.
- [x] 6.3 Document the intentional upgrade disappearance and cheap internal per-arrival-only counting; native two-tab/restart proof distinguishes retained safety timers from forbidden hidden-FPS refresh work.

## 7. Shared Git and Browser loading line

- [x] 7.1 Extract Git's current renderer/controller/motion handling into shared packaged UI without copying visuals; targeted Git loading and motion tests plus matched native captures preserve cold feedback, 1-unit track, accent gradients, 2400 ms cadence and fade/arm behavior.
- [x] 7.2 Connect Browser startup and loader-guarded main-frame Page load/stop/failure events to the shared overlay, with a 30-second navigation deadline and no network-idle dependency; service/view tests replay whole real hash/anchor/history/script/SPA event sequences and cover redirects, old/mismatched terminal events, delayed stop verification, subframes, long polling, errors and retirement.
- [x] 7.3 Deliver before/during/after startup and navigation native captures with reduced motion and error recovery; tests prove no idle animation/timer or toolbar/page layout shift, and docs explain the no-text progress contract.

## 8. Safe automatic page titles with user-name precedence

- [x] 8.1 Route owned main-target title changes from existing Target discovery into a sanitized bounded expiring client-local projection; targeted tests cover controls/bidi/length, empty title/hostname, stale sessions and private cleanup/export exclusion.
- [x] 8.2 Open new Browser tabs without explicit names and project automatic titles in the Custom tabs and drag labels only for unnamed unambiguous Browser tabs, using existing ellipsis; tab-label/rename tests prove no automatic Core rename, tab selection or focus changes.
- [x] 8.3 Preserve F2/native/manual and legacy named Browser titles, with cleared name restoring automatic behavior; focused and disposable native tests cover loading fallback, dynamic titles, restored tabs, remote-qualified identities and mixed panes.
- [x] 8.4 Keep the pane header Browser and the globe unchanged; document explicit legacy reset and private shared backing of expiring title facts, with native before/after title proof and no favicon fetch/cache implementation.
