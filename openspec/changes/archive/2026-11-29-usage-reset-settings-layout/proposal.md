# Proposal

## Why

Settings → Usage exposes a raw reset name and flattens provider, account and checkbox hierarchy. Its separate Resets disclosure also makes Automatic reset look disconnected from the choices it controls.

## What Changes

- Show readable reset-type labels, including **Included overage reset** for `Overage_included reset`, and humanize unknown names by replacing underscores with spaces and using sentence case.
- Indent accounts beneath providers and their native checkboxes one further shared Settings nesting step beneath each account.
- Make Automatic reset itself the expandable block: toggle followed by the shared trailing chevron when enabled, with choices directly inside the same block and no separate Resets heading or intervening divider.
- Preserve current machine-bound choices, default-off consent, disclosure memory, captured-context guards and all spending/collection behavior; retain keyboard and accessible disclosure operation.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: refine the existing machine-scoped automatic reset selection requirement with readable labels, nested inventory and integrated disclosure states.

## Impact

Presentation changes in `src/plugins/usage/model.js`, the Usage page declaration, the generic Settings page renderer and existing shared row/disclosure primitives as necessary. Focused model, renderer and plugin contract regressions will cover these changes; no reset eligibility, identities, collector cadence, transport, receipt journal or provider API changes. Reuse the existing shared trailing chevron slot rather than adding alignment constants, including when the parallel git-stage-button-width task updates that shared geometry.
