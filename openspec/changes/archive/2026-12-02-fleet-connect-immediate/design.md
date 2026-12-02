# Design

## Context

See proposal.md for motivation. Investigation used the current checkout and read-only installed Crew source at revision `a38382553813e085096effe7a7f6edcb789e14b3`; no worker, server or native app was started.

### Observed arrival and recognition sequence

1. Crew `launchWorker` reserves a `preparing` task with `workerSpace` and `terminal:null` before launch (`crew.mjs:2226-2290`). `makeWorkerSpace` uses `fm-crew-<tag>`, `-project-<project>` or `-self` (`2207-2210`).
2. `launchTaskTerminal` persists a launch intent before calling Core (`1998-2005`). `startTerminal` supplies `crew.task`, `crew.home`, `herdr.space` and placement-v1 labels in the original `hc run --bg` call (`1956-1972`). There is no separate app-side request to create this Crew space: native adoption of the labelled terminal publishes the automatic space, its panes and terminal metadata to the host snapshots.
3. The task's concrete terminal address is persisted only after `hc run` returns (`2007-2014`), followed by `working` publication (`2352-2370`). Thus a task record exists before space creation, but the joinable task-terminal address can lag native space/terminal arrival. This is a real Crew/Core publication window, not evidence that Crew creates a space before recording any task. Do not change Crew.
4. Herdr's `bindFleet` (`src/plugins/crew/fleet.js:115-159`) requires recorded status owner/task addresses, exact live machine-qualified terminal-to-pane-to-tab-to-space membership, matching task/home labels, canonical adoption ID and valid placement. Per-project binding additionally needs authoritative task project evidence; combined binding accepts minimal status without projects.
5. The mounted Spaces lifecycle runs every 250 ms (`src/features/spaces/main.js:97,125-138`). Crew verification uses the shared read lease and normally a ten-second healthy TTL (`fleet.js:6,380-416`). A relevant signature change can dispatch sooner, but native creation, transport/decoding and task-address publication are not an atomic UI transaction. A read during preparation can legitimately lack a joinable worker.
6. Existing `fleetPendingLinks` iterates only `savedDisplays()` (`fleet.js:196-214`), and `enrollmentMembers` immediately needs `identity.adoption` (`164-169`). Owner-only verification has no adoption and `nextDisplay` saves no pair without a child (`254-270`). Consequently the first worker has no pending marker even with complete labels. `Spaces.ordered`'s ordinary readiness hold ends after Git metadata or 1500 ms (`main.js:305-320`); it is not an attachment-readiness gate.
7. `visibleRows` suppresses pending rows, not ordinary unlinked rows (`main.js:338-340`). Successful later verification finally supplies a link and the row jumps under the coordinator.

### Reproduction evidence

A scratch fixture outside the checkout loads the actual packaged Crew provider/registry and full Spaces renderer. For each of local/pc2 × combined/per-project it verifies an owner with zero tasks, then publishes the first automatic space, its terminal labels, and finally matching status. All four cases draw an ordinary row with no connector on the first frame and on the complete-label pre-status frame, then draw a child connector after status. The existing `tests/spaces-child-arrival.test.mjs` passes 64 renders because it verifies a first child before testing arrival of another; it never exercises the missing-history path.

## Goals / Non-Goals

**Goals:** First rendered expanded row is attached when verification completes within the short arrival budget; a recognized provisional row waits instead of painting detached. Cover first and subsequent workers, combined/project/mixed placement, local and ready remote machines, without hiding any unresolved row indefinitely.

**Non-Goals:** Alter Crew's launch ordering or status schema; invent verified links from role hints or space IDs; move native spaces/tabs/terminals; change compact navigation, operational authority, saved colours or folds; reduce the healthy polling TTL globally; deploy to the live desktop.

## Decisions

### 1. Separate provisional arrival from remembered attachment

Extend Crew's presentation-only pending contribution to recognize canonical automatic IDs for the unique live, routed coordinator candidate on the same machine even without `custom.fleet.display`. Decode the reserved automatic-ID grammar without display-name matching; use available exact terminal membership and placement labels to reject explicit conflicts. Preserve the stricter established-home path when validated adoption is available. A provisional slot is only a reason to postpone drawing, never proof that it is attached.

