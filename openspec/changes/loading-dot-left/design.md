# Design

## Context

See proposal.md for the requested correction. `panel-kit.panelMessage` currently places the label first and a status dot in a trailing 24px slot. Its leading widths describe content icon/disclosure slots, preserving Files' filename anchor. Git delegates to this component but supplies its own cold indicator. PR 160's tests and native alignment probe assert label x/y/height equality with the header.

`settings-kit.workingStatus` supplies the actual reference: `U.statusSize = 7`, label padding `U.statusSize + 4`, working colour and `ui.spinner`'s 1100ms ease-in-out opacity cycle from 0.25 to 1. Its fixed badge is 20px high with the dot centred. Sidebar labels must retain their current font size and line box instead of adopting the badge's 11.5px typography.

## Goals / Non-Goals

**Goals:** Use one shared dot-first presentation for sidebar consumers, with reference-derived geometry and native proof. Preserve Files' existing content-prefix widths and all vertical geometry.

**Non-Goals:** No gutter-hanging dot, trailing dot, read-policy changes, warm-line redesign, native rebuild, live-host deployment or terminal creation. Do not retain the original brief's superseded label-x equality; the label intentionally moves right by dot plus gap.

## Decisions

1. Extract a minimal shared inline working-status primitive or geometry contract in `src/ui/ui.js`, used by Plugins Checking and `panelMessage`. This avoids importing Settings into panel-kit (settings-kit already imports panel-kit) and prevents duplicated 4px gap values. Keep caller typography, row sizing and reduced-motion behavior explicit.
2. Start the dot at the current Loading label anchor, after content-prefix slots. Render dot then label with a 4px gap; retain the label's existing line height, vertical centring and row height. Delete the trailing status slot rather than positioning the dot outside the content row.
3. Git's cold indicator must use the same reference pulse, replacing its cold-specific cadence where necessary. Its warm line remains 2400ms with existing entrance/exit policy. Preserve static reduced-motion states and caller-provided indicator handling.
4. Replace obsolete label-x assertions with dot-x equals replacement-text-x. Retain independent label y/height, font size, row height and Files base-relative first-filename assertions. Assert dot-before-label order, 7px diameter, 4px gap, working colour, pulse parity and absence of trailing structure.
5. Search all consumers/mocks before editing fixtures, explicitly including `empty-state`, `fleet-git`, `git-rate-quiet`, `sidebar-loading-anchor`, `git-loading-line`, `files-refresh-policy` and the native loading probe. Use `node scripts/test-ci.mjs --list --windows` to identify affected CI entries, build packaged output freshly, and run only that selected affected scope locally before push. Never run the full suite.
6. Extend the opt-in disposable native proof for ordinary/coordinator Git and Files, both Loading and loaded, at 100% and 130%. Capture current-main and changed-source boxes; require unchanged loaded anchor and Loading label y/height/row height, dot x equal to the loaded text anchor, and the intended label x increment of 11 logical pixels (scaled at zoom). Include a side-by-side Plugins Checking/Loading crop and measurement receipt. The existing native probe's label-x assertion must change, not be removed without a replacement.

## Risks / Trade-offs

- Fixture drift after child-order changes → search every loading-tree mock and run all affected source/packaged CI entries, not just the geometry test.
- Git's previous 2400ms cold pulse conflicts with Checking parity → update the explicit cold-animation spec and tests; preserve the warm line's cadence and lifecycle assertions.
- Native zoom rounding → compare native boxes within host precision and record exact measured coordinates, alongside deterministic logical-layout assertions.
- The label intentionally moves right → report it as accepted behavior, never claim unchanged label x. No gutter-gap exception is necessary.
- Disposable process leaks → retain finally cleanup and verify every started app/server stopped before reporting or `crew done`.

## Migration Plan

No durable state migration. Source build packages shared changes into each consuming mod; disposable proof uses isolated output under the crew task folder. Update README/testing descriptions of the trailing-dot contract. Rollback is a source revert and rebuild, not editing installed files.
