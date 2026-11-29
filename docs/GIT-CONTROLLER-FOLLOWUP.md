# Deferred Git lifecycle and renderer work

## Owner-approved boundary

PR #126 / `split-git-controllers` delivers only independent repository publication/ordinary entry and independent selection/native-painted retention. The owner explicitly removed former outcomes 3–5 from that PR. They require a **fresh task and approved plan against current main**, including #129/#135 recovery and #136; this document is a handoff, not an unfinished checklist or another implementation change.

Current `main.js` still actively composes coordinator preparation, notices, targeted/webhook/safety reads, rows and geometry. Used forwarding APIs route into the delivered owners. No optional second implementation, failing lifecycle extraction or new transport queue is shipped.

## What was tried

The attempted third outcome extracted `TargetReads`, `WebhookReads`, `SafetyReads` and a coordinator value projection, moved coordinator/notice/enrollment/check preparation toward lifecycle turns, and separated disclosure queries from admission epochs. It reused existing read leases, readers and cadence rather than adding a queue or poller.

After reconciling the work on top of a normal merge of #135, the unchanged **“Each expansion refreshes its repository once”** assertion passed. A further event-lifecycle fix restored mixed-fold timer updates, and busy manual Refresh and durable tab recovery passed. The attempt still had five regressions and was not committed or pushed. Do not adopt it wholesale or interpret these intermediate passes as completed effect separation.

The preserved attempt is based on `b060d0a`, before the subsequent timer-retirement/current-inventory correction in `5733561`. Local investigative backups are stash `dd785328e3cbf52f29f2f6209b27b26bedf3ec0d` and original stash `7746dde7ac93eb559215711d56112d2fe5b32669`. They are not repository dependencies and may not exist on a fresh machine. The task report and ignored `resume-135` logs retain more detail; this document carries the portable result.

## Five remaining regressions in that attempt

| Fixture | Observation | Missing reconciliation |
| --- | --- | --- |
| `git-panel-bootstrap.test.mjs:68` | After simulated native task abandonment and synchronous render, aggregate busy remained true instead of false. | Lifecycle abandonment reconciliation, first-frame publication and manual replacement must agree without restoring render-time owner mutation. |
| `fleet-git.test.mjs:313` | The first stale frame retained a subscription record with enabled true. | Withholding stale display/actions is not equivalent to retiring subscription state; integrate actual provider invalidation and deferred delivery. |
| `git-entry-cache.test.mjs:80` | Remote destination withheld incompatible rows, but old mutable counts remained 19/9 where the fixture expected null. | Make the owner-reset versus immediate pure destination-projection contract explicit and prove both through real lifecycle inputs. |
| `git-safety-paging.test.mjs:46` | Expected one safety request for nine revealed rows, observed none. | An isolated builder no longer armed safety demand; define lifecycle/reveal selection publication without hidden renderer scheduling or arbitrary fixture ticks. |
| `fleet-read-notices.test.mjs:52` | Cold historical failure expected one notice, rendered zero. | Complete coherent cold/error/enrollment preparation and publication. |

These are recorded failures, not reasons to weaken assertions or claim an inherently immovable responsibility. Reproduce them against a freshly planned implementation; do not assume old line numbers or private stash contents describe current main exactly.

## Deferred scope for the fresh plan

- Lifecycle-owned target/webhook/safety demand, coordinator/provider/notice/enrollment preparation, completion-to-publication wiring and whole-panel effect guards. Preserve one writer, admission capacity, discovery waves, bootstrap before saved folds, independent expanded progress, quiet transient handling and fresh recovery from abandoned work.
- Pure row/list builders and explicit geometry/action lifetime interfaces; composition-only `main.js` without moving its entire body into another god object. Preserve native IDs, measurement/probe counts, row heights, scroll/reveal/motion lifetime, actual-painted receipts and fresh post-yield authority. Do not remove a forwarding API while its current consumer still depends on it.
- Explicit selected-remote frame lookup coverage and historical timing correction. #120's final 100% p95/max was **16/22ms**; **19ms** was the 130% maximum. Preserve finalized historical metadata rather than editing it to fit a new claim.
- Fresh exact-head native before/after ordinary/coordinator timings, complete-turn and builder-only costs, actual mounted counts, raw samples, interruptions and paired visual/input parity. The former target was p95 at most 20ms, max at most 35ms and zero interruptions at 100%/130%, without lowering fidelity or caps. A fresh plan must establish its current baseline and acceptance matrix explicitly.

Historical pre-#127 native controls do not validate PR #126's delivered head or a future implementation. No new native performance, screenshot-parity or input acceptance is claimed by the two-outcome delivery.
