# Proposal

## Why

Git PR cards show unrelated GitHub labels such as `dependencies` and `github_actions` beside checks, obscuring the delivery controls the person wants to see. The current label-presentation spec explicitly requires those pills, so this change first updates that contract rather than treating their removal as an implementation-only fix.

## What Changes

- Show only the existing managed delivery-workflow stage chip on PR cards; hide all other assigned GitHub labels, including their tooltip text and empty label-slot reservations.
- Preserve Build, Review, Approved and Ready recognition, aliases, precedence, captions, colours, availability and guarded navigation exactly as today.
- Keep authoritative raw labels and existing reads unchanged; filter only card presentation across ordinary, coordinator, pinned, held and motion-preview rows.
- Add focused regression coverage and reconcile existing label-display expectations and public documentation.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Limit Git card label presentation to existing delivery stage controls and reconcile no-stage, tooltip and bounded-render scenarios with that restriction.

## Impact

- Expected presentation seam: `src/plugins/git/mod/pulls.js` (`stageLabels`), consumed by the shared renderer and `RowPresentations` cache.
- Regression fixtures: Git stage, row-label, no-label-stage and geometry tests; existing stage/navigation fixtures remain the behavior guard.
- Documentation: the Git label description in `README.md` and applicable testing notes.
- No new dependency, GitHub request, label mutation, workflow change, preference, native patch or deployment.
