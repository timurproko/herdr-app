# Tasks

## 1. Palette triggers toggle one overlay without flicker

- [x] 1.1 Reproduce the status-bar second-click problem with native input in an isolated host and retain baseline frames/event observations showing whether outside dismissal precedes trigger activation.
- [x] 1.2 Implement one supported toggle-intent path for every actual Custom palette opener, preserving shortcut ownership and native fallback; targeted production-module tests must cover both outside-dismissal orderings, independent reopen, Escape/outside dismissal, stale identities and teardown.
- [x] 1.3 Audit all command-palette openers and keep the sidebar search icon's existing tab/space/agent picker destination with the approved repeat-click close/no-flicker behavior; assert both actual destinations, repeated pointer activation and shortcut behavior in focused tests.
- [x] 1.4 Extend an opt-in disposable native fixture and document its targeted invocation; record palette open, repeat-trigger closed, independent reopen and shortcut/outside/Escape results at 100% and 130% without native binaries, credentials, live terminals or production deployment, with confirmed App/Core/server shutdown receipts outside the checkout.

## 2. All Settings trailing controls follow the Plugins reference column

- [x] 2.1 Extract Plugins > VS Code Remote's existing card/widget/chevron relationships into shared Settings metrics and control slots; production render-tree tests must match the plugin switch, nested switches, Reuse/New and section chevrons without changing PR 158's grid.
- [x] 2.2 Route Settings row, nested field and disclosure composition through the same structural page/card rule for switches, segmented controls, dropdowns, buttons and chevrons; targeted tests must cover all eleven pages without per-page margin patches or shortened dividers.
- [x] 2.3 Add 100%/130%, narrow-width and token-mutation geometry cases proving shared widget right edges, inset chevrons, no double card inset and no label/control overlap; run only these focused fixtures and related Usage/Plugins regressions, recording exact commands and results.
- [x] 2.4 Extend opt-in native proof and its testing documentation for baseline/changed Usage, Plugins > VS Code Remote, Look and Spaces at both zooms. Usage frames must contain switches, Used/Remaining and Claude/Codex chevrons together; Plugins must contain nested switches and Reuse/New; Look must contain another segmented control or dropdown. Store paired pictures and bounds outside the checkout and confirm every disposable process stopped before the complete implementation report.

## 3. Shared sidebar Loading text keeps the first-header anchor

- [ ] 3.1 Align the shared loading row's text anchor, baseline, row height and text size with its first header/content row; put the dot in the trailing column and prove Git ordinary/coordinator and Files geometry with targeted production-render tests at 100%/130%.
- [ ] 3.2 Extend disposable native proof and testing documentation with Git loading/loaded before/after screenshots, side-by-side or overlaid text-bound evidence, and confirmed App/Core/server shutdown; preserve existing cold/warm loading lifecycle tests.

## Workflow follow-up

- The plan was approved for implementation, including repeat-click closing for the sidebar's separate picker.
- Publish each implementation outcome and its focused tests in order after approval; tick its tasks and PR outcome as it lands.
- Keep the pull request draft and do not merge. Report the exact published head, targeted results, pictures, shutdown receipts and default-head health without waiting for CI.
