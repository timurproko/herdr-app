# Design

## Context

See proposal.md for the reported regression. Inspection confirms two separate coordinator owners: AggregatePulls for task PRs and CoordinatorPages for All pages. AggregatePulls bypasses saved folds during bootstrap; CoordinatorPages has independent initialized, keys-null, per-tab-total and folded-probe admission. Both derive cold publication from pending/dirty/waiting state. Native-done retirement currently depends on observing task completion; no independent end-to-end cold no-progress bound is evident in these owners.

RepositoryDisclosure reads `custom.git.repositories.disclosure` and falls back to `custom.git.task-repositories.folded`; PullScope reads `custom.git.coordinator.scope` and defaults to tasks. These records contain choices, not persisted PR facts. In particular, initialized/page facts are session snapshots, not something to assume was restored from a legacy preference. The precise pre-138 format must be taken from its parent revision, not approximated by a hand-built current-model state.

Existing page-state tests exercise 96 All entry/fold/tab/completion paths. Existing native options proof uses actual Git views but replaces provider context and transport with two synthetic repositories. Neither establishes the actual user's failure sequence. The supplied screenshot was inspected; no disposable native run or live rate diagnosis has occurred in planning.

## Goals / Non-Goals

**Goals:** Fix the reproduced cause at its owner, preserve exact local/remote authority and warm content, and ensure the render-facing cold state always has a finite escape independent of a native promise's finally block.

**Non-Goals:** A new Git controller architecture, native/Core changes, automatic account or repository setup, arbitrary idle-project scanning, or changes to ordinary non-repository styling, Agents or Spaces nesting. No deployment into the working desktop or restart of its agents.

## Decisions

### 1. Reproduce the upgrade boundary before choosing a root-cause patch

Build a disposable coordinator home with multiple tasks linked to at least three repositories and four connected children matching the screenshot's topology. Exercise absent/tasks/all saved scope, expanded/bulk-collapsed/individual folds, Open/Closed, cold restart and task-to-All-to-task transitions, on local and qualified pc2 identity. Derive and retain the real pre-138 serialized record using that revision's writer, then instantiate current restoration over it. Use a provider-inclusive fixture for verification before the Git owners; a constant verified context alone would miss a fleet-verification rejection.

Capture bounded temporary events for scope/provider identity, disclosure admission, bootstrap/page state, queued/dispatched/settled/retired demand, publication, render exceptions and retry deadlines. Correlate results to the frame's exact identity, including the menu-only cwd normalization from PR 145, rather than assuming it controls read keys. Report the first gate or lost continuation that makes progress impossible. Do not retain diagnostic instrumentation in the production renderer or publish private state.

Inspect GitHub rate limiting explicitly on the effective source-machine/account read route, recording only sanitized primary/secondary refusal and Retry-After/reset facts. A local gh-axi rate endpoint is not proof of pc2's credential health; positive hourly quota does not rule out secondary limits. Deterministic fixtures must inject both refusal classes regardless of live availability.

Alternative rejected: applying a guessed initialized/keys-null fix from the screenshot alone; task scope can fail before the All owner exists.

### 2. First-load readiness comes from facts, not disclosure or borrowed initialization

Patch only the reproduced admission/publication transition. Preferences must never certify a read; each admitted cold repository needs authoritative rows, confirmed absence/zero, or a terminal failure outcome. Seeded task rows remain display-only, and unread All pages remain unread. Keep known-total folded sections quiet after bootstrap and preserve three-repository concurrency, selected-tab-only IO, page cursors and mounted reveal caps. A sibling completion cannot erase another repository's facts or keep all successful sections permanently staged behind impossible demand.

Alternative rejected: expanding or clearing the person's saved folds to make reads run, which loses upgrade state and masks admission defects.

### 3. Bound cold no-progress and logical read ownership

