# Design

## Context

The Windows App 0.1.21 disposable fleet reproduced typing and navigation lag with twelve workers, four repositories, and a streaming terminal. App invalidates all mounted mod roots whenever a shared value changes, so even a write without new Git facts can trigger a full Git build. Capturing host/provider facts, reconciling coordinator state, and building the list all cost time. The task registry did not reach its limit in these replays.

## Goals / Non-Goals

- Reduce repeated presentation work within a build and redundant receiver and Git diagnostic publications.
- Preserve exact identity, read and action admission, request ordering, scheduler limits, activity feedback, refresh cadence and approved visuals.
- No closed-panel performance guarantee, native App/Core change, or live deployment. Remaining Custom refresh and build work moves to [PR #224](https://github.com/timurproko/herdr-app/pull/224); targeted native invalidation moves to a separate native App update.

## Decisions

1. **Reuse display facts, not authority.** Share frame-local selection and provider display facts, notice configuration and mounted-slot geometry among consumers. Do not retain native element or callback trees. Captured Crew collections are display-only; live inventory, events and asynchronous reads resolve fresh native membership.
2. **Publish meaningful state, not polling progress.** Tabs retains its two-second receiver lease and existing tick but renews only near expiry or when receiver/request state changes. Git keeps routine queued and reading evidence in its bounded local ledger, batches the settled evidence of a composed check read, and skips semantically identical settled writes. A newly observed rate refusal publishes its timestamp and retry deadline on the next turn, without waiting for any newer read or batch and without replacing newer phase facts. The safety checks scheduler takes one fresh scope projection per guard. The exec reservation protocol and underlying read schedule are unchanged.
3. **Record the improvement without claiming parity.** Deterministic regressions cover unchanged frames, lease renewal, diagnostic batching, prompt refusals and stale provider inputs. Existing matched, serial App 0.1.21 results compare the first and follow-up passes; see [Git render budget](../../../../docs/GIT-RENDER-BUDGET.md) for the controls and full replay matrix.

| Workload | Mean native CPU frame cost, before → after | UI callback gap p95 / max, before → after |
| --- | ---: | ---: |
| Closed control | 4.1 ms | 34 / 86 ms |
| Loaded idle | 14.4 → 9.1 ms | 66 / 110 → 55 / 134 ms |
| Repeated manual Refresh | 28.6 → 26.4 ms | 184 / 321 → 153 / 280 ms |
| Changing checks | 10.4 → 8.8 ms | 55 / 133 → 57 / 163 ms |
| Recorded GitHub checks | 12.6 → 9.0 ms | 64 / 247 → 58 / 160 ms |

Loaded-idle Git builds fell from 6.9 to 3.8/s, and shared diagnostic writes in the changing-checks replay fell from 30 to 4. Some callback-gap tails worsened. These measurements do not measure key-to-present latency and were not repeated after the correctness fixes or this scope revision.

## Risks / Trade-offs

- A retained native child avoided builds but displayed stale coordinator rows after switching spaces, so it was discarded. Frame-local reuse is not a cache of live authority or retained views.
- A changed but unrelated shared key still rebuilds Git and other mounted mods. A separate native update should track which shared keys each view read during render and invalidate only affected views. PR #224 handles the remaining Custom work; this change does not claim that refresh is smooth or that gaps above 100 ms are gone.
