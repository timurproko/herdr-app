# Design

## Context

See `proposal.md` for motivation. Two observed causes are independent:

- `src/shared/plugins-update-model.js` composes provider/machine prose for pending, active, failed, unchecked, missing-runtime and absent states. `pluginUpdateRow()` consumes it and preserves the previous description during a scan. The model also supplies successful-check feedback eligibility to discovery.
- `src/features/settings/main.js` calls forced discovery during initialization on Updates and when its navigation item is activated. In contrast, `src/features/workspace-chrome/main.js` already passes `refreshPluginUpdates()` to `initCustomizationUpdates()` as the mounted background `onCheck` callback. The discovery controller has its own freshness deadline, lease and machine-qualified facts.

Footer/menu and Updates sidebar dots read `pluginUpdateAvailable()`, which derives availability from connected pending rows, not display prose. The discovered plugins path has no independent corner-toast composer. Existing notification consumers must still be audited during implementation for any equivalent note before declaring that surface clear.

The current lifecycle spec intentionally requires provider/machine notes. The delta replaces those requirements rather than silently changing implementation against the old contract.

## Goals / Non-Goals

**Goals:** Fix presentation and trigger ownership at their sources, preserve authoritative per-machine evidence, keep normal optional absence quiet and retain genuine failure visibility.

**Non-Goals:** No new UI, information message, installation option, scheduler, transport, native patch, deployment or preference change. Do not repair unrelated Custom deployment-result wording.

## Decisions

### Shared plain status projection, not string filtering in the renderer

Replace plugin-specific prose in `plugins-update-model.js` with existing short status patterns: unchecked, checked-at current, update available, updating, check failed, update failed and unknown outcome. Keep the existing row/slot markup, title revision and previous-description retention. Do not filter strings matching Trello or a particular machine: structured states must work for every provider and older stored diagnostic text must never leak.

Preserve action authority, batch state, recorded results, explicit feedback and failure precedence independently of the shorter prose. Real failures remain visible even beside retained verified pending availability. Missing setup alone cannot create a warning, pending update or dot. Keep logs/results available through their existing mechanisms; add no diagnostic control.

### Ordinary absence is neutral, uncertainty is not success

Use structured not-installed/not-set-up evidence, including `RUNTIME_MISSING`, to distinguish ordinary absence from actual check failures. Update discovery completion accounting and presentation together so an all-absent successful discovery can produce a plain checked-at result without implying installation. Do not reinterpret arbitrary MODULE_NOT_FOUND, permission, identity or transport text as ordinary absence. Preserve captured identities, obsolete-read guards and uncertain-write refusal.

A true absence must not manufacture pending availability. A failed or uncertain recheck must still retain earlier verified pending evidence; shortening the status must not erase a real available update or authorize replay.

### Settings reads cached facts; mounted chrome owns automatic discovery

Remove the forced Settings initialization and navigation calls rather than replacing them with non-forced calls: a stale cache would otherwise still start work on opening. Machine-selector changes must not dispatch Updates discovery. Keep `pluginUpdateRow()`'s explicit forced Check now action and the existing mounted-chrome background callback, freshness gate and single-flight lease. Native hourly and Custom background scheduling stay unchanged; do not introduce a separate timer.

A cached current row is immediately idle/actionable unless a genuine scan, batch or existing brief manual-check confirmation is already active. An empty cache shows Not checked with Check now. Background completion does not arm manual confirmation. Discovery keeps its local-first connected-machine inventory regardless of the currently selected Settings machine.

### Related backlog symptom is a separate path

`crew backlog show update-row-after-trello-skip --full` identifies `src/shared/customization-update-model.js:71`. That model projects a durable deployment `trelloSkipped` flag before later main-check results and can mask them. It is not called by plugin discovery or `pluginUpdateRowState()`: only the generic sentence punctuation helper is imported across these files. Leave this backlog item open and document that finding in the report, as the brief requires for a different path.

## Risks / Trade-offs

- [Silencing genuine failures while removing optional setup notes] → Assert exact current text for known absence and exact plain failure text for real check/update failures, including remote pc2 and retained legacy error facts.
- [A cache-only navigation change accidentally removes background checks] → Drive the actual mounted scheduling callback and explicit button in targeted fixtures; assert discovery starts there but never from initialization/navigation/selection.
- [Missing-provider states affect buttons or badges despite plain text] → Exercise the controller and existing Settings/footer/menu marker consumers, including all-absent results and independently pending native/Custom updates.
- [Race between navigation and an already-running scheduled check] → Preserve the shared lease and truthful Checking feedback; navigation must neither initiate nor cancel that check.

## Migration Plan

No schema or installed-state migration is needed. Implementation updates canonical source and its tests/docs, then publishes through the normal branch and draft PR path. Existing shared facts are interpreted safely by the new projection. No live deployment is part of this task; reverting the source change restores prior behavior without rewriting runtime state.

## Targeted Verification

Extend the existing row, partial/evidence, callback-context and update-marker fixtures plus the real Settings initialization/navigation harness. Cover local and pc2 absence, all-absent discovery, cached current/failed/unknown results, genuine update failure and uncertain outcome, inactive/active scans, page re-entry, machine selection, scheduled discovery and explicit Check now. Run only the affected test files, not the full suite. Use a disposable UI fixture if needed; keep pictures/scratch in the crew task folder and stop any started instance before reporting.
