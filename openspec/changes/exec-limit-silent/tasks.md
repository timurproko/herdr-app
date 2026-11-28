# Tasks

## 1. All app exec callers share bounded native admission and safe lifecycle accounting

- [ ] 1.1 Record the concrete exec amplification paths and native timeout/slot-release semantics in architecture documentation; demonstrate the failure with a focused fake-Core contention and abandoned-owner fixture, distinguishing observed missing admission from any proven leak.
- [ ] 1.2 Implement one session-wide eight-slot FIFO admission helper at the host facade with captured routes, finite native timeouts and exactly-once retirement; verify peak actual native concurrency across independent facade module graphs, duplicate mounts and replacement copies.
- [ ] 1.3 Preserve dispatched reservations through owner abort until verified completion/timeout and recover abandoned waits without depending on finally; verify skipped-cleanup, slow completion, timeout, start rejection and duplicate-retirement cases never over-admit or deadlock.
- [ ] 1.4 Inject the helper with every packaged and temporary facade and document the runtime-state/privacy boundary; verify host-facade and focused packaging/import-resolution assertions.

## 2. Superseded refreshes stop before dispatch and equivalent reads do not pile up

- [ ] 2.1 Thread current-generation and owner/task-clock metadata through Git root/footer/page/targeted/aggregate reads; verify queued navigation, hide, disable and close discard obsolete work and preserve PR #119 collapsed-group admission.
- [ ] 2.2 Audit every remaining exec producer, including Files, Settings, Crew/fleet, Usage, profile discovery, updates and plugin/explicit-action wrappers, and connect appropriate captured lifetime guards; verify representative local/remote queues cannot dispatch obsolete reads or reroute commands.
- [ ] 2.3 Coalesce equivalent read triggers into one active read plus at most one pending catch-up without deduplicating explicit mutations; verify repeated lifecycle/manual/webhook bursts and independent subscribers remain bounded.
- [ ] 2.4 Update lifecycle documentation with cancellation versus native-timeout guarantees and intentionally continuing explicit operations; verify focused lifecycle tests retain late-reply rejection, existing action authority and unknown-outcome handling.

## 3. Capacity contention retries silently while confirmed content and write safety remain intact

- [ ] 3.1 Centralize strict native pre-start capacity classification and shared capped exponential backoff in the exec helper, removing competing Settings retry ownership where appropriate; verify exact thrown/enveloped refusals recover without another event and child-output lookalikes never grant replay permission.
- [ ] 3.2 Keep Git root/page/targeted/aggregate and representative non-Git consumers pending with last-good content during contention; verify warm rows/counts/pins/paging and confirmed Settings facts remain, cold feedback stays ordinary pending, and no raw capacity text reaches rendered notices.
- [ ] 3.3 Preserve genuine non-capacity failures and submitted-mutation uncertainty; verify transport errors, timeouts, permissions and lost acknowledgements never automatically replay writes, while proven pre-start retries recheck captured authorization.
- [ ] 3.4 Update Settings capacity and testing documentation and run only touched-area scheduler, facade, packaging, Git and representative consumer regressions; record exact targeted commands/results and any remaining host-proof limitations without running the full local suite.
