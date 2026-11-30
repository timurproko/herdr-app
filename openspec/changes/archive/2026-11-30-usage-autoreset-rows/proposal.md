# Proposal

## Why

Automatic reset choices disappear when credits run out, leaving an empty Codex group and hiding saved consent; the existing UI also gives no per-type availability. A reported reset-refresh defect additionally leaves the Usage dialog showing pre-reset values even though the footer has updated.

## What Changes

- Retain each discovered account and reset type independently of spendable grants, including exhausted and unmapped types; preserve exact machine-local checkbox consent at zero and through unavailable reads.
- Show a plain muted, right-aligned `N available` on each reset-type row using the provider header's existing summary column; leave unknown counts blank and keep `N selected` counting checked rows regardless of availability.
- Skip zero-availability types silently, resume from later authoritative availability without another selection, and retain all existing spend-admission guards. This supersedes the hide alternative in backlog item `usage-reset-dead-checkboxes` from PR #111; unknown coverage remains visible with zero automatic availability, never guessed spending authority.
- Reconcile successful manual and automatic resets at the shared Usage data source: footer, open or subsequently opened dialog, and Settings counts consume the same authoritative post-reset reading; no open-only refetch workaround or invented full quotas.
- Add focused inventory, persistence, rendering, zero-spend, recovery and independent-consumer reset-publication regressions.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: stable automatic-reset inventory, per-type availability, preserved zero-credit consent and authoritative reset completion across Usage consumers.

## Impact

- `src/plugins/usage/model.js`, `store.js` and `mod/bridge.cjs`: separate known choices from spendable inventory, retain provider-known zero versus unknown, and repair account-scoped post-reset publication/invalidation.
- `src/plugins/usage/mod/settings-page.js` and the generic Settings checkbox-group renderer in `src/features/settings/plugins-ui.js`: declarative optional trailing count using shared UI geometry.
- Usage dialog and footer adapters only where independent-consumer regressions establish a missing observation/redraw path; no parallel dialog cache or collector.
- Targeted Usage model, collector, Settings layout, automatic-reset and rendered-consumer tests, plus applicable README/architecture/testing documentation.
- No native changes, deployment, live credentials, new polling, reset replay, additional controls or informational messages. Implementation waits for plan approval.
