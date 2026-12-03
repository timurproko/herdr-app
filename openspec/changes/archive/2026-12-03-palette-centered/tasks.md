# Tasks

## 1. Palette and Jump follow native modal placement with stable full-height filtering

- [x] 1.1 Replace palette's full-window top-offset positioner with ordinary native dialog sizing; verify focused UI assertions retain 620px width, 410px outer height, the available-space 85% height cap and unchanged bounds for full, short, empty and cleared searches.
- [x] 1.2 Preserve inner capture dismissal, consumed outside presses, focused input and Escape/toggle behavior; verify owned-palette UI and packaged picker-labels regressions, retaining Jump's native declaration and fixed viewport unless a demonstrated mismatch needs correction.
- [x] 1.3 Update guarded palette metadata recognition for the new native-sized declaration while retaining prior owned popup/dialog upgrade and rollback recognition; verify targeted installation/review, persistence and rollback tests still reject malformed or modal declarations.
- [x] 1.4 Re-search overlay/modal module mocks and update affected strict fixture loaders if imports change; run the applicable documented palette/modal entries from ciTestPlan('win32') with VM flags, packaged/source cwd and disposable temporary isolation, recording commands/results without running the full suite.
- [x] 1.5 Update README and testing guidance to describe native placement and the fixed full-height filtering choice; verify obsolete 60px placement claims no longer describe the current palette.

## 2. Disposable native fixture records four-surface placement and filter stability across zooms

- [x] 2.1 Extend the existing settings-palette native runner to capture palette, Jump, Settings and Usage plus short/empty/cleared searches, center lines, native surface/client bounds and separate app zoom/OS DPI; verify the focused fixture's geometry assertions distinguish a host bias from midpoint centering.
- [x] 2.2 Run before/after disposable-host captures at 100% and 130% against the pre-change baseline; verify and report the exact native vertical rule, palette/Jump agreement using their own dimensions, stable filtering bounds, retained native dimming and trigger/outside/Escape behavior.
- [x] 2.3 Exercise a constrained-height window and verify the 85% palette cap, accessible search header and scrollable results; keep screenshots/receipts under the crew task folder and verify shutdown receipts show every started app/server stopped.
- [x] 2.4 Document the measured vertical rule, actual Jump findings and reproducible native commands in docs/TESTING.md; verify the revised native runner's affected CI-plan entries locally and record all results and any remaining gaps in the task report.
