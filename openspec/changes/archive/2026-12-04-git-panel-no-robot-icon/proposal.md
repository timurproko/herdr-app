# Proposal

## Why

Git currently shows a robot for an agent-linked Open/Draft PR without a managed label, although the person wants only actual managed-stage chips and no robot. A listed PR can also acquire a different stage after entering its owning terminal; both placements must use the same authoritative assigned-label facts rather than independent stale snapshots or inferred stages.

## What Changes

- Remove fallback robot glyphs, hover targets and title reservations from every Git PR row variant, including pinned and motion-preview cards.
- Retain guarded related-agent jumps as an `Open related agent` text action in the existing PR context menu, preserving normal PR opening and stage/verdict clicks; do not introduce a replacement icon or an invisible former robot target.
- Reconcile list, targeted-pin and coordinator label-bearing facts so an identical machine/repository/PR uses the same latest accepted stage assignment and colour, including authoritative label removal.
- Preserve the existing label-only Build/Review/Approved/Ready rule, colours, aliases, round captions and navigation guards; agent ownership alone creates no chip.
- Extend regression coverage and run the complete affected Git/shared-panel CI-plan subset before publishing implementation, not just newly edited tests.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: Robot-free PR rows, coherent list/pin assigned-label projection and retained guarded agent navigation without an icon.

## Impact

- Primary rendering and navigation: `src/plugins/git/mod/main.js`.
- Fact owners to inspect and repair as required: `pulls.js`, `repository-controller.js`, `repository-pages.js`, selected-PR reads in `main.js`, `entry-projection.js` and `aggregate.js`.
- Regression fixtures: Git stage/row geometry, entry motion, selected PR publication, repository/targeted/coordinator refresh and shared panel consumers selected from `scripts/test-ci.mjs`.
- README and relevant testing documentation must stop promising fallback robots.
- No host/native patch, deployment, agent restart, label write, webhook enrollment or extra label polling is included.