Keep this behind `presentation && pending` in the registry. Ordinary workspace links, Git inventory, child counts, colour permissions and move/navigation actions continue to require their existing verified evidence. Ambiguous owners, duplicate/cross-machine membership, malformed placement or explicit home conflicts must not gain provisional authority. Without a uniquely routed coordinator, leave spaces ordinary rather than guess a parent.

Alternative rejected: drawing a connector from native labels alone would weaken the recorded-task identity boundary. Requiring saved attachment history repeats the defect for a first worker.

### 2. Bound row withholding to three seconds

Track the original arrival deadline in Spaces' transient view state, keyed by machine-qualified native space and coordinator identity. The render path must be able to apply a pending gate synchronously even when a native model update precedes the next 250 ms lifecycle turn. No render-time IO, shared writes or new polling timer. Record/retire lifecycle bookkeeping and service expiry on the existing timer; repeated renders and metadata publications do not extend the first deadline.

Within three seconds of first recognizing the slot, verification either yields a child inside its parent's block, or the row is released as ordinary. Explicit incompatible evidence releases immediately. A task still preparing without its address, or a result predating native/label publication, is not definitive rejection and cannot prematurely expose the row. Preserve coherent fully identified negative-result handling where it genuinely disproves membership rather than witnessing incomplete launch publication.

Once fallback releases an unresolved slot, refreshes/partial labels must not repeatedly hide it. Retire the release marker only when the slot disappears or its actual coordinator/native identity is replaced. Existing verified children never acquire this timeout; their remembered attachment and outage behavior remain unchanged. Attachment or Crew off immediately bypasses all holds; compact rail keeps every native badge throughout.

Alternative rejected: hiding provisional slots until eventual success can conceal a native space indefinitely. A fixed unconditional sleep delays all spaces and does not resolve identity.

### 3. Reconcile arrival on existing lifecycle demand

Include provisional arrival facts in dependency invalidation, including an owner-only/no-child context, so a first worker is not stuck behind a successful empty snapshot's ten-second TTL. Coalesce through existing machine read leases and preserve generation/token checks. While a recognized candidate is awaiting task-address publication, allow at most two additional arrival rechecks, due 500 ms and 1500 ms after first recognition, only after preceding work settles and within the three-second window. They are read-only, serviced by the existing 250 ms lifecycle, and neither bypass transport capacity nor queue behind an active lease. If the read is still busy at the deadline, simply release presentation; normal verification continues.

This bounded arrival demand handles the Crew post-Core address window without changing healthy polling or repeatedly treating transport failure as absence. Successful verification publishes display and membership coherently; stale replies cannot release or attach a newer candidate.

### 4. Assert every intermediate rendered frame

Extend the production-renderer fixture before a first child has ever been verified, not only after seeding `DISPLAY_KEY`. Sample space-only, pane-only, partial labels, complete labels with preparing/missing task address, pending reads, and successful verification. For all four machine/mode combinations the row must be absent while provisional and its first visible expanded row must contain the real child connector; checking eventual attachment alone is insufficient.

Use a fake clock for the three-second release, repeated labels/renders, bounded rechecks, hung/failed reads, early status, obsolete replies, removal/recreation, off/on and collapsed-parent cases. Preserve compact badges/native indices, existing remembered/fold semantics, rejected identities and action-link exclusion. Update README, architecture and testing guidance to distinguish new bounded cold-arrival holds from durable verified presentation.

## Risks / Trade-offs

- A native space can deliberately reuse Crew's reserved ID grammar → hold only against a unique same-machine coordinator and consistent available metadata, never attach it provisionally, and release within three seconds.
- Verification can exceed three seconds, especially remotely → bounded visibility takes priority after that deadline; an unresolved row becomes ordinary and may attach later. The no-detached-first-paint guarantee applies to successful enrollment inside the budget, not an impossible guarantee during indefinitely unavailable ownership data.
- A preparing snapshot may look empty → distinguish incomplete task publication and retain the original budget; use bounded lifecycle rechecks rather than globally shortening healthy polling.
- Render notification can lag sleep or a blocked UI → deadlines are checked on resumed lifecycle/render; do not claim a wall-clock repaint while the app cannot run.
- Transient state grows with arrivals → prune disappeared identities and bound bookkeeping; do not persist tasks, inferred relations or retry jobs.

## Migration Plan

No durable schema migration. After approval, implement through the existing customization source/build path with targeted tests only. Publish the draft implementation without live deployment. Rollback reverts the change; no Crew records, native documents or user preferences need repair.
