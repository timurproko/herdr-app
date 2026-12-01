# Design

## Context

See proposal.md for motivation. Read-only inspection found:

- The supplied `herdr-paste-1796109969234368500.png` shows This computer with coordinator/xrbuild expanded and pc2 with coordinator count 5 and a right-pointing chevron, while a .xrbuild shell is open. Later supplied images show the expanded pc2 children. These are symptom context, not a reproduction of the error.
- `Spaces.ordered()` filters rows through `shown`/Git readiness/a 1500 ms age gate before `projectLinkedRows()`. That helper validates links against only the supplied rows. If an endpoint is filtered out, a valid native relation cannot survive that projection.
- `spaceBlockKey()` includes every child ID and the aggregate binding. Crew's binding also includes its child population. A newly verified child therefore changes the saved fold key, even when coordinator, home and owner are unchanged. This establishes a disclosure-continuity defect by inspection; it does not yet prove the reported sibling placement or rendering error.
- Before Crew publishes a new link, `projectLinkedRows()` treats that child as independent. There is currently no explicit pending-child presentation state at this boundary.
- Agents already projects the full native space list and intentionally ignores Spaces' parent folds when ordering its own folder/name groups. It must not be changed to consume only visible Spaces rows.
- No exact JavaScript exception or native rendering error text has been reproduced. Do not equate any of these findings with that error without a failing render fixture or native log.

## Goals / Non-Goals

**Goals:** Keep structural membership, disclosure and drawing as separate phases; keep an established parent's fold stable through enrollment; cover split publications and missing endpoints through actual renderers.

**Non-Goals:** No new layout, worker-spawn mechanism, broad generic tree engine, host rebuild, live Crew mutation, live deployment, Core-document edits or additional recurring reader. No change to native shortcut numbers, selection-driven auto-disclosure, compact membership or Agents' independent fold policy.

## Decisions

### 1. Capture structural input before filtering drawing rows

Build attachment from a single captured full native snapshot plus provider presentation facts, then derive drawable/hidden rows. Endpoint readiness must not turn a structurally connected row into a root. Render each native identity at most once; missing endpoints and refused relations remain guarded domain cases, not exceptions. Keep native index separately from projected/visible position.

Alternative rejected: sorting a transient sibling under the parent by numeric index. That changes neither ownership nor hidden-child filtering and could advertise incorrect shortcuts.

### 2. Separate disclosure identity from reorder membership identity

Use exact machine, coordinator and validated owner/home identity for disclosure continuity. Retain the current complete membership/binding snapshot for gesture capture and acknowledgement guards. Do not weaken `captureSpaceBlock` or `SpaceBlockCommit` to keep a fold working. Restore valid legacy folded records by matching their validated coordinator scope; persist bounded local disclosure data outside render. Different owner/home identities must not inherit folds. Membership-only additions/removals should.

Alternative rejected: using the parent space ID alone, or changing the shared block key globally. The former can leak folds across coordinator replacement; the latter weakens safety-sensitive reorder identity.

### 3. Defer identifiable pending enrollment without granting attachment

Have the existing provider/registry presentation boundary expose a narrow pending-member fact for exact machine-qualified native worker placement in the established coordinator's adoption scope. Before pane/terminal publication, the canonical adoption-derived automatic space ID identifies a provisional slot; once terminal labels arrive, exact native membership and placement-label validation replace that provisional evidence. Display names or a role hint alone are insufficient. Native proof exposed the earlier pre-label slot as another sibling-flash window, so this staging is required even before the terminal is visible. While the existing verification lifecycle is reconciling that candidate, do not publish it as an ordinary expanded-sidebar sibling. Keep the prior verified block and count; only accepted links increase the count. Successful verification publishes the new block atomically and applies the established fold. Completed negative evidence for fully identified membership releases the candidate as ordinary; status read before that slot's terminal exists cannot establish negative membership. Disablement removes deferral immediately. Failure/timeout retains prior verified presentation and existing retry behavior, not invented membership or an extra scheduler. Unknown spaces without sufficient evidence keep ordinary behavior.

This explicitly adds pending-arrival deferral to the existing first-verification rule: unverified candidates are not nested or given inherited colour/operations. They are only held out of top-level drawing during reconciliation of an established home. Compact native navigation remains available. No persisted task inventory or pending action replay is introduced.

Alternative rejected: increasing the fixed 1500 ms delay. Crew verification can legitimately take longer; a timer cannot establish ownership.

### 4. Reproduce the rendering error rather than hiding exceptions

Use staged full snapshots and the real Spaces/Agents renderers: space before pane/terminal, labels before status, parent readiness lag, delayed links, membership replacement, missing parent/child, selection and folding between publications. Assert unique rendered IDs, finite truthful badge indices and complete render calls at every step. Record the exact thrown/native error and minimal sequence if reproduced, then fix that path with local structural guards. Do not add a blanket catch that silently drops all rows. If no exact error can be reproduced, retain the transition regression guards and explicitly report that remaining gap instead of claiming the person's error was fixed.

### 5. Share the arrival scenario, not Spaces' visibility policy, with Agents

Extend the existing grouping fixture to run the same local/pc2 sequence. Agents continues sorting groups by the full structural space order, retaining its own folds/counts and folder grouping. Change its production renderer only for a demonstrated defect.

## Risks / Trade-offs

- Pending detection could hide unrelated spaces → Require exact structural same-home evidence; unrelated, ambiguous and cross-machine cases get explicit negative fixtures.
- Fold migration could carry authority or disclose a different owner → Migrate presentation only against validated scope; retain complete gesture membership and fresh-action gates.
- Arrival could select the worker and legitimately unfold the parent → Separate unchanged-selection enrollment from the existing explicit-navigation test.
- Synthetic render mocks may miss native deferred errors → Adapt the verified 0.1.18 disposable fixture pattern where available, recording native logs and proof pictures outside the checkout; otherwise report the limit.
- No proven exception yet → Treat error reproduction as a bounded targeted investigation and report honest results, never invented error text.

## Migration Plan

Preserve existing bounded local fold records and provide compatible restoration of matching legacy scope. No portable preference, Core state, SDK or Crew wire-version migration. Normal source build/deployment remains unchanged; rollback restores the old source and leaves unrelated user/runtime data untouched.

## Targeted Validation

After approval, add one focused arrival fixture using the existing fleet/project/Spaces harness and extend Agents grouping coverage. Run only these and relevant `fleet-project-spaces`, `fleet-reorder`, `agents-grouping` and `spaces-worktree-layout` tests. Attempt disposable native local/pc2 transitions only with the verified host fixture, no real worker spawn. Stop every started app/Core/server and keep proof output in the task folder before reporting. Implementation results and commands are recorded in docs/TESTING.md and the task report; the initial plan ran no product test or native instance.
