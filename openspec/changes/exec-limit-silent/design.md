# Design

## Context

See proposal.md and docs/EXECUTION-CAPACITY-AUDIT.md. The person authorized this revised best-effort design through the coordinator after the native audit exposed the original hard-bound assumption. All three outcomes remain authorized for implementation without another planning stop.

The facade currently forwards native exec; Settings' local limits do not compose with Git, Files, fleet and Usage. Retiring a JavaScript reader does not stop its native thread. App v0.1.18 can join inherited pipes without a deadline; Core v0.1.22 releases its slot after cleanup, not at timeout onset.

App creates a fresh Policy for each mod. Policy sessionStorage is therefore not cross-mod. Public shared/setShared reads and writes the single App model synchronously on the foreground thread, and is the appropriate cross-copy coordination boundary.

## Goals / Non-Goals

**Goals:** Bound ordinary app execution demand; avoid refresh pile-up; keep raw capacity errors out of every panel; preserve captured routing and mutation safety.

**Non-Goals:** A hard bound on native processes, killing native execs on view abort, changing Core's cap, native rebuilds, new daemons, live deployment or replaying submitted mutations.

## Decisions

### Shared soft admission

Use one versioned namespaced shared ledger with at most eight active reservation tokens and FIFO waiting tickets. Claims are synchronous read/prune/write operations without await, using the foreground-thread public model. The ledger contains only opaque tokens, sequence and expiry times, never commands, paths, credentials, callbacks or outputs. It is excluded from portable preferences. Persisted leftovers expire automatically; they do not authorize work on restart.

Inject the helper beside every facade, including temporary mods. A module-local read-flight map may join equivalent reads within a mod graph; the shared reservation bound still covers all graphs. Cross-copy tests load independent facade graphs with different policy-local session stores but the same native shared model.

### Bounded leases, not cancellation claims

Each dispatch has a finite native timeout (SDK default 30 seconds, cap 600 seconds) and a reservation lease of timeout plus 15 seconds. Normal settlement releases exactly that token. Expiry recovers accounting when cancellation skips finally. Queued tickets renew a short lease only while their caller is active. A waiter stopped by native task cancellation cannot renew indefinitely.

A native exec may rarely outlive its reservation. This is explicitly accepted best-effort behavior; eight unused slots provide headroom, not proof of native completion. No native process is killed and no uncertain mutation is replayed on timeout or lease expiry. The upstream cancellation/completion API remains a follow-up.

### Read and action contracts

The facade defaults to action semantics for safety: queue once, dispatch at most once and never replay. Capacity refusals become a fixed short plain message. Lifecycle reads opt into read semantics with a current predicate, optional owner/signal and explicit coalescing key. Existing read-only wrappers pass those guards through; they retain captured machine/args and existing publication checks. Cancellation removes obsolete queued reads and follow-ups, not a dispatched native process.

Equivalent read demand joins one active request; existing domain controllers retain at most one catch-up. Coalescing keys include route, cwd, command/args and timeout, and never join actions. No command/argument material goes in shared state. Disabling or hiding read owners stops queued demand; confirmed explicit operations keep their existing lifetime.

Waiting uses the supported public view task clock, supplied by the caller when available. The facade's default clock uses a public unmounted View constructor to obtain the ambient asynchronous cx, without mounting UI, registering a recurring timer or using private host globals. Each waiter sleeps only while queued/backing off.

### One capacity classification boundary

Recognize native thrown capacity refusals (including the herdr.exec prefix) and strictly identified outer RPC unavailable envelopes. Bare child stderr is not proof that a mutation never started. Regardless of shape, raw capacity wording is sanitized before it leaves the facade. Only positively identified pre-start refusals permit read retry; capacity-like child output is returned with a short plain diagnostic and no replay.

Read refusals release their unused reservation, set shared cooldown and rejoin admission after 100ms exponential backoff capped at two seconds. Current read promises remain pending, so last-good content and ordinary cold pending feedback remain untouched. Actions get a short busy message and must be deliberately retried by the user, even for proven pre-start refusal. Settings retains group admission but delegates capacity classification to the common helper. hc uses the same native exec boundary and bundled binary lookup, with a declared Core timeout plus five seconds for delivery instead of native hc's fixed 30-second wrapper; the native 600-second maximum still applies. No explicit action is automatically replayed.

### Lifecycle integration and focused proof

Audit all exec producers. Git root, branch, repository/page/targeted/safety reads, footer association and aggregate readers retain current-generation checks; collapsed repositories stay quiet. Files batched reads, fleet/provider transports, Usage collection, Settings checks, profile discovery, status reads and updates use their captured lifetime and single-flight controllers. Explicit mutations remain actions.

Use controlled native promises and clocks to cover cross-copy peak reservations, FIFO, timeout normalization, expiry/abort recovery, stale queued work, equivalent reads, capacity retry and malicious lookalikes. Consumer fixtures cover retained warm content, cold pending and short action errors. Packaging tests prove helper resolution everywhere. Run only touched-area tests.

## Risks / Trade-offs

- [Native work outlives a lease] → Soft cap of eight leaves eight slots of headroom; silent read backoff still handles exhausted Core capacity. This does not guarantee zero native overrun.
- [Persisted scheduling metadata] → Only opaque expiring records, bounded size, no replay payload and no preference export.
- [A cancelled owner skips cleanup] → Queued liveness and active timeout-plus-margin leases recover accounting independently of finally.
- [A child quotes capacity wording] → Sanitize presentation but never infer mutation retry permission from child text.
- [Conservative global cap reduces multi-machine throughput] → Fair queuing and read coalescing rather than independent per-mod budgets.

## Migration Plan

Implement the three revised task groups in order and publish through the existing draft PR. Normal guarded deployment packages the helper; no live deployment is part of this task. Rollback restores previous owned files; expiring shared metadata contains no durable jobs to migrate.

## Follow-up

Request a supported upstream exec cancellation API with completion acknowledgement or queryable execution identity. This would permit stronger native accounting and removal of the lease-overrun limitation; it is not a prerequisite for this app-level mitigation.
