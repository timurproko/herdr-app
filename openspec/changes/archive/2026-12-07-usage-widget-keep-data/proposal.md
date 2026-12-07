# Proposal

## Why

Pinned Usage percentages disappear during refresh recovery, stale periods and empty collector responses despite having previous successful values. The sidebar should keep those last-known values until a matching numeric replacement arrives instead of flashing `---`.

## What Changes

- Retain the last finite value for each pinned machine/account/quota window through pending, expired, failed, unavailable and empty refresh results.
- Show `---` only for pinned quotas without a known numeric value; apply the same policy to compact-sidebar hover and accessibility content.
- Reuse the existing private per-machine shared cache for display history and restore saved values immediately on view recreation or restart, without a new disk store or portable preference.
- Keep collection freshness, dialog failure/recovery feedback, reset availability, automatic-spend authority and obsolete-response guards unchanged.
- Add targeted synthetic model/store/sidebar regressions and update the architectural description that currently prescribes failure placeholders.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Add a pinned Usage last-known-value presentation contract, including saved-cache restoration and separation from action authority.

## Impact

Expected implementation is confined to `src/plugins/usage/model.js`, `src/plugins/usage/store.js`, `src/plugins/usage/mod/main.js`, relevant Usage regressions and documentation. No native changes, deployment, live credentials, additional collector requests, polling, dependencies or preference exports are needed. This deliberately supersedes the failure/stuck placeholder behavior documented in `docs/ARCHITECTURE.md` and asserted in `tests/regression/usage-summary.test.mjs`; it is a behavior change requiring plan approval, not merely a rendering refactor.
