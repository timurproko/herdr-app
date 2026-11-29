# Proposal

## Why

Git repository and selected-agent state need independent ownership so navigation can publish coherent inventory and retain the actual painted pin without authorizing stale reads. The owner explicitly narrowed PR #126 to its two delivered outcomes after the broader lifecycle extraction failed integration; this change delivers that useful boundary without claiming a complete renderer/controller separation.

## What Changes

- Give ordinary repository identity, root/branch facts, pages/counts/cursors, fact ordering and qualified reset/restore an independent owner publishing immutable values.
- Use a pure ordinary-entry projection and one coalesced post-yield mismatch wake: the first destination frame withholds incompatible content and shows busy/disabled Refresh until its controller context is admitted, and read completion progresses without another render.
- Give selected/held identity, label/cache/footer precedence, deadline/retry and bounded history an independent owner, separate from repository inventory.
- Retain the exact actually painted list and pin/no-pin through unresolved same-folder association, using native post-layout receipts rather than attempted frames. Cached/provider display facts never grant read or action authority.
- Preserve main's #129/#135 read recovery, cold bootstrap before saved folds, updating expanded sections, and usable admitted busy Refresh. Integrate current main, including #136, without new transport, polling, visual budgets or private/runtime changes.
- Deliver exactly two completed outcomes. Former outcomes 3–5 are explicitly deferred to a fresh task described in `docs/GIT-CONTROLLER-FOLLOWUP.md`; their failing extraction is not part of this branch.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: ordinary-entry publication coherence, independent selection/inventory lifetime, immutable non-authoritative values and actual-painted-layout retention.

## Impact

- Git repository/page/selection ownership, entry projection, painted receipts, passive provider presentation adapters, and their targeted fixtures and ownership documentation.
- Existing aggregate, notice, webhook, safety, geometry and list/row rendering paths remain active. Used view forwarding methods route to one owner; no dormant alternate extraction is shipped.
- Whole-panel effect freedom, pure builders, composition-only `main.js`, remote-selected webhook lookup coverage, historical timing correction and fresh native performance/parity acceptance are outside this approved scope. Historical native controls are not current-head acceptance.
- Existing shared eight-slot execution admission, request cadences, retained-memory bounds, geometry/probe budgets and live authority checks remain unchanged. No native binaries, live deployments, preferences or private state are modified.
