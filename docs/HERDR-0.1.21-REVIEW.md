# Herdr 0.1.21 stock baseline review

## Decision

Recorded App 0.1.21 stock coverage in `upstream/baselines/0.1.21.json`, with provenance in
`upstream/baselines/0.1.21.provenance.json`. The bytes come from the public Windows release
archive, whose SHA-256 matches the public feed. Nothing was run: no Herdr host was started,
and the executable was only read.

The evaluator compared LF source bytes with the CRLF installed baselines, so all 73 covered
stock files looked changed. It now compares in the installed form (`installedStockBytes` in
`tools/herdr-upgrade-evaluate.mjs`). CRLF-recorded native originals are compared the same way.

## Immutable evidence

- App 0.1.16 to 0.1.21: [compare](https://github.com/herdrdev/herdr-app/compare/034f8b85f7e6bb71f8ff55cb4a80c548b2578c0f...4e6c8b3b3a146925aeae9069d4c06d328c2c44a1)
- Windows archive `herdr-app-windows-x86_64.tar.gz`: SHA-256 `f3aa46d8…621f1`, as published.
- Executable `herdr-app.exe` in that archive: SHA-256 `28021678…d02b7`. All 73 recorded CRLF
  stock forms are embedded in it.

## Findings

Thirteen covered stock files changed in source between 0.1.16 and 0.1.21: `layouts/main.json`,
`mods/spaces/main.js`, `mods/agents/main.js`, `mods/pane/main.js`, `mods/workspace-chrome/main.js`,
`mods/workspace-chrome/panel-right.svg`, `mods/workspace-status/main.js`, `mods/files/main.js`,
`mods/changes/main.js`, `mods/menu/main.js`, `mods/new-menu/main.js`, `mods/picker/main.js` and
`mods/worktree/main.js`. The other 60 are unchanged in source; only the LF comparison made
them look changed.

- **Native patches: not broken.** The 0.1.21 palette originals (LF and CRLF) and the feedback
  originals (LF and CRLF) match the 0.1.21 source in their recorded forms. The palette's
  0.1.21 rebase (`main-0.1.21.js`) is already in the migration branch.
- **Document adapter and host facade: not affected by these files.** No stock mod is read by
  them. Their review is in [the tab-move App 0.1.21 review](TAB-MOVE-APP-0.1.21-REVIEW.md).
- **Custom layout: breaks a regression assertion, not fixed here.** Stock `layouts/main.json`
  moved the sidebar and work regions into sheet mods (`sheet-side`, `sheet`,
  `sheet-left-margin`, `sheet-right-margin`, `work-bottom`) and added a top-level `options`
  block. `tests/regression/test.mjs` requires the Custom layout to keep the stock node
  topology, so that assertion fails on an installed 0.1.21 host. Fixing it means deciding
  whether the Custom skin follows the sheet structure, then checking it natively. That is a
  product decision, not a patch or adapter repair.
- **`keys.json`: recorded from embedded bytes.** The 0.1.16 value matched neither the LF nor
  the CRLF source form, so it was not carried forward. The installed host check should confirm
  it against the terminal shortcut record.

## Core pin

`tools/contracts/herdr-core-reviewed.json` stays at Core 0.1.22. Its critical-file hashes
transcribe `TAB-MOVE-CORE-0.1.22-REVIEW.md`. The 0.1.23 review records the adapter's findings
but no blob hashes, so there is nothing to transcribe. Moving the pin needs a review that
lists the 0.1.23 critical-file hashes.

## Limits

No native host was run: the native-binary check, continuity and pixel checks are not run.
The baseline verifies embedded bytes, not an installed binary.
