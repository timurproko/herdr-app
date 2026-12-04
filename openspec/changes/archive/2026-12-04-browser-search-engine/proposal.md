# Proposal

## Why

Browser currently searches all non-URL address text with a hard-coded DuckDuckGo URL and has no Settings section. People need a persistent default engine, configurable with the same controls as other plugins and effective in tabs already open.

## What Changes

- Add a collapsible Settings section to Settings → Plugins → Browser using the existing declarative plugin renderer and shared settings-kit controls.
- Offer one right-aligned dropdown, Default search engine: Google (default), DuckDuckGo, Bing, Brave and Startpage.
- Persist the choice as a Browser plugin setting and read it at address submission time, including in existing tabs.
- Change only the search fallback; preserve current URL/localhost-port detection, unsupported-scheme refusal and explicit navigation behavior.
- Add focused regression coverage, user documentation and a native screenshot of the setting after implementation approval.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `browser-tabs`: Configurable, persisted address-bar search engine with Google as the default and immediate next-search application across open tabs.

## Impact

- `src/plugins/browser/plugin.js`: one declarative select field; no plugin-specific Settings UI.
- `src/plugins/browser/mod/input.js`: fixed engine URL templates and Google fallback, without altering destination classification.
- `src/plugins/browser/mod/main.js`: read the current registry setting when normalizing address text; do not cache it during tab initialization.
- Browser and plugin Settings regressions, `docs/BROWSER.md`, and any packaging mapping needed for a shared engine definition.
- No new dependencies, native changes, remote execution, browser launch changes, three-dots/status-bar changes or frame-pipeline changes. The parallel browser-menu-polish, browser-headed and browser-30fps tasks remain out of scope.
