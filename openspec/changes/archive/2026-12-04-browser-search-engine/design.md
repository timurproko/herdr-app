# Design

## Context

See proposal.md for motivation and specs/browser-tabs/spec.md for the behavior contract.

Observed source behavior:
- `src/plugins/browser/mod/input.js` trims input, recognizes numeric ports, refuses unsupported schemes, recognizes loopback/localhost and HTTP(S)/about:blank, then bare domains. Its last branch always returns `https://duckduckgo.com/?q=` plus `encodeURIComponent` of the text.
- `src/plugins/browser/mod/main.js` calls `toUrl` for initial navigation and in `go`, which handles address submission. Engine selection must not be captured in `init`.
- `src/plugins/browser/plugin.js` currently declares Requirements but no settings. `src/plugins/registry.js` already persists typed plugin fields under `custom.plugins` and exposes `pluginById`/`pluginSetting` across packaged mod copies.
- `src/features/settings/plugins-ui.js` already renders select fields inside the common Settings disclosure; `fieldRow` owns right alignment. No new renderer capability or kit styling is needed.
- Registry select validation accepts bounded strings, not just offered values, so the search helper must independently allowlist engine IDs.
- `scripts/test-ci.mjs` lists affected source/plugin tests; no full local test run is needed.

## Goals / Non-Goals

**Goals:** Keep one ordinary registry preference and a pure URL normalization seam; use current saved intent on the next search without broadcasts, timers or browser restarts.

**Non-Goals:** Custom engines, arbitrary URL templates, per-tab/per-machine engines, suggestions, search history, settings-kit redesign, companion protocol changes, launch changes, three-dots/status-bar work and frame-pipeline work. Keep edits in main.js to the registry import and address-normalization call sites, away from parallel Browser work.

## Decisions

### Declare an ordinary plugin select

Add `searchEngine`, type `select`, label `Default search engine`, default `google`, with stable lowercase IDs for Google, DuckDuckGo, Bing, Brave and Startpage. Use `advancedSettings: true` so the common Settings row starts collapsed. Retain the renderer's control sizing and right-hand column, rather than hand-drawing a dropdown or changing shared kit geometry. Static options need no Requirements check or network read.

The preference belongs in the existing registry, independent of Settings machine selection. A separate localStorage record or per-tab preference would create unnecessary cross-mod synchronization and restart inconsistency. Only the engine identifier is stored; queries and browsing data are not added to plugin settings or portable snapshots.

### Change only the final search branch

Extend `toUrl(text, engine = 'google')` with a fixed allowlisted template table. Preserve every existing detection/refusal branch in order and change only its final search destination. Use these HTTPS templates:

| Engine ID | Prefix before encoded query |
| --- | --- |
| google | `https://www.google.com/search?q=` |
| duckduckgo | `https://duckduckgo.com/?q=` |
| bing | `https://www.bing.com/search?q=` |
| brave | `https://search.brave.com/search?q=` |
| startpage | `https://www.startpage.com/sp/search?query=` |

Use an own-property allowlist lookup, falling back to Google for unknown IDs including prototype-property strings. Keep `encodeURIComponent` and existing trimming. Do not repair edge cases in the current URL/port classifier in this change. Retain service-side URL safety checks unchanged.

Keeping engine labels in the declaration and a tiny fixed template table in the pure input helper avoids adding a packaging/import seam; tests assert their IDs agree. Arbitrary user templates are rejected as unnecessary scope and a new validation surface.

### Read on explicit normalization, not tab creation

Read `pluginSetting(pluginById('browser'), 'searchEngine')` when normalizing address input and initial text, passing that value to the helper. Existing tabs therefore see the latest saved preference on their next search, including after Settings is closed, with no companion change or event subscription. Changing the setting performs no navigation. Already resolved page URLs, history and reload remain unaffected.

### Targeted regression and native proof

After approval, cover declaration/defaults, registry round-trip and independent mod graphs, all engine URLs and Unicode/delimiter encoding, unknown engine fallback, and unchanged URL/port/refusal cases. Exercise a Browser instance created before a setting change to demonstrate that its next `go` reads the new value and does not navigate on the setting change alone. Cover the production Settings disclosure/dropdown and standard control column rather than only testing a helper.

Select affected CI-plan entries with `node scripts/test-ci.mjs --list --windows`. Expected focused entries include `src/plugins/browser/browser.test.mjs`, `src/plugins/browser/tabs.test.mjs`, `tests/plugins.test.mjs`, `tests/plugin-ui-contract.test.mjs`, `tests/settings-trailing-column.test.mjs` and `tests/browser-chrome.test.mjs`, plus the focused search tests added during implementation. Invoke selected entries directly with `node --experimental-vm-modules`; do not run the full runner. Rebuild before trusting pooled generated files.

Use a disposable native app home and real Settings UI to capture Browser → Settings with its selected engine and open dropdown. Store proof and scratch only in the crew task output folder outside the checkout. Check persisted selection after reopening and next-search behavior from already-open tabs, preferably observing requested destinations independently of public search results. Stop every disposable App/Core/browser/server started by the proof before reporting. Update `docs/BROWSER.md` to document the new default, options and live next-search behavior.

## Risks / Trade-offs

- Unconfigured installations previously searched DuckDuckGo → Google is the requested new default; document the change and let people explicitly choose DuckDuckGo. No prior engine preference exists to migrate.
- An unsupported stored select ID can pass generic shape validation → helper falls back to Google without rewriting settings; the standard dropdown's first choice is also Google.
- Search providers can redirect, throttle or reject automation → assert generated destinations without depending on public result-page content; report any native proof limitation honestly.
- Parallel work touches main.js and BROWSER.md → keep edits narrowly scoped to search and do not modify menus, startup/launch or capture paths.

## Migration Plan

No schema migration, native patch or worker update is required. Existing installations without the field read Google; explicit choices persist through the registry. Publish through the normal branch/PR path and guarded customization deployment. Reverting the change restores the old hard-coded DuckDuckGo fallback; any saved engine ID is harmless retained plugin data. Do not delete the private Browser profile or unrelated preferences.
