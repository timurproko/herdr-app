# Proposal

## Why

Browser scrollbar, slider and selection drags stop tracking as soon as the pointer crosses the streamed image edge; the person also reports jumpy scrollbar tracking inside the image. Held movement currently shares hover's off-content sentinel/drop behavior, although the host offers window-wide move and release observation.

## What Changes

- Retain each admitted page gesture until its matching release or existing explicit cleanup, forwarding window-delivered movement using the gesture's CSS coordinate mapping, clamped independently at each page edge.
- Keep held movement ordered and latest-only under backpressure, preserve the final position before release, and reject stale gesture/viewport work without duplicating wheel input.
- Preserve outside-click rejection and unpressed hover cleanup; add the captured-drag exception to the geometry contract.
- Document the exact host limitation: public window mouse observers are passive, not exclusive pointer capture. They cannot suppress unrelated Herdr hover/click handlers or guarantee OS-global delivery outside the window. No native patch or modal-overlay workaround is proposed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `browser-tabs`: captured-drag geometry, bounded ordered held movement, correct release cleanup and truthful host-capture limits.

## Impact

Primary code targets are `src/plugins/browser/mod/main.js` input methods and `src/plugins/browser/mod/input.js` coordinate mapping. Extend targeted pointer/cleanup/geometry regressions and the opt-in disposable input proof; update `docs/BROWSER.md` and `docs/TESTING.md`. Retain the existing service pointer bounds, release reservations and independent ACK lane; a page-scoped layout-metrics read once per press distinguishes the content edge from its scrollbar gutter. Coordinate overlapping `main.js` work with browser-30fps; frame publication, Browser menu and headed launch remain owned by their other tasks. This is a plan only; implementation awaits approval.
