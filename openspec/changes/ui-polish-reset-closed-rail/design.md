# Design

## Context

See `proposal.md` for motivation and the two capability deltas for acceptance. The owner-supplied screenshots and updated four-item brief and coordinator's fifth- and sixth-item additions have been read. No runtime reproduction, live GitHub health check or desktop observation has been performed during planning.

Observed source and fixture boundaries:

- `src/plugins/git/mod/pulls.js` owns quiet failure classification, per-read failure age, scope cooldowns, serialized reads and `retryRead()` owner wakes. `aggregate.js` stages deferred entry reads, schedules its wake and retires completed native task leases in `pump()`. `main.js` has separate page, related-PR and checks deferrals, scoped outage projection and manual refresh demand.
- `tests/git-transient-presentation.test.mjs` covers ordinary/coordinator warm retention and a normal successful timer retry, while `git-panel-bootstrap.test.mjs` exercises an abandoned cold coordinator task and explicit Refresh. Neither establishes the cause of the owner's hours-old warm freeze. The screenshot shows a coordinator task list, so reproduce that path first, with ordinary coverage alongside it.
- `src/features/settings/plugins-ui.js` uses the correct Plugins `disclosure()` wrapper but places reset checkboxes in `fieldRow()`'s right-hand widget column. It applies the ordinary row divider to the switch instead of the entire composite setting. The current automatic-reset spec explicitly mandates right-side checkboxes; this proposal deliberately replaces that scenario rather than silently contradicting it.
- `main.js`'s `agentButton()` has ordinary and coordinator branches without a completed-state guard.
- Compact Spaces uses `self_end()` plus `trailingInset(U.control,8)`, while compact Agents uses `self_center()`. Both already have the same control size and radius. Compact Spaces emits the new-space row independently of the machine fold.
- `src/ui/ui.js` owns shared trailing geometry; geometry fixtures include `header-trailing-column`, `agents-dot-column`, `spaces-new-hover`, `usage-settings-layout` and Git row fixtures.

## Goals / Non-Goals

**Goals:** fix the warm retry failure with a failing-then-passing deterministic reproduction before cosmetic edits; retain safety guards and bounded work; make the three UI fixes through their existing shared rendering boundaries.

**Non-Goals:** no Git controller extraction, new polling daemon, admission queue, native patch, reset/spending change, label-stage redesign, deployment or interaction with running terminals. Do not claim the owner's exact runtime cause from screenshots or a synthetic reproduction alone.

## Decisions

### 1. Reproduce and repair warm recovery first

Extend the existing real-controller harness with fake time, mutable PR facts and controllable native task/promise lifetime. Start with a published coordinator list, drive failures until the outage notice is eligible, then simulate timeout or task abandonment while keeping Git shown. Switch transport back to healthy with changed checklist data. Assert dispatch, scheduled-or-in-flight retry evidence, coherent fresh publication, notice clearing and late-result rejection. Repeat relevant paths in ordinary Git, including a header Refresh click while work or cooldown remains.

Trace the failure through existing wake ownership, subscriber/queue tails, native task leases and applicable deferral clearing; change only the path demonstrated by the regression. No specific root cause is claimed yet. Prefer repair in existing `pump`/event/timer lifecycle over a new recurring timer or blanket cache reset. A dead domain owner may retire but its dispatched native reservation must remain governed by the facade. Success must clear only the applicable episode, not unrelated failing scopes. Keep automatic server deadlines and folded/hidden/plugin/context guards.

Render Git Refresh visibly in the shown eligible repository header through busy/outage states, preserving its existing pointer/keyboard action and shared single-latest-demand semantics, except for the brief manual feedback window specified in decision 5. Explicit activation must reach a real fresh read rather than cache-only repaint or indefinite dead flight joining. Do not turn hidden, disconnected or unverified contexts into eligible demand.

Run the new regression and relevant existing transient/bootstrap/busy-refresh fixtures. Commit, push and tick this first outcome immediately once those targeted checks pass, before reset layout or other UI edits. If the reported freeze cannot be reproduced, record exact unsuccessful scenarios and remaining uncertainty rather than asserting a speculative fix.

### 2. Keep reset layout within the generic Settings renderer

Keep `disclosure()`, summary counts, native Checkbox construction, stale callback guards and shared reset labels unchanged. Replace only the account presentation with a top-aligned vertical stack: email at the provider body title edge, then a one-step-indented vertical checkbox list. Derive indent and gaps from shared Settings/UI spacing, with wider inter-account than intra-account separation. Do not alter ordinary unrelated `fieldRow()` users.

Apply the setting boundary to the outer switch-plus-groups composite: suppress its internal switch-row separator when on and draw the normal lower divider after all providers; off retains the standard row. This avoids a bespoke border style and preserves surrounding page anchors. Extend `usage-settings-layout` to include Percentages, multiple accounts, long emails, empty providers, folds and off state at 100%/130% zoom. Update outdated geometry expectations and testing documentation, retaining existing consent and event assertions.

### 3. Localize completed-PR robot suppression

