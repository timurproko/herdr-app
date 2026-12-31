# Design

## Context

`src/shared/profiles.js` already matches native icons to executable names for custom profiles. `installedProfiles` returns only CLI IDs and labels, and Crew merges those with additional available harnesses. In Settings, `select` delegates to `optionDropdown`, which currently passes only text to the trigger and to `menuRow` even though the row supports icons.

`model-lists.js` adds `mr(actionInset)` to the wide Coordinator Model field. That reserves a worker pencil and an extra gap. Both the current spec and the layout test require equal Model widths, so they need to change together.

Policy and CLI discovery run independently. When policy returns first, `profileIssue` in `src/plugins/crew/models.js` returns “Checking installed profiles…”. `project` puts this in `warning`; `modelLists` draws it in the blocked color between the cards. `remember` can also cache warning, skipped and next-choice text. The delayed-discovery test currently expects the flash.

## Goals / Non-Goals

Keep these presentation fixes local to Intelligence except for reusable, opt-in dropdown support and the shared icon lookup. Do not add host calls, change CLI identity or compatibility, import launch arguments, alter worker geometry or delay the page until discovery completes.

## Decisions

1. Reuse the executable-based icon lookup from profile composition. Keep the selected machine’s native icon and tint map separate from installation evidence until after merging Crew-only choices. Keep the selected icon in the inert display snapshot and use the shell glyph for a saved CLI outside the options. Use Herdr’s existing program icon renderer and the Profiles shell fallback, not a provider map or assets from Usage. Pass an optional icon factory through `select` to `optionDropdown` so the closed field and each `menuRow` get distinct elements. Keep text-only callers, placeholders, checkmarks, chevrons, focus and truncation unchanged.
2. Remove only the Coordinator Model right margin. Let its flexible width absorb the pencil and its inner gap; keep the shared column gap and the fixed Account, Effort and Profile tracks. Do not change the worker grid or compensate with a new width constant.
3. Separate passive opening feedback from validation. Keep pending snapshots free of prior notices and omit the provisional notice row while initial results are incomplete. Manual Refresh must not insert a checking row either. Use the existing read/discovery states, not a timeout or an invisible spacer. Keep fatal read errors, explicit action feedback and draft safeguards independent. In particular, do not remove the discovery guard from `publish` just to hide a message. Recompute confirmed problems from current-machine results.

## Risks / Trade-offs

- Missing icons, hidden profiles and duplicate commands → exercise the resolver with native, custom and probe-only entries, including Copilot with and without a native icon. Never infer a CLI from its model.
- Regressions in other dropdowns or tight layouts → cover the shared control with and without icons and compare field edges at wide and narrow widths using synthetic UI trees.
- Stale or hidden problems → control both read completion orders and cached re-entry in windowless tests. Assert direct Coordinator-to-Workers adjacency on healthy opening frames and recovery feedback on real failures. Keep unrelated editing available while discovery runs.

## Migration Plan

No data migration or new dependency. Reverting the presentation changes restores the previous layout and messages without changing saved settings.