Use one finite 60-second coordinator cold no-progress budget, serviced by the existing lifecycle and an owned one-shot deadline wake if necessary, not a new polling loop. Start with current shown cold demand, including pending verification; authoritative inventory progress can advance the deadline but retry starts, render passes and restored initialized flags cannot. Check expiry independently of native is_done and JavaScript finally. Record distinct non-Loading outcomes for success, proven empty, actionable refusal, rate wait and interrupted/unavailable work.

For stalled queue/admission, unverified/offline sources or a promise that never settles, expiry ends body Loading and uses the existing applicable failure footer. Retain prior same-scope rows, and after cold terminal resolution publish available real facts with failed siblings represented only by notices. Unknown totals cannot become zero or synthetic repository headers. No failure grants fresh membership/action authority. Confirmed rate refusals surface the existing rate-limit wording immediately with last-known rows and without Loading for a fifteen-minute cooldown. Automatic retries still honor all server deadlines. This is an intentional coordinator exception to the current quiet-rate/cold-Loading policy, represented in the spec delta.

Retire only logical subscribers/publication leases; never free native exec capacity early or replay actions. A late reply must fail the exact scope/provider/owner/home/machine/enable epoch before publication. Hidden/disabled demand cancels owned wakes; returning demand receives a current bounded episode. Sleeping or blocked UI services expiry on its next native turn, not as a wall-clock service guarantee. Refresh and eligible automatic success recover the same scope without a new navigation event.

Alternative rejected: merely replacing Loading text after a timeout while leaving dirty/pending ownership latched; that would still prevent recovery. A global host timeout change would affect unrelated panels and cannot fix denied admission.

### 4. Separate deterministic and native evidence

Extend focused source-module fixtures with fake time and query-faithful responses, asserting observable progress on every migration-matrix path. Hold both a never-settling promise with no task-done signal and a task that ends without finally; inject denied admission, verification failure, auth, primary/secondary rate limits, long server deadlines, partial success and obsolete completion. Verify no-progress expiry, retained rows, proper notices, no early retry and automatic/manual recovery.

Adapt the existing isolated native Git harness instead of touching the installed home. Use production restoration and coordinator owners, provider-inclusive topology where verification matters, synthetic task/GitHub data and no real terminals or credential copies. Capture matched before/after screenshots, actual event traces, executable provenance and app/Core shutdown receipts under the crew task folder. Distinguish native synthetic transport proof from live remote diagnosis; never claim the supplied screenshot's exact cause without a matching sequence. Read any screenshot used as evidence.

## Risks / Trade-offs

- A sixty-second cold bound changes the previously indefinite quiet-retry presentation → Reuse existing neutral failure/rate notices, preserve backoff and warm rows, and limit this change to coordinator behavior.
- Simplified native mocks can conceal provider failures → Include real provider verification in the topology fixture and label all synthetic boundaries in the report.
- Native tasks may outlive logical cancellation → Preserve shared exec reservation ownership and reject late results by captured epochs.
- PR 146 changes main.js's ordinary empty-state lines and notice-footer.js → Avoid those lines and reuse the footer without style edits. PR 144 is unrelated Agents work; PR 147's Spaces/provider changes stay untouched unless reproduction proves an unavoidable shared gate, which must be reported before broadening the patch. Documentation/spec finalization overlap is possible; no code conflict is currently expected from the proposed Git-owner scope.

## Migration Plan

Preserve supported legacy/new disclosure and scope records and unsupported rollback data; introduce no persistent inventory or new preference version unless the actual reproduction proves it necessary. Publish through the repository's normal branch/draft-PR path after targeted validation. Rollback is the ordinary source change rollback with the same preserved preference records; never delete the user's state to recover. Stop all disposable app/Core/server processes before the implementation report and crew completion.

## Open Questions

- Which exact current-runtime gate fails for the user's saved record: provider verification, bootstrap admission, abandoned completion, publication, or a confirmed rate refusal? The implementation starts with this concrete trace; the bounded-progress contract and test matrix do not depend on which gate it identifies.