Add an early open/draft eligibility guard in the shared `agentButton()` renderer, ahead of both ordinary and aggregate target lookup, so the absent element also removes the slot in the existing row composition. Exercise closed/merged versus open/draft with a valid live target in ordinary, pinned/coordinator and noninteractive transition variants as applicable. Preserve stage controls, PR height, title hover and navigation guards. Avoid refactoring `main.js` because PR 126 changes it concurrently.

### 4. Share the rail item shell, not its contents

Introduce one compact item geometry helper/definition in `src/ui/ui.js` using existing Spaces positioning and `trailingInset()`. Use it for compact Spaces and Agents, preserving their respective badge, number/status, drag, hover, context menu and captured navigation logic. Compare selected and hover bounds, radius and panel-relative inset through actual render trees at 100%/130%; retain one-/two-digit agent slots.

Move compact new-space emission inside the existing machine unfolded branch, preserving connection checks and machine-icon toggle. Test local/remote and empty/populated machines for collapse, expand, unavailable plus and unchanged expanded sidebar behavior. Folding must not dispatch creation or alter selection.

### 5. Reuse Usage's manual Refresh feedback

`src/ui/ui.js` already exports `refreshButton()`, `startRefreshFeedback()`, `refreshFeedbackActive()` and `REFRESH_MIN_MS = 600`; Usage uses these for rotating, dimmed disabled feedback. Git currently passes `animate:false, interruptible:true`, bypassing that treatment. Reuse the same component, native glyph spin and feedback map/timer for manual Git activation, without duplicating timing or rotation. Background busy state must not drive disabled/dimmed/spinning styling; it retains the current activity line and remains manually interruptible.

Use the shared 600 ms feedback window to gate repeated manual pointer and keyboard activation. Keep actual read settlement/publication independent of that visual interval. Scope feedback to panel/context and retire manual request ownership on completion, failure, abandonment, hide/disable or context change. The existing shared timer must independently restore clickability even if the read never settles; never bind the manual disabled state indefinitely to the broad busy latch. Keep the shared minimum for quick success/failure rather than flashing the icon. The recovery-first outcome still publishes before this final feedback refinement.

Extend shared refresh and Git busy/recovery fixtures: background read enabled at normal contrast; manual click rotates and rejects repeated pointer/Enter/Space activation; quick success/error retains shared timing; a pending or abandoned read cannot keep Refresh disabled past the feedback timer; old-context timers cannot change a newer scope. Update prior busy-click expectations only for this intentional short debounce, retaining one-latest replacement and admission assertions.

### 6. Pin plain read notices outside the list scroller

Reuse the existing Git enrollment/setup footer pattern: `renderAggregate()` appends non-shrinking siblings after the `task-pulls-scroll` flex child, and `liveCIInfo()` owns a `flex_none()` footer with the standard content gutters. This is already a pinned footer without absolute overlay positioning. Compose one read-notice footer using that layout pattern in both ordinary and coordinator panel shells, below the flexible independently scrolling list. Preserve setup/enrollment cards rather than duplicating or moving their actions.

Project current plain outage, sign-in, missing-CLI, access and interrupted-read notices into the footer, retaining repository/tab/authority applicability and existing neutral/error semantics. Remove their inline counterparts and exclude notice-only entries from mounted row/reveal geometry; no fake header or duplicate body notice is introduced. Keep empty/non-repository explanations and cold Loading in their existing body positions. The footer is absent when there are no applicable notices, wraps long text without horizontal overflow, and consumes real layout height so it cannot overlap PRs. Keep independently applicable repository notices truthful and deduplicated in the one footer region; successful recovery removes only its own notice.

Add short-list and long-list geometry cases for both views at 100%/130% zoom: footer bottom meets the panel content edge, list viewport ends above it, scrolling cannot move the notice, long messages remain readable, and removing the final notice reclaims all footer height. Extend notice/recovery and coordinator reveal tests so footer relocation cannot strand a cold notice, exceed row caps or alter restored scroll anchors. This intentionally supersedes the prior header-position rule only for actionable/read-status notices, not ordinary empty/informational body text.

## Risks / Trade-offs

- [Synthetic timing does not prove the owner's exact desktop incident] → report the reproduced chain, fake-clock limits and any remaining manual observation separately; never access the owner's sessions.
- [Retiring a dead logical lease could allow stale publication or release native capacity early] → hold the old promise unresolved through replacement and assert current guards, queue retirement and unchanged native accounting.
- [Outage clearing could hide a sibling failure] → exercise independent read/repository scopes and verify only recovered evidence clears.
- [Generic Settings changes could affect other fields] → constrain layout changes to composite checkbox-group fields and preserve existing disclosure and normal-row fixtures.
- [Rail geometry depends on parent gutters] → compare full panel-relative render geometry rather than only child width attributes.
- [Concurrent Git edits in PR 126] → keep shared renderer guard minimal and recovery edits narrowly tied to the reproduction; resolve actual conflicts without adopting the architectural extraction.

## Migration Plan

No preference schema, consent key or runtime-state migration. Deliver all six outcomes in this one draft PR after plan approval, with recovery first. Run only targeted tests; CI owns broad integration. Do not deploy or restart the desktop. Rollback is the ordinary source/package rollback; saved folds and reset selections remain compatible.
