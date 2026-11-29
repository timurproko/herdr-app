# Design

## Context

See `proposal.md` for the owner's approved two-outcome scope. The original planning baseline was #120 on #124; implementation also incorporates #129/#135 loading, folding and read recovery, and current main including #136. The broader lifecycle extraction was attempted but not delivered. Its history and the five remaining regressions are recorded in `docs/GIT-CONTROLLER-FOLLOWUP.md`, not unfinished tasks in this change.

## Goals / Non-Goals

**Goals**

- Independent repository and selection owners with stable immutable publications and existing bounded session retention.
- A pure ordinary-entry projection that preserves first-frame feedback and actual-painted same-folder pin/no-pin retention while a deferred turn follows fresh native identity.
- A single authority for each moved responsibility, using the existing readers, admission, geometry and action guards.
- Preservation of current main's quiet transient recovery, bootstrap before saved folds, expanded-section updates and interruptible admitted Refresh.

**Non-Goals**

- Whole-panel lifecycle/effect extraction, pure coordinator/list/row builders, geometry ownership extraction, or a composition-only view.
- Changing discovery waves, admission capacity, safety cadence, pagination, fold persistence, native layout/probes, motion or watchdog policy.
- Remote-selected collection-budget expansion or new native timing/visual/input acceptance. Those need a fresh plan and current-main baseline.
- General cross-worktree retention of an unknown association, a new queue/poller, persistent PR inventory, native patches or live deployment.

## Decisions

### 1. Repository state and page reads have one owner

`repository-controller.js` owns canonical machine/context, root/branch facts, inventory, counts/cursors/depth, scoped failures, fact ordering and reset/restore. `repository-pages.js` executes canonical/page/count reads under that owner's existing single-flight lease. Neither owns selected-terminal footer state or native geometry.

The current state publication includes cold/root/work/error facts. A separate coherent inventory publication remains available while replacement work is pending. `snapshot-values.js` owns/freezes new value records, preserves row/pin aliases and shares already-owned immutable branches. Retiming replaces values; old references cannot change. Existing four-context/4096-row/256-folder memory remains session-only.

Rejected alternatives: copying inventory into another controller, restoring a cache during drawing, or returning mutable owner state as an immutable snapshot.

### 2. Ordinary entry projects facts before deferred admission

`entry-adapter.js` compares captured folder/machine/terminal/tab and qualified revision with the published context. An identity mismatch records one coalesced request. Its turn yields before accessing owners, admitting work, dispatching IO or notifying; it captures fresh native identity, not authority retained by the attempted frame. Duplicate mismatch frames coalesce and completion notifications advance publication without requiring another render.

`entry-projection.js` is the production value selector. It reads qualified current/saved facts and the actual painted receipt without mutating owners or the bounded cache. An unadmitted destination frame has busy/disabled Refresh and no incompatible rows; compatible canonical/task facts are display-only. Once admitted, #135's warm busy Refresh remains usable for fresh replacement demand. Authoritative non-repositories still hide Refresh.

The ordinary entry seam permits its coalesced mismatch request alongside unchanged frame-recovery instrumentation. This is not a claim that the entire panel is effect-free: coordinator, notice, safety, row and geometry preparation retain their current paths. No new poller or transport queue is introduced.

### 3. Selection is independent of inventory

`selection-controller.js` owns selected/held identity, label/cache/footer precedence, request deadline, quiet retry, queued forced demand and the bounded 256-entry history. Its repository input is scoped root/branch/verification information, not pages or geometry. Cached branch association stays a selection hint; it cannot overwrite the repository's measured branch.

Publications and asynchronous guards reject changed repository, plugin generation, machine/context and same-address runtime/session identity. Stable provider generation is distinct from manual read supersession: Refresh can retire old requests without erasing compatible warm selection or inventory. Label/footer, explicit tab and shown-tab-first branch precedence remain unchanged.

### 4. Painted retention is acknowledged by native layout

`painted-layout.js` records post-layout acceptance through existing size/content observer callbacks. Constructing a different tree does not establish a shown pin. An unresolved same-folder association retains the exact accepted rows and pin, including a no-pin source; cold retirement and same-height reorders also have native receipts. Verified worktree motion preserves content/scroll identity separately from general navigation retention.

No additional measurement subtree, guessed controller tick, cached native tree or replacement animator is introduced. Existing `PinSwap`, row presentations, scroll state and reveal owners remain in use.

### 5. Display facts are not authority

Passive registry/Crew presentations do not start IO, persist state, enumerate native collections when given captured input, or promote verification witnesses. Live read/action APIs reject display-only contributions and caller-supplied prepared-native overrides. Deferred guards re-resolve current identity; stale callbacks cannot gain permission from a retained row, attempted frame or old publication.

### 6. Keep current integration paths complete

`main.js` still owns existing targeted/webhook/safety orchestration and coordinator/row/geometry composition. Its used forwarding accessors and context adapter are active integration boundaries to the repository/selection owners, not an optional legacy implementation. Unused aliases and the superseded prototype catch-up helper are removed; no files/imports for the failed lifecycle extraction ship.

#129 quiet deferrals and actionable retries and #135 bootstrap/fold/manual refresh semantics are preserved in the moved owners. Timer callbacks can retire their own wake/lease after navigation; obsolete notifications cannot admit a new panel turn. Safety freshness reads current inventory rather than a stale render cache. Manual supersession does not invalidate durable per-tab retry eligibility across unchanged plugin generation/context.

## Verification

Targeted repository/entry/selection/painted-layout tests cover immutable nested values, structural sharing, scope/generation/incarnation invalidation, single-render eventual progress, exact pin/no-pin retention, cached task entry and fresh action guards. Existing navigation, refresh/loading, fold/bootstrap, abandoned-read recovery, webhook/checks/safety, discovery, row/render budgets and geometry fixtures remain regression gates. Protected `sidebar-refresh` and `git-render-recovery` match current main, including upstream #135 updates; this change does not rewrite them.

Build verifies package-relative imports. Strict OpenSpec validation, diff checks and a tracked-module/alias audit accompany delivery. Historical pre-#127 native receipts remain controls only: no current-head p95/max or native parity claim is part of this change.

## Risks / Trade-offs

- Remaining renderer responsibilities are substantial → name them explicitly as deferred; do not equate this owner extraction with whole-panel purity.
- A retained display can look current while its authority is revoked → keep display-only qualification and fresh asynchronous/action guards.
- Ownership adapters can become stale duplicate APIs → retain only referenced integration paths; test repository/selection owners directly when inspecting their private bookkeeping.
- Native timing is not re-established → report deterministic geometry/operation evidence separately; a future native plan must measure current main and all samples without relaxing budgets.

## Migration Plan

No persistent migration or runtime flag is required. Normal customization packaging includes the independent owners and production selectors. Rollback is a source/package revert, never a private-state reset. Former outcomes 3–5 need a separate approved change against then-current main; their failed stashes are investigative references, not implementation to publish wholesale.
