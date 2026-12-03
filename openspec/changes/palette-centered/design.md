# Design

## Context

See proposal.md for motivation. `custom-palette` currently declares a native frameless dialog with width/height `1`, producing a full-window transparent body. Its render tree independently positions a 620×410 surface at `top(60)` inside an 85%-height container. The inner surface owns capture-phase outside dismissal. The installation policy recognizes this exact metadata shape, plus the older top popup.

Settings opens a frameless native dialog with width 900 and renders a definite 620px-height surface. Usage opens a native dialog with width 680 and height 560. Jump's metadata already declares a native 640×443 dialog; its renderer reserves a definite `320 + DIALOG_SCROLL.inset` list viewport independently of result count. None of those regular surfaces adds the palette's top-offset wrapper. The public SDK describes dialog placement as centered; the exact native vertical formula has not yet been measured, so this plan does not equate that description with an independently implemented 50% calculation.

The existing opt-in `tests/features/settings-palette-native.mjs` supports isolated before/after homes, production triggers, 100%/130% zoom, verified App bytes, native bounds and shutdown receipts. It currently asserts the old palette geometry and does not provide the requested four-surface filtered-result center-line matrix.

## Goals / Non-Goals

**Goals:** Delegate placement to the existing native dialog mechanism, preserve the search surface's own geometry and behavior, and document measured native vertical behavior rather than approximating it.

**Non-Goals:** Redesign results, change command routing/history, resize regular dialogs, change global overlay behavior, edit native frames/binaries, deploy into the person's home or interact with running terminals.

## Decisions

### Use ordinary native dialog sizing, not another positioning calculation

Give the palette an ordinary frameless native dialog declaration with its own dimensions and render the actual surface as the dialog body. Remove its full-window wrapper and 60px offset. Use the same host placement that positions Settings, Usage and Jump, thereby inheriting any host vertical bias exactly. Retain the existing 85% height limit against window availability and keep the search header/results scroll behavior when constrained. Check the installed public declarations and disposable host's resolved geometry when implementing the cap; do not assume percentage heights resolve against the same parent after removing the wrapper.

A full-window flex center wrapper is rejected because it duplicates the native placement rule and can diverge from a biased native rule. A measured hardcoded top offset or viewport formula is rejected for the same reason.

Update palette-policy metadata recognition narrowly for the new native-sized declaration. Preserve recognition of earlier owned dialog/popup shapes for upgrade/rollback, keep malformed/modal declarations refused, and keep public capability gating unchanged.

### Center the full-height surface, never the filtered list

Retain the 620px width and 410px outer height, including 1px borders around the 408px body, unless constrained by available space. Filtering to one or zero results must not change outer bounds. Retain Jump's fixed list viewport and current native metadata unless native measurement demonstrates a mismatch. Do not introduce a content-sized search dialog.

### Preserve the existing interaction owner

Keep outside-press capture and propagation consumption on the actual inner surface. Do not move handlers onto a full-window background, add a painted scrim, introduce shared visibility state or debounce triggers. Preserve repeat shortcut/button toggles, Escape, inside-search clicks, focus restoration and native backdrop dimming. Native modal resizing must not cause the installation self-check to reject its own payload.

### Extend existing focused proof, not a second application harness

Extend the isolated native runner to capture palette, Jump, Settings and Usage before and after at both zooms in the same viewport. Record app zoom separately from OS DPI, window/client bounds, each surface's outer bounds and center lines. Determine whether native placement is geometrically centered or vertically biased, state the actual formula/deltas, and assert palette/Jump follow it using their own heights rather than comparing absolute tops of differently sized dialogs. Include filtered short/empty lists and query clearing; assert stable bounds for each search surface. Compare native backdrop samples and re-run trigger/outside/Escape checks. Store screenshots and receipts in the crew task folder; always stop only processes started by the harness in finally and record shutdown.

Keep VM loaders strict. The initial fixture search found modal/overlay mocks in `tests/owned-palette-ui.test.mjs`, `tests/regression/feedback.test.mjs`, `tests/regression/modal-layout.test.mjs`, `tests/regression/picker-labels.test.mjs` and Settings/Usage support loaders. Prefer no new shared UI import; if one is needed, update every affected loader explicitly instead of adding permissive mock fallbacks.

## Risks / Trade-offs

- Native centering can differ from a simple midpoint → Use the native mechanism and measured per-surface placement rule; do not infer a rule from screenshots alone.
- Percentage caps can resolve differently after wrapper removal → Check small-window native bounds, search usability and the retained 85% cap before accepting the change.
- Metadata changes can trigger capability refusal or break rollback → Exercise owned-palette installation/review/persistence/rollback fixtures with current and previous declarations.
- Native outside dismissal could bypass the consumed-press behavior → Retain inner capture handlers and repeat-trigger native receipts at both zooms.
- Fixed-height empty results retain blank space → Intentional trade-off for stable search position, matching the requested full-height anchoring choice.

## Migration Plan

After plan approval, implement through canonical source and build/deploy into disposable homes only. Run affected entries selected from `ciTestPlan('win32')` with CI's VM flag, packaged/source cwd and isolated temporary fixtures, never the complete suite. Start from the documented 21-entry palette/modal slice in docs/TESTING.md and narrow only where dependencies show an entry is unaffected. Add focused geometry assertions and run the four-surface native matrix before the final publication. Update README/testing documentation to replace the old top-offset claim and explain the full-height choice and Jump findings. Publish through the normal delivery branch/draft PR path, without marking ready or merging. Existing guarded deployment/rollback remains the distribution mechanism; no native patch or data migration is introduced.
