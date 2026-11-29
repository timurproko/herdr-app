# Tasks

## 1. Reset choices show readable known and unknown type labels without changing consent identity

- [x] 1.1 Add the choice-label formatter in the Usage model projection: Included overage reset for the observed raw name, established known labels, and underscore-free sentence-case unknown fallback; model tests assert outputs, missing-name handling and unchanged selection keys.
- [x] 1.2 Keep provider reports, resetTypes facts and applicability unchanged; focused model/automatic-reset fixtures prove no new type, selection or eligible spend is inferred by formatting.

## 2. Provider accounts and native reset checkboxes use the standard nested Settings hierarchy

- [x] 2.1 Update the generic checkbox-group renderer to nest accounts one shared Settings inset beneath providers and checkboxes one further inset; tree/style assertions cover multiple Claude and Codex accounts and duplicate credits of one type.
- [x] 2.2 Retain native checkbox on_change and captured-machine, plugin-enabled and inventory guards; focused Usage renderer fixtures cover unchanged selections and rejected stale callbacks, and docs/PLUGIN-UI.md describes the generic nesting.

## 3. Automatic reset owns one accessible expandable row with preserved machine-local behavior

- [x] 3.1 Compose the enabled field's existing switch and shared trailing chevron into one collapsible Automatic reset header, remove the separate Resets row and interior separator, and preserve ordinary surrounding Settings row spacing; real-helper renderer tests assert off, on/collapsed and on/expanded trees and shared slot use without new alignment constants.
- [x] 3.2 Preserve page/field/machine fold memory, enable-to-unfold behavior, default-off consent and saved selections; renderer tests exercise rerenders, machine changes, disable/re-enable and obsolete disclosure callbacks without submitting resets.
- [x] 3.3 Keep switch activation separate from disclosure pointer/Enter/Space activation and retain focus, accessible names and visible-state disclosure semantics; event tests cover each path and confirm folding cannot change consent.
- [x] 3.4 Update the Usage README and generic declaration documentation for the single expandable block; targeted Usage/plugin contract commands pass with PR #111 fixtures intact, and any disposable native fixture inspection or remaining visual/accessibility gap is explicitly reported.
