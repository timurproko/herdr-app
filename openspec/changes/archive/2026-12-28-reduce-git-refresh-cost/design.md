# Design

## Context

PR #218 found about 8 Git builds and 4,800 host calls per second during Refresh. Four unrelated shared writes per second raised quiet Git builds from 3.2–3.3 to 7.0 per second. A retained native child stayed on the wrong selection; revealed rows must also stay mounted because native scrollbar motion can bypass JavaScript. Take an initial baseline on a disposable merge of PR #218, and integrate its current head locally for implementation. Before pushing, merge `origin/main` once it contains #218 and repeat the matched replay against that merged baseline.

## Goals / Non-Goals

Lower Custom's cost while typing and refreshing. Keep the approved panel, scroll/reveal, pin, Details, freshness, fresh action checks and rate-limit protection. No native changes, hidden-window pause, keystroke monitoring or masking errors.

## Decisions (highest expected gain first)

1. **Fewer redraw triggers.** Renew queued exec tickets and live Crew leases only near expiry rather than on every poll; keep synchronous FIFO, soft capacity, deadline and task-death semantics. Combine exec release with cooldown updates, and collect routine diagnostics from each composed list or targeted read plus dependent checks. Genuine rate refusals bypass that batch. The coordinator keeps its existing coherent row snapshot and avoids repainting it for an unchanged intermediate completion. Tabs retains its existing lease. The settled-paint control identified redundant Crew intent publications after #218; send those hints from qualified entry, the existing context pulse or explicit refresh without moving synchronous reconciliation out of paint. Stale coordinator presentation retains inert worker routing instead of pruning against unverified membership.
2. **Cheaper builds and continuations.** Git needs the resolved directory, not the home-relative caption. Skip its extra host home calls; other directory consumers default to the same caption. Prune aliased reads once per subscriber set within a synchronous sweep and keep dispatch, post-await and action-time rechecks. Keep mounted rows and layout intact. The Details build and section geometry did not justify new caching, virtualization or chunk preparation.
3. **Less redundant refresh.** Coordinator PR Refresh uses a fresh PR epoch but does not reset verified worker-routing discovery. Real membership, provider generation and directory changes still retire stale work; ordinary manual routing recovery still invalidates discovery and actions recheck the full epoch. Existing settled-detail reuse, cadence, manual demand and distinct event processing stay live. No typing detector, pause or new poller.

## Risks / Trade-offs

- Lost lease, stale identity or suppressed refusal → keep true deadlines, fresh authority after every yield, and targeted races including older 429 versus newer in-flight read and coordinator replacement after a captured frame.
- False win from mounting less or fake-host timing → matched Node replay of real plugin code with 12 PRs in four repositories, closed/idle and repeated Refresh plus unchanged/changed checks, scroll, pin and open Details. Count builds, host/builder calls, attempted/changed writes by key, and median/p95/max build and callback times. Use identical input and delays on the merged base and final head; use synthetic identifiers only. Keep scratch captures under ignored `.artifacts/`.
- Fake-host measurements exclude native layout, paint and input latency. Report measured Custom improvements and remaining known native floor separately. Idle near closed, refresh about 10 ms per native CPU frame and no gaps over 100 ms are goals, not claims the replay can certify. If a real window is indispensable, stop and ask in the report first. No App, Core, terminal or browser window during this work.
