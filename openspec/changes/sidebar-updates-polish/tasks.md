# Tasks

## 1. Agents options hover box has equal clear top and right gaps

- [x] 1.1 Capture current-source Agents three-dots hover screenshots and native panel/button bounds in the production Custom layout at 100%/130%, expanded/compact; record clear top/right gaps outside the divider and stop every disposable App/Core.
- [x] 1.2 Add only Agents header spacing so the options hover box's clear top gap equals its existing right inset; replace equal-Spaces-inset assertions with this equation for expanded/narrow/compact widths and both zooms, preserve row/control sizes and run sidebar-compact-items/header-trailing-column fixtures.
- [x] 1.3 Update the Agents-spacing documentation; capture and inspect paired hovered native after screenshots and bounds at both zooms/states, asserting equal top/right gaps and unchanged Spaces/row/button geometry, with disposable App/Core shutdown receipts.

## 2. Shared inline role actions fit comfortably inside menu rows

- [x] 2.1 Reduce all shared role-action height constraints, horizontal padding and text size in `src/ui/ui.js`, initially to 20px/6px/11px; extend `tests/menu-inline-action.test.mjs` to assert reduced sizing with retained hover/focus, disabled state, Tab target and isolated activation.
- [x] 2.2 Build customization packages and run `node --experimental-vm-modules tests/menu-inline-action.test.mjs`, `node --experimental-vm-modules tests/space-start.test.mjs` and the built + menu panel/shell targeted fixtures; ensure callers share the same dimensions and retain row/popup geometry.
- [x] 2.3 Update relevant UI/testing documentation and capture paired real-App + menu hover/button-hover/keyboard-focus screenshots at 100% and 130%, plus the shared Start-page action; inspect fit and record disposable App/Core shutdown.

## 3. Component update progress names the component and active remote machine

- [x] 3.1 Cite the audited absence of a named native remote-update formatter and use the explicitly approved shared Updating component / Updating component on display-name pattern; cover captured aliases and exact local/remote text without creating notifications.
- [x] 3.2 Present herdr-plugins progress with the batch's captured active execution machine throughout preflight/action/recheck; extend plugin-update row/controller fixtures for sequential local/remote transitions, differing Settings selection, stale callbacks and unchanged failure/single-flight guards.
- [x] 3.3 Present herdr-custom progress through the same formatter, propagating optional run-scoped active-machine metadata through existing worker receipts/projection only where necessary; extend update row/runner fixtures for legacy receipts, reload, peer transitions, different-run rejection and preserved target/unknown-outcome safety.
- [x] 3.4 Run only affected update suites, including `node --experimental-vm-modules tests/plugin-update-row.test.mjs`, `node --experimental-vm-modules tests/plugin-updates.test.mjs`, `node --experimental-vm-modules tests/update-row.test.mjs` and any runner/receipt fixture changed by active-machine propagation; update affected wording assertions and documentation without weakening safety coverage.
- [x] 3.5 Capture and inspect paired real-App Settings screenshots for local and remote herdr-plugins/herdr-custom progress, and any already-existing corner progress surface, using synthetic state without installing tools or contacting peers; record cleanup receipts and keep all proof outside the checkout in the crew task folder.
