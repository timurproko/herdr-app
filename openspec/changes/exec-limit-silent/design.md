# Design

## Context

See proposal.md for motivation. The branch starts at `04a9335` (PR #119).

Observed source evidence:

- `src/integration/herdr/host.js` forwards `exec` directly; there is no shared admission or capacity handling.
- `src/shared/settings-requests.js` limits Settings groups to two and command transports to four. `docs/PLUGIN-UI.md` records Core v0.1.22's sixteen-slot pre-spawn refusal. These limits do not cover other panels or independently loaded copies.
- Git adds per-repository coalescing in `pulls.js` and three aggregate readers, but its `retireObsolete()` removes JavaScript ownership without proving native process completion. `main.js` recovers completed view Tasks; a completed view alone is not a native-exec completion witness.
- `tools/build.mjs` injects a separate facade copy into each sandboxed mod. A module-local semaphore would therefore not create an app-wide limit.
- The reviewed SDK fixture `tests/fixtures/palette/herdr-0.1.18.d.ts` exposes `exec(command,args,{cwd,on,timeout})`, a 30-second default and a 600-second cap, but no cancellation signal or process handle. Do not invent a native kill API.
- `src/shared/panel-state.js` already uses cross-mod sessionStorage for session-only coordination. Durable shared state is not an acceptable home for commands, credentials or a replay queue.

These facts establish missing common admission and potential abandoned-work amplification, not a proven historical native leak. Implementation must use deterministic contention and abort traces to distinguish the contributing paths and document the measured cause rather than assert that the screenshot proves a leak.

## Goals / Non-Goals

**Goals:** Bound actual native work, not only awaiting promises; preserve routing and action authority; make capacity contention an internal scheduling state; retain existing feature publication policies.

**Non-Goals:** Raise Core's cap, manage agent execs outside the app, change polling cadence globally, add a daemon, replace native binaries, deploy to a live home, cancel user terminals, persist pending commands or retry uncertain writes.

## Decisions

### 1. Put admission at the sole native exec boundary

Add a canonical integration helper used by the facade and injected alongside it by normal and temporary-mod packaging. All exec calls use it by default; optional caller metadata supplies current-generation checks, owner completion and task-clock waiting without leaking private options to native exec. Audit every exec producer, including wrappers passed through the plugin API, rather than only Git's visible failure path.

Use one app-session execution ledger with opaque request/owner tokens and synchronous claim/recheck admission through the existing cross-mod session primitive. No await may split a claim. Active accounting is shared across isolated module graphs, duplicate mounts and facade replacement. Keep commands, arguments, callbacks and credentials private to their callers; shared records contain only bounded scheduling metadata. Admission is FIFO among eligible requests, capped at eight across routes, leaving headroom below sixteen.

Cross-copy exclusion is an acceptance gate: demonstrate the host primitive's synchronization semantics and exercise independent module graphs, not merely several callers of one imported module. If the primitive cannot serialize a relevant host execution context, centralize the same ledger behind one owner/broker before claiming this outcome; independent per-mod quotas are not a fallback.

Rejected alternatives: per-feature semaphores do not compose; eight slots per mod still oversubscribes; catching text only in Git masks the symptom without controlling demand.

### 2. Separate caller retirement from native completion

Each ticket has queued, dispatched and retired states. A current-generation predicate prevents obsolete queued dispatch and follow-ups. Native timeout is always finite and follows the caller's existing allowance, using the SDK's bounded default where omitted. Normal success, rejection and safe pre-start refusal retire an active claim exactly once.

Owner abort removes waiting demand but does not immediately erase a dispatched reservation. If JavaScript cleanup is skipped, recover that reservation only after a native completion witness or the verified native timeout/release boundary, with a conservative delivery margin. Audit Core/App timeout and cancellation semantics specifically before selecting that bound: a JavaScript timer or `Promise.race` alone does not stop a process or prove release. Deterministic abort fixtures must hold the simulated native slot until the proper boundary and reject over-admission.

Because the public SDK has no cancellation handle, cancellation means preventing queued work, publication and follow-ups; already-dispatched work remains accounted for and bounded by native timeout. Do not kill unrelated processes or represent a retired UI request as a cancelled native exec. If native timeout cannot provide a safe release bound, report that host limitation instead of silently reclaiming a potentially active slot.

### 3. Preserve domain coalescing and bound catch-up demand

Keep Git's repository/PR read identities and Settings' group-level admission, but make their actual exec submissions pass through common admission. Thread current/owner metadata through Git root, footer, targeted/page/safety reads, fleet, Files, Usage and remaining exec-producing lifecycle adapters. Repeated equivalent read triggers join current work or replace one pending catch-up; do not generically deduplicate commands that may mutate state.

Context change, close, hide or disablement retires queued refresh subscribers and rejects late publications. Existing intentionally continuing explicit operations, such as a confirmed recycle or detached update launch, keep their captured authorization and unknown-outcome rules. Preserve PR #119's read-admission gates: a common queue must not wake collapsed or hidden groups into new Git reads.

### 4. Handle capacity refusal once, before consumer result/error handling

Recognize the exact native pre-start capacity rejection and the documented outer RPC unavailable envelope. Reuse the strict Settings distinction between an outer refusal and child stdout/stderr. Normalize classification in the common helper; Settings delegates to it instead of maintaining a competing retry loop.

A proven refusal releases the unused admission, waits 100 ms doubling to a two-second cap, then rejoins the tail while still authorized. Share refusal cooldown across relevant competing copies so many callers cannot create a retry storm. Do not expose the refusal result or raw exception to callers. Long contention leaves the current request pending without occupying a native slot; obsolete demand cancels instead of retrying forever.

Warm UI keeps confirmed content; cold UI keeps its normal pending feedback. No success/empty result is fabricated. Real spawn, timeout, transport, authentication, permission and child failures retain existing actionable handling. Only proven non-start is safe retry permission for a mutation; all uncertain submitted writes remain single-dispatch.

### 5. Prove the mechanism with focused fixtures

Add a shared scheduler/facade regression harness with fake native slots and controlled task clocks. Load at least two independent facade module graphs over the same runtime store. Cover bursts beyond sixteen requests, fairness, route capture, continuous capacity refusal, recovery without a new event, cross-copy replacement, aborted owners, skipped finally, timeout completion, duplicate retirement and uncertain mutations.

Extend focused Git presentation tests for warm root/page/targeted/aggregate contention and cold pending behavior, plus representative non-Git consumers and Settings queue compatibility. Verify no raw capacity text in rendered trees or notices and no collapsed-group reads. Add packaging/import-boundary assertions so every generated facade can resolve the helper. Run only tests for changed areas; no full local suite or live Core operations.

## Risks / Trade-offs

- [Eight global slots may reduce throughput across independent machines] → Prefer a conservative real bound first; preserve fair admission and captured routing rather than guessing Core's scope.
- [Native cancellation can bypass JavaScript cleanup] → Keep dispatched reservations through verified native completion bounds; test abandoned native work, not just rejected promises.
- [A shared storage read/write protocol may not be atomic in every host context] → Verify serialized claim semantics and duplicate-mount exclusion; require single-owner serialization where necessary.
- [Broad text matching could replay an accepted write] → Accept only proven outer pre-start capacity facts and add hostile child-output/uncertain-action regressions.
- [Extra queuing can trigger existing consumer deadlines] → Distinguish admission wait from execution time, retire superseded requests and preserve last-good content without granting writes another attempt.
- [Other native or agent clients can still occupy all sixteen slots] → Leave headroom and retry silently with backoff; do not promise exclusive ownership of Core.

## Migration Plan

After plan approval, implement the three outcomes in tasks.md in order, with targeted tests per outcome. Publish through the repository's existing branch/PR path; do not deploy or restart a live app for this task. Normal guarded customization deployment packages the shared helper with every facade; rollback restores the previous owned payload without durable queued jobs to migrate. Update architecture, Settings capacity and testing documentation to distinguish shared native admission from retained feature-level coalescing.
