# Proposal

## Why

The herdr-plugins update row adds optional-plugin setup remarks to otherwise successful checks and forces a new check whenever Settings opens on Updates or enters that page. It should use the same minimal status and cached-on-entry behavior as the other update rows, without treating an uninstalled or unconfigured plugin as update attention.

## What Changes

- Replace plugin/machine-specific status remarks with plain current, available, updating and failed wording at the shared update presentation source; retain genuine check/update failures and uncertain-write safeguards.
- Treat positively identified not-installed/not-set-up providers as ordinary non-pending states, including when every provider on a machine is absent; these states alone change neither the action nor existing notification dots.
- Remove plugin discovery from Settings initialization/navigation and machine selection. Keep the existing mounted-chrome background scheduling and explicit Check now path, cached results and per-machine routing.
- Extend targeted row, discovery, scheduling and notification-marker regressions and update the affected documentation.
- Report backlog item `update-row-after-trello-skip` as still open: it is a separate Custom deployment-result projection, not the plugins discovery/status path.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customization-lifecycle`: Plain plugins update statuses, neutral optional absence and navigation-independent background/manual checks.

## Impact

Primary code is `src/shared/plugins-update-model.js`, `src/shared/plugins-updates.js` and `src/features/settings/main.js`, with the existing row adapter and mounted workspace-chrome scheduling checked for consistency. Existing footer/menu/Settings markers consume shared pending availability rather than the description. Tests include `tests/plugin-update-row.test.mjs`, discovery/evidence/partial-result fixtures, the real Settings page harness and existing scheduling/marker fixtures. No new UI, timer service, native changes, deployment actions or storage migration is proposed.

The current lifecycle spec explicitly requires provider/machine remarks, including missing-runtime notes; this proposal deliberately replaces that behavior. The separate stale Custom Trello-skip message in `src/shared/customization-update-model.js` remains outside this change, as requested for unrelated code paths.
