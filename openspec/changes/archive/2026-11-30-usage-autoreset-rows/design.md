# Design

## Context

See proposal.md for scope. Both supplied screenshots were read. The current Settings layout already has the desired ordinary toggle, Claude/Codex disclosures, email-first account stacks and muted `N selected` summary; retain those patterns.

Observed causes of disappearing choices:

- `mod/bridge.cjs::claudeResets` discards grants with `resets_left < 1` or `paused`, and returns no inventory for ineligible/missing data.
- Codex collection calls its reset-list endpoint only when the usage response reports `available_count > 0`; `codexResetList` then discards every credit not marked available and returns null for an empty list.
- `model.js::resetTypes` derives types only from surviving grant groups. `resetChoiceGroups` accepts only successful accounts with at least one such type, so both types and their account disappear.
- Consent is already stored separately in `resetSelections`; do not prune it to current availability. The provider header currently counts only visible selected options, making disappearing rows also disappear from its summary.
- `~/.crew/backlog.md` contains `usage-reset-dead-checkboxes` from PR #111: hide or map empty-coverage types. This change replaces hide with a stable row and `0 available`; it does not authorize an unknown mapping.

Reset refresh investigation:

- The dialog, summary and Settings already call the canonical `plugins/usage/store.js` via packaging adapters. `Usage.render` and `summary` read `cache(machine)` directly; the summary's local presentation cache explicitly holds captions/widths, not quotas. `claudeView` projects the passed reports without caching them. A private dialog snapshot is therefore not established by source inspection.
- `claimReset` invalidates only the captured machine's aggregate `at`; `refreshAfterReset` forces only that machine/report. Other machine caches for the same provider/account/organization remain unchanged, and the normal refresh TTL check returns before `fetchedElsewhere` can reconcile them.
- A scratch fixture using two independent production-store module graphs reproduced this gap: after the pc2 follow-up publishes 5% used, an existing local same-account cache still shows 100% used; its ordinary refresh is TTL-suppressed. Independent readers of the pc2 cache both see 5%. This is a confirmed coherence defect, not proof of the person's exact same-machine incident.
- Existing reset tests use a single fake shared store and directly inspect it or switch one view instance's mode. They do not prove independent mounted dialog/footer/Settings redraws, closed-dialog reopening, or late pre-reset replies. Those paths must be covered before claiming the reported symptom resolved.

## Goals / Non-Goals

- Separate display inventory and consent from current action authority; unknown facts never become spend permission.
- Centralize authoritative post-reset publication, including already-known matching account copies, without refreshing unrelated providers or changing machine/account selection.
- Preserve existing UI components, execution admission, single-flight collection, captured-machine reset scope, journal/fences and enable-generation rejection.
- No native patch, private session inspection, new provider polling loop, reset replay, extra toast/message, refresh-on-open-only workaround or new external dependency.

## Decisions

### 1. Stable inventory, separate live availability

Keep bounded machine/account/organization-scoped known reset-type metadata at the Usage store/model boundary, not in renderer state and not as grant authority. Merge successful discoveries monotonically for a still-known account, retaining exhausted types and accounts through temporarily incomplete/error reads. Persist this private display inventory in owned shared runtime state so recreation/restart cannot erase choices; exclude it from portable preferences. Retain the existing consent key format and all selections unchanged. Recover display rows from valid existing consent identities where live inventory has already dropped them.

Preserve zero/exhausted typed metadata from provider payloads before filtering spendable grants. For a cold Codex account with a positively reported zero credit count, retain its supported Full reset choice; Claude Full/model choices come from explicit provider reset metadata or previously known types, not guesses about every possible model. No fabricated account, grant or unknown model is added when there is no evidence. Known built-in type descriptors are display-only and use the exact existing semantic keys.

Unknown/empty coverage stays visible and has zero automatic availability unless a reviewed explicit mapping already exists. Neither display-label aliases nor a positive provider total infer coverage. A disappearing/paused/expired grant can reduce availability, never delete consent or a known choice. A later successful authoritative grant restoration re-enables normal evaluation automatically. An authoritative account removal is distinct from a missing reset list or read failure; do not turn transient absence into deletion.

Alternative rejected: retaining an old positive grant/report to keep a checkbox visible. That would retain stale action authority and counts.

### 2. Counts and freshness

