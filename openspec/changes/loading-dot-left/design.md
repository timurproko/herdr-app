# Design

## Context

See proposal.md for the requested correction. `panel-kit.panelMessage` currently places the label first and a status dot in a trailing 24px slot. Its leading widths describe content icon/disclosure slots, preserving Files' filename anchor. Git delegates to this component but supplies its own cold indicator. PR 160's tests and native alignment probe assert label x/y/height equality with the header.

`settings-kit.workingStatus` supplies the actual reference: `U.statusSize = 7`, label padding `U.statusSize + 4`, working colour and `ui.spinner`'s 1100ms ease-in-out opacity cycle from 0.25 to 1. Its fixed badge is 20px high with the dot centred. Sidebar labels must retain their current font size and line box instead of adopting the badge's 11.5px typography.

## Goals / Non-Goals

**Goals:** Use one shared dot-first presentation for sidebar consumers, with reference-derived geometry and native proof. Preserve Files' existing content-prefix widths and loaded-row geometry; correct its Loading line box to the real filename geometry.

**Non-Goals:** No gutter-hanging dot, trailing dot, read-policy changes, warm-line redesign, native rebuild, live-host deployment or terminal creation. Do not retain the original brief's superseded label-x equality; the label intentionally moves right by dot plus gap.

## Decisions

1. Extract a minimal shared inline working-status primitive or geometry contract in `src/ui/ui.js`, used by Plugins Checking and `panelMessage`. This avoids importing Settings into panel-kit (settings-kit already imports panel-kit) and prevents duplicated 4px gap values. Keep caller typography, row sizing and reduced-motion behavior explicit.
2. Start the dot at the current Loading label anchor, after content-prefix slots. Render dot then label with a 4px gap. Callers pass their replacement row's line height into the generic builder: Git shares its 19.5px header token; Files shares its native 21px filename token with its row renderer. Preserve vertical centring and row height. Delete the trailing status slot rather than positioning the dot outside the content row.
3. Git's cold indicator must use the same reference pulse, replacing its cold-specific cadence where necessary. Its warm line remains 2400ms with existing entrance/exit policy. Preserve static reduced-motion states and caller-provided indicator handling.
4. Replace obsolete label-x assertions with dot-x equals replacement-text-x. Retain independent label y/height, font size, row height and Files base-relative first-filename assertions. Assert dot-before-label order, 7px diameter, 4px gap, working colour, pulse parity and absence of trailing structure.
5. Search all consumers/mocks before editing fixtures, explicitly including `empty-state`, `fleet-git`, `git-rate-quiet`, `sidebar-loading-anchor`, `git-loading-line`, `files-refresh-policy` and the native loading probe. Use `node scripts/test-ci.mjs --list --windows` to identify affected CI entries, build packaged output freshly, and run only that selected affected scope locally before push. Never run the full suite.
6. Extend the opt-in disposable native proof for ordinary/coordinator Git and Files, both Loading and loaded, at 100% and 130%. Capture current-main and changed-source boxes; require unchanged loaded anchor, Loading label y/height equal to the real replacement label, unchanged row height, dot x equal to the loaded text anchor, and the intended label x increment of 11 logical pixels (scaled at zoom). Include a side-by-side Plugins Checking/Loading crop and measurement receipt. The existing native probe's label-x assertion must change, not be removed without a replacement.

## Risks / Trade-offs

- Fixture drift after child-order changes → search every loading-tree mock and run all affected source/packaged CI entries, not just the geometry test.
- Git's previous 2400ms cold pulse conflicts with Checking parity → update the explicit cold-animation spec and tests; preserve the warm line's cadence and lifecycle assertions.
- Native zoom rounding → compare native boxes within host precision and record exact measured coordinates, alongside deterministic logical-layout assertions.
- Native proof exposed Files' inherited 21px filename line box versus PR 160's fixed 19.5px Loading box. The person approved correcting Loading to match the real filename (100% y72.5/height21 instead of y73/height19.5). Tests must retain an independent 21px oracle so shared synthetic defaults cannot hide this mismatch. Git remains unchanged.
- Checking's measured label container includes left padding → compare its content anchor, derived from the production inset, not the container x.
- The label intentionally moves right → report it as accepted behavior, never claim unchanged label x. No gutter-gap exception is necessary.
- Disposable process leaks → retain finally cleanup and verify every started app/server stopped before reporting or `crew done`.

## Approved second outcome: repository display casing

The person added this outcome to the same PR. `aggregate.parsePullLink` and `agent-links.repositoryName` normalize repository strings to lowercase; those strings currently reach `repositoryNameLabel`. Keep those internal identities unchanged. Retain a separate display name from existing GitHub `nameWithOwner`/PR repository facts, with the original remote/PR URL casing as fallback. Header labels and their overflow tooltips must use display text while disclosure, IDs, cached measurement scope, read routes, pin identity and cache joins keep normalized keys. Cover Open and Closed, ordinary and coordinator modes, held-source labels and other printed repository names without an additional read. Mixed-case fixtures must show one deduplicated repository with canonical labels, and disposable proof must include a canonical-cased header screenshot.

Existing page/target GraphQL requests now include `nameWithOwner`; normalized PR facts carry `repositoryName` separately from `repo` projection keys. Ordinary repo discovery also retains `displayName`, and All page records retain the canonical name for header-only folded tabs. A frame-local display map combines those facts with original link URLs. It changes labels, notices, enrollment captions and accessibility text only, and refreshes natural-width probes on a display-only change without changing stable header/control IDs. Existing shared fact-cache keys, route arguments, disclosure keys, pin associations and remote targets are untouched. The hold control has no independent repository-name caption; held group labels use this same display projection.

## Migration Plan

No durable state migration. Source build packages shared changes into each consuming mod; disposable proof uses isolated output under the crew task folder. Update README/testing descriptions of the trailing-dot contract. Rollback is a source revert and rebuild, not editing installed files.
