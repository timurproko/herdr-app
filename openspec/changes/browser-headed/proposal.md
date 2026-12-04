# Proposal

## Why

The Browser tab still encounters Google reCAPTCHA, Cloudflare and DuckDuckGo refusals that a person cannot reliably complete. The requested choice is the deferred separate-Windows-desktop approach: use genuine headed Edge/Chrome without exposing a browser window or taskbar button, not stealth or automated challenge solving.

## What Changes

- Run installed Edge/Chrome headed on a separately owned Windows desktop, keeping the streamed central-tab UI, direct human input, private persistent profile and private CDP pipe.
- Introduce a minimal source-reviewed Windows launcher, built and packaged through the existing customization build/CI, with restricted inherited handles and crash-safe browser-tree/desktop cleanup.
- Retain headless fallback on platforms without separate-desktop support; disclose fallback and actionable failures only through existing Requirements/status/error surfaces.
- Preserve current capture, Quality/Zoom, input ownership, eight-page bound, 45-second lease, last-tab shutdown and explicit system-browser alternative.
- Qualify integrated containment and human Google search, a Cloudflare-protected page and DuckDuckGo use. Record actual acceptance/refusal; prototype passive visits are not proof that challenges can be completed.
- Leave the three-dots menu and empty-tab message untouched; `browser-menu-polish` owns them.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `browser-tabs`: platform-aware headed streaming, private-pipe-only transport, isolated launcher ownership, honest headless fallback and human-only challenge interaction.

## Impact

Primary implementation: `src/services/browser/`, a small Windows launcher source there, Browser prerequisite/status plumbing, `tools/build.mjs` and explicit packaging mappings in `customization.json`. Existing `scripts/test-ci.mjs` builds the customization before tests on Windows and Ubuntu; add focused launcher/build/service tests to that path, not another installer or release channel. Add opt-in integrated native coverage under `tests/features/` and update `docs/BROWSER.md`, relevant testing guidance and the deferred planning note after implementation.

No Herdr/Core binary changes, personal-profile reuse, cookie transfer, new agent/CDP endpoint, browser installation, global desktop permission changes, elevation, stealth or challenge-solving service. This PR starts as a complete plan only; implementation requires approval.
