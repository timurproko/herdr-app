# Tasks

## 1. Browser drags retain bounded ordered movement and matching releases across image edges, with documented host-capture limits

- [ ] 1.1 Add gesture-scoped bounded CSS mapping in Browser input while preserving outside-press and unpressed-hover rejection; extend `tests/browser-geometry.test.mjs` for all edges, letterboxing, app/page scales and resize cleanup, and run that CI-plan entry.
- [ ] 1.2 Route every window-delivered held point through the admitted gesture without hover-leave filtering; verify `tests/browser-pointer.test.mjs` covers repeated outside moves, held re-entry, both supported buttons, matching outside release and trustworthy no-button cleanup after auditing host serialization.
- [ ] 1.3 Bind one active and one latest pending held point to gesture/generation identity, and seal the final point before release without losing its reserved admission; extend and run pointer/cleanup CI-plan entries with held replies, monotonic bursts, saturation, rapid gestures, frame replacement and no stale motion after release.
- [ ] 1.4 Keep drag dispatch independent of publication/cursor work with no synthesized wheel events; run the affected `tests/browser-responsiveness.test.mjs` entry and any directly affected ACK/cursor regression, asserting bounded queue progress.
- [ ] 1.5 Extend the opt-in disposable input proof to inspect real Chromium slider, selection and scrollbar tracking, final settling and cleanup; coordinate a native foreground turn with browser-headed and browser-30fps for 100%/130% host trials, distinguish wire/page monotonicity from image presentation ordering, and stop all owned apps/browsers/servers with receipts.
- [ ] 1.6 Update `docs/BROWSER.md` and `docs/TESTING.md` with the supported continuation/release behavior, passive observer limits and targeted commands; ensure the report explicitly records the unmet exclusive-hover/click suppression and outside-window guarantee rather than claiming native capture.
