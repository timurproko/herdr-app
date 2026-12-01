# Tasks

## 1. Agents matches Spaces section-top spacing in expanded and compact sidebars

- [ ] 1.1 Capture the current source baseline with the production Custom layout in an isolated real App at 100% and 130%, expanded and compact; retain screenshots and section-boundary measurements in the crew task folder and stop all disposable App/Core processes.
- [ ] 1.2 Apply the minimal Agents section-top correction using existing shared spacing; add complete-renderer geometry coverage comparing Spaces and Agents boundaries, title/control centres and unchanged rows, then run that targeted fixture and `node --experimental-vm-modules tests/header-trailing-column.test.mjs`.
- [ ] 1.3 Update the obsolete Agents-padding note in `docs/TESTING.md`; capture and inspect paired native after screenshots at both zooms/states, recording measurements and successful disposable App/Core shutdown.

## 2. Shared inline role actions fit comfortably inside menu rows

- [ ] 2.1 Reduce all shared role-action height constraints, horizontal padding and text size in `src/ui/ui.js`, initially to 20px/6px/11px; extend `tests/menu-inline-action.test.mjs` to assert reduced sizing with retained hover/focus, disabled state, Tab target and isolated activation.
- [ ] 2.2 Build customization packages and run `node --experimental-vm-modules tests/menu-inline-action.test.mjs`, `node --experimental-vm-modules tests/space-start.test.mjs` and the built + menu panel/shell targeted fixtures; ensure callers share the same dimensions and retain row/popup geometry.
- [ ] 2.3 Update relevant UI/testing documentation and capture paired real-App + menu hover/button-hover/keyboard-focus screenshots at 100% and 130%, plus the shared Start-page action; inspect fit and record disposable App/Core shutdown.

## 3. Component update progress names the component and active remote machine

- [ ] 3.1 Locate and cite native Herdr's exact local/remote update message and machine-display-name resolution in reviewed or installed source; inventory existing component progress surfaces and add a single shared formatting path covered by exact local/remote text assertions without creating notifications.
- [ ] 3.2 Present herdr-plugins progress with the batch's captured active execution machine throughout preflight/action/recheck; extend plugin-update row/controller fixtures for sequential local/remote transitions, differing Settings selection, stale callbacks and unchanged failure/single-flight guards.
- [ ] 3.3 Present herdr-custom progress through the same formatter, propagating optional run-scoped active-machine metadata through existing worker receipts/projection only where necessary; extend update row/runner fixtures for legacy receipts, reload, peer transitions, different-run rejection and preserved target/unknown-outcome safety.
- [ ] 3.4 Run only affected update suites, including `node --experimental-vm-modules tests/plugin-update-row.test.mjs`, `node --experimental-vm-modules tests/plugin-updates.test.mjs`, `node --experimental-vm-modules tests/update-row.test.mjs` and any runner/receipt fixture changed by active-machine propagation; update affected wording assertions and documentation without weakening safety coverage.
- [ ] 3.5 Capture and inspect paired real-App Settings screenshots for local and remote herdr-plugins/herdr-custom progress, and any already-existing corner progress surface, using synthetic state without installing tools or contacting peers; record cleanup receipts and keep all proof outside the checkout in the crew task folder.
