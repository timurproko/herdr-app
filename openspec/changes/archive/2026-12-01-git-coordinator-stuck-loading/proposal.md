# Proposal

## Why

The supplied screenshot shows a pc2 coordinator with four connected project spaces whose Git Open tab contains only Loading despite linked open PRs. Recent scope, page-state and disclosure changes make persisted upgrade state a critical reproduction path; indefinite Loading hides both real failures and usable prior content.

## What Changes

- Restore coordinator task and All inventories after cold entry, scope changes and migration from the actual pre-138 persisted disclosure record.
- Give coordinator first-load admission, verification and read completion a finite no-progress bound, ending in real rows, authoritative empty feedback or the existing applicable failure notice rather than permanent Loading.
- Surface confirmed GitHub rate limiting through the existing notice presentation while retaining last-known rows and honoring server retry deadlines.
- Add focused multi-repository local/pc2 regression fixtures and disposable native before/after evidence for saved scope and fold combinations.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Bound coordinator cold Loading across legacy saved view state, denied admission and abandoned reads, with truthful existing failure/rate feedback and safe recovery.

## Impact

Primary owners are `src/plugins/git/mod/aggregate.js`, `coordinator-pages.js`, `main.js`'s coordinator lifecycle/publication boundary, and existing disclosure/scope/read-policy helpers only where the reproduced cause requires them. Existing VM and disposable native Git fixtures provide the test foundation. No new dependency, native binary change, live desktop restart, credential export or Crew/Core document mutation is planned. Keep clear of the ordinary non-repository presentation in PR 146, Agents in PR 144 and Spaces nesting in PR 147; shared documentation and spec finalization may need reconciliation.
