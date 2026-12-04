# Proposal

## Why

People need predictable private Browser login and site-data retention across tabs and Herdr restarts, with explicit privacy controls and regression proof. Source inspection already finds a shared persistent profile, so repeated site challenges are not evidence of ephemeral storage and must not be presented as fixed by persistence alone.

## What Changes

- Retain the existing GUI-local `<appHome>/data/browser/profile` in place as the one Herdr-owned persistent profile, default on, with owned metadata, cache limits and executable/profile compatibility checks.
- Strengthen exclusive companion/profile ownership, bounded graceful shutdown and crash recovery; reconcile separate Herdr windows using independent client leases rather than competing whole-app pane lists.
- Add **Keep cookies and site data** and confirmed **Clear browsing data** to Browser's existing Settings disclosure beside Default search engine. Mode changes retire Browser sessions explicitly; off uses a disposable, session-shared profile, never the saved profile.
- Add local-server cookie/local-storage restart regressions, mode/clear/ownership tests, focused native Settings proof and accurate privacy/remote-space documentation.
- Keep existing headless launch, private pipe and frame/input contracts. No dependency on parked PR 172, personal browser data, stealth, challenge solving or promises of site acceptance.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `browser-tabs`: persistent versus disposable profile policy, multi-window ownership, cache bounds and confirmed browsing-data controls.

## Impact

- `src/services/browser/service.cjs`, `browser.cjs` and a narrowly scoped profile helper; deployment mappings for any added helper.
- `src/plugins/browser/` lifecycle, declaration and service-control adapter; Browser view startup only for new ownership/policy handshake, not capture or frame publication.
- Generic Settings declarations/renderer support for a confirmed operational action within Settings, without Browser-specific rendering branches.
- Targeted Browser/profile/Settings fixtures and `docs/BROWSER.md`, `docs/PLUGIN-UI.md`, `docs/TESTING.md`; no native Herdr/Core changes, browser installation or automatic desktop restart.
