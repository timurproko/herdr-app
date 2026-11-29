# Design

## Context

See proposal.md for motivation and the native reproduction limitation. Read-only inspection found:

- `plugins-updates.js` starts both tasks as `cx.spawn(async taskContext => ...)` but progress and finally notifications still reference the outer synchronous `cx`. The spawned callback context is already passed to inventory and provider request clocks. This is an observed lifetime violation, not yet proof of the complete native failure chain.
- `pluginMachineContext` captures machine identity and a request sleep function. `checkPluginUpdate` uses the same task for admission. Ordinary Settings checks and fixes in `plugins-ui.js` generally shadow `cx` correctly; they still need the requested focused audit across rechecks and captured closures.
- PR 124 introduced `ExecClock`, storing a View init context for later sleeps. Its documented assumption about asynchronous validity must be checked against the actual host SDK and a strict regression before deciding whether the update path needs a clock repair.
- The model's batch failure formatter embeds `row.error`; the discovery controller saves exception text as `detail`, and old failed outcomes can remain after subsequent checks. Sanitizing only newly caught errors cannot protect an already persisted row.
- `recordPluginUpdate` sets pending for any `update:true` plus fix callback even if status is error, while `knownUpdate` rejects error status. This inconsistency permits invalid provider results to manufacture pending state. Ordinary unknown reads intentionally preserve earlier confirmed pending evidence.
- Trello already supplies `problem: RUNTIME_MISSING` for a structured transport refusal and `status:missing, update:false` for a successful missing-runtime probe. The aggregate currently drops structured problem evidence.
- Plugin passive checks are hooked to Custom's existing mounted-chrome scheduler, not a new hourly plugin timer. Cover an hour-later callback without changing this cadence or the native hourly explanation.

## Goals / Non-Goals

**Goals:** Repair actual context ownership rather than hide the exception; keep provider failures independent; make both legacy and fresh failure presentation safe; keep update authority distinct from errors and setup absence.

**Non-Goals:** No native binary/SDK modifications, global context-lifetime refactor, new timer, remote setup, actual provider updates during reproduction, deployment from this branch, preference changes or weakened uncertain-write guards.

## Decisions

1. **Use the current callback's asynchronous context.** Replace outer-context uses in spawned discovery/update work and audit request clocks, recheck callbacks and scheduler handoffs along that path. Capture plain identity/configuration values, not a synchronous host context. Consult the installed host API declarations when available. Never suppress stale-context exceptions as the repair, invoke saved render/init contexts later, or assume that an arbitrary object spread makes a native context durable. Touch the shared clock only if the update-path regression demonstrates its lifetime defect.
2. **Test context validity explicitly.** Extend the harness or add a focused fixture whose synchronous contexts expire at callback return and whose spawned contexts are distinct and remain valid only for their task. Exercise a local provider and a ready remote machine, a second completed check, and the actual passive scheduler callback after advancing one hour. Assert every context use, provider completion and released scan/batch ownership; an error swallowed into a failed row must still fail the regression. Existing tests pass one immortal object as both parent and task context, masking the observed defect. Add real-provider wiring coverage where practical rather than relying solely on an invented provider.
3. **Carry bounded failure reasons, not raw presentation strings.** Preserve the provider's positively identified runtime-missing classification through aggregate publication, without treating generic stderr or permission/identity refusals as installation absence. Render fixed check/update/unknown-outcome sentences using provider and captured machine labels. Sanitize in the renderer as well as publication so older persisted raw errors cannot leak. Keep concise partial successful results and avoid duplicate failure sentences.
4. **Unify verified availability transitions.** A trustworthy available result needs non-error status, explicit `update:true` and a callable declared update action. Use that predicate consistently for publication, dots, row action and batch target selection. Errors and unknowns preserve only earlier confirmed pending facts; authoritative current/absent checks retire them. Keep preflight, plugin enablement/confirmation, machine readiness and unresolved-write ownership checks. Do not clear all previous pending facts merely to make the screenshot's Update disappear: a real earlier verified update legitimately retains Update after a failed recheck.
5. **Preserve PR 121 feedback as independent behavior.** Keep title revision provenance, the row's description snapshot during checks and completion-based manual confirmation. Passive, failed and retired reads must not arm confirmation. Use existing tests as compatibility coverage rather than rewriting expected behavior to fit the fix.

## Risks / Trade-offs

- [No native desktop or configured peers in this session] -> Record reproduction as blocked; obtain the screenshot environment before implementation's real-provider reproduction. Do not install an App or invent pc2 to manufacture evidence.
- [A context regression fixes notifications but misses an admission-clock failure] -> Include delayed request/admission and preflight/action/recheck continuations, and review the shared clock's actual API semantics.
- [Historical pending facts have no explicit provenance version] -> Keep previously confirmed evidence per the existing spec, reject fresh error-derived availability, and cover retained facts separately from failed-first-check cases; avoid deleting runtime state wholesale.
- [Generic sanitization hides a useful failure cause] -> Keep the row intentionally quiet; preserve structured missing-runtime and unknown-write distinctions without exposing raw exceptions.
- [Passive scheduling fixtures accidentally test only direct calls] -> Drive the registered scheduler callback and verify read-only discovery rather than invoking refresh with force alone.

## Migration Plan

No persistent schema migration or provider installation is required. Deliver source and focused tests through the normal publication PR only after approval. Existing stored raw errors are rendered safely without rewriting unrelated shared state. After merge, normal published-main customization delivery installs the change; rollback uses the existing owned-output recovery path. Never restart Core, desktop, terminals or agents as part of this task.
