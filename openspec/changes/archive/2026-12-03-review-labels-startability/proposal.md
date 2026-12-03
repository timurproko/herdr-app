# Proposal

## Why

Herdr-app's Review labels workflow cannot start on CI completion because its live Actions event policy restricts the advisory caller to two unrelated events. The checked-in caller and desired policy are already correct; static YAML equality tests missed deployment drift.

## What Changes

- Add a narrowly scoped, read-only Review labels startability diagnostic and fixture-backed workflow contract regressions for effective event policy versus caller subscriptions.
- Document the confirmed policy drift, exact separately authorized repair, and no-push recovery using an existing Review labels run.
- After explicit named-repository authorization, extend herdr-app Actions policy 16750's allowed events to match its current declaration, preserving workflow paths and every other setting. The person subsequently authorized and the task applied this repair plus exactly the same event additions to crew policy 16675; neither used a broad protection apply.

## Capabilities

### New Capabilities

None. This is repository diagnostic tooling, regression coverage and operational repair, not a change to application behavior.

### Modified Capabilities

None; `skip_specs: true` records the tooling-only scope.

## Impact

Target `scripts/ci-required.test.mjs`, a focused diagnostic script/test, and `docs/TESTING.md`. GitHub reads use authenticated API access; tests use synthetic policy fixtures with no credentials. No caller/template/reusable workflow edit is needed. No dependency, App grant, required check, branch rule, other repository file, PR label or rerun is changed by implementation. Separate explicit authorization covered the event-only live repairs in timurproko/herdr-app and timurproko/crew.
