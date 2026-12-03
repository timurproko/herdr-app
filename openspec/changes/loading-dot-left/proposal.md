# Proposal

## Why

PR 160 placed the sidebar loading dot after the label, unlike Settings → Plugins' Checking status. The person's corrected direction aligns the dot, not the label, to the established content text anchor, matching the real replacement row's vertical geometry. The person also requested that Git repository group labels preserve GitHub's canonical casing rather than printing normalized identity keys.

## What Changes

- Replace the trailing dot with a leading dot whose left edge equals the first header text anchor; Loading follows with Plugins' normal gap, without gutter hanging.
- Share Plugins' dot size, gap, colour, vertical centring and pulse across sidebar consumers, preserving reduced-motion support and first-row baseline/height.
- Show canonical GitHub repository casing from existing responses, falling back to remote-URL casing, while retaining lowercase internal identity and routing keys without extra requests.
- Update affected loading fixtures and documentation, with targeted CI-scope regression checks and disposable native before/after proof at 100% and 130%.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: replace the Stable sidebar Loading text anchor requirement's trailing-dot contract with the corrected dot-first anchor and Plugins status parity; reconcile the complete-lifecycle Git loading animation requirement's cold-dot cadence without changing its warm line.

## Impact

Shared `src/ui/panel-kit.js`, `src/ui/ui.js` status primitives, `src/ui/settings-kit.js` if extracting shared status geometry, Git's loading indicator adapter, Files loading consumers, affected source/packaged/native fixtures, README and testing guidance. No read scheduling, warm-content retention, host binary, deployment preference or terminal changes.
