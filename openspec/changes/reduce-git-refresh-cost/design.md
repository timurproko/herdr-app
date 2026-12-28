# Design

## Context

PR #218 found about 8 Git builds and 4,800 host calls per second during Refresh. Four unrelated shared writes per second raised quiet Git builds from 3.2–3.3 to 7.0 per second. A retained native child stayed on the wrong selection; revealed rows must also stay mounted because native scrollbar motion can bypass JavaScript. After approval, fast-forward or merge current `origin/main` into this task branch and verify it contains merged PR #218 before writing code or taking the baseline.

## Goals / Non-Goals

Lower Custom's cost while typing and refreshing. Keep the approved panel, scroll/reveal, pin, Details, freshness, fresh action checks and rate-limit protection. No native changes, hidden-window pause, keystroke monitoring or masking errors.

## Decisions (highest expected gain first)

1. **Fewer redraw triggers.** Count changed writes separately from write attempts for exec admission, Crew verification, Tabs and fleet demand, plus Git notifications. Start with the exec wait loop's repeated ticket-expiry writes and separate release/backoff updates; preserve synchronous FIFO reservation, capacity and deadlines. For the other producers retain meaningful renewals, identity changes and refusal evidence; remove writes only where the trace shows avoidable work beyond #218. At Git completion publish related rows, counts, cursor and pin together, and signal only changed facts or feedback. Apply each ready bundle at the end of its work, without waiting for unrelated slow siblings; keep genuinely new rate refusals prompt even during newer reads.
2. **Cheaper builds.** Count host calls and builder operations by phase, including scrolled-out revealed rows, pin and open Details. Start with repeated section/count/identity projections and Details' render-time array flatten/scan: reuse existing qualified snapshots and use changed-only keyed publication where it removes work. Keep live callback guards and existing native IDs; do not cache element trees or add scrollbar spacers. If one preparation span still dominates, yield bounded chunks of pure work outside render, recheck scope on resume, and publish only the coherent result; the native tree still builds synchronously.
3. **Less redundant refresh.** Reuse the existing single-flight/catch-up paths to avoid duplicate automatic demand and rereads of unchanged settled details. Test idle/background work alongside synthetic unrelated input wakeups; no typing detector or new poller. Do not throttle distinct events, a fresh manual request, pending-check safety, retries, or action-time reads. Do not presume a coincident wake is evidence that Git has changed.

## Risks / Trade-offs

- Lost lease, stale identity or suppressed refusal → keep true deadlines, fresh authority after every yield, and targeted races including older 429 versus newer in-flight read and coordinator replacement after a captured frame.
- False win from mounting less or fake-host timing → matched Node replay of real plugin code with 12 PRs in four repositories, closed/idle and repeated Refresh plus unchanged/changed checks, scroll, pin and open Details. Count builds, host/builder calls, attempted/changed writes by key, and median/p95/max build and callback times. Use identical input and delays on the merged base and final head; use synthetic identifiers only. Keep scratch captures under ignored `.artifacts/`.
- Fake-host measurements exclude native layout, paint and input latency. Report measured Custom improvements and remaining known native floor separately. Idle near closed, refresh about 10 ms per native CPU frame and no gaps over 100 ms are goals, not claims the replay can certify. If a real window is indispensable, stop and ask in the report first. No App, Core, terminal or browser window during this work.