Claude counts come from the authenticated Claude usage response's `cedar_ember.grants[].resets_left`, grouped by semantic type. Codex counts come from the authenticated reset-credit list's per-credit status, expiry and plan support; `rate_limit_reset_credits.available_count` / `applicable_available_count` can establish an authoritative total zero but cannot allocate a positive total to guessed types. Sum distinct qualifying grants/credits rather than counting type rows or duplicate payload entries. Exclude spent, expired, paused, unsupported, cooling-down and unmapped grants according to available provider facts and existing action eligibility; a model/type with no mapped automatic coverage has zero. The normal covered-quota depletion threshold remains a separate spend precondition.

Represent unknown separately from numeric zero. A successful complete zero response gives `0 available`; a missing/failed/partial endpoint does not. Retain the row but leave its count blank when there is no current authoritative count, including an expired reading or in-progress post-reset invalidation. Do not copy a provider-wide positive total into each type. Do not turn old catalog metadata or saved consent into a known balance.

Counts are snapshots from the same real collection as quotas: strict ten-minute `TTL`, serviced by the existing one-minute refresh cadence while the app/context is eligible, plus existing manual refreshes and forced post-reset reads. They are not a live server promise; time-dependent expiry/cooldown is reevaluated on existing lifecycle renders. No independent count poll is added. A successful post-reset collection immediately replaces quotas and counts together.

Extend the declarative checkbox option with an optional trailing presentation value. Render checkbox and label left, flexible space, and the count right using the exact disclosure summary inset/chevron allowance and `U.meta`/`t.muted` styling. Keep it outside the checkbox's natural label width but on the same row, sharing the full account body width. Preserve native checkbox hit/focus behavior and stale callbacks. No count badge, tooltip, spinner, new column constant or explanatory row. `N selected` counts stable checked types, including zero/unknown availability, not credits.

### 3. Shared account publication and reset barrier

Make successful reset reconciliation an account-scoped store operation shared by manual and automatic origins. Mark the exact provider/account/organization's previously read copies as pre-reset at dispatch/completion without inventing full quotas. Force the existing captured-machine follow-up through its complete collection lease, then publish its successful quota and availability facts as one account revision consumed by footer, dialog and Settings. Reconcile already-known matching copies on other machines as display-only; borrowed readings must never acquire target-machine `actionRead` authority or trigger automatic spending. Do not propagate to an ambiguous ID, another organization or an undiscovered account.

Reject a pre-reset in-flight collection if it later tries to restore older facts for that account, without losing healthy unrelated account results or stealing a newer collector's lease. Preserve the existing enable epoch, request identity, reset journal and manual fences. A reset on one account must not clear other accounts' quotas, selections, pins, inspected account or preference state. A failed follow-up retains honest last-known/failure treatment and invalid current counts; it must not claim fresh values or retry the reset.

Use independent production consumer graphs to establish whether same-machine shared publication also needs a yielded native observation/redraw hook; add the smallest shared notification/invalidation repair if established. Do not add a dialog-local cache, unconditional refetch on dialog open or separate consumer fetches. The regression must observe rendered values, not just store equality. The current cross-machine-only reproduction is a starting diagnosis, not sufficient acceptance evidence for the reported dialog issue.

Alternative rejected: force-refresh whenever the dialog opens. That leaves an already-open dialog and Settings stale, duplicates reads and hides the source defect.

## Risks / Trade-offs

- Provider omits exhausted metadata → Retain only positively known/supported type descriptors and saved identities, blank unknown counts, never infer spend authority.
- A type is visible but cannot automatically reset → Show zero for unmapped coverage, preserve consent, and keep the worker's fail-closed validation; no automatic mapping by name.
- Same account appears on several machines → Match exact provider/account/organization; shared fresh facts are display-only outside their producing machine.
- Old responses race the post-reset read → Account revision/barrier rejects stale account publication while preserving unrelated reports and collection lease ownership.
- Private inventory grows → Reuse bounded store/selection patterns and reject malformed identities; do not sync account metadata with portable preferences.
- Source inspection has not reproduced the exact same-machine visual incident → Independent open/closed rendered-consumer tests and targeted native proof must establish that reset publication reaches all surfaces before reporting implementation complete.

## Migration Plan

Preserve existing preference/consent keys; seed private inventory from current reports and valid saved identities, with newly discovered types unchecked. Update relevant architecture/testing documentation and the README's Usage behavior. Publish only source changes through the normal PR flow after approval; no live deployment is authorized here. Rollback leaves consent intact and private display metadata inert; no receipt or reset-journal deletion is required.
