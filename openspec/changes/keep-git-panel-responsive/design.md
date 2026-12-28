# Design

## Context

The Windows 0.1.21 disposable fleet reproduces the lag with twelve workers, four repositories and real streaming terminals. On main `12b9a90a`, mean native CPU frame cost is 6.4 ms closed, 14.5 ms loaded-idle, and 28.8 ms under scripted refresh. Applying the #214 source changes to the same main snapshot gives 14.9 ms idle and 34.0 ms refreshing in one replay, not closed-level performance. These are exploratory serial replays, not universal timings; the probe separates native frame work, JS turns and terminal receipt but does not yet measure input-to-present.

Idle Git rebuilds about seven times per second while doing less than one exec call per second. The measured hot path splits across capture of host/provider facts, coordinator reconciliation and list construction; row construction alone does not explain the cost. During refresh there are more re-entries and host calls. The native host refreshes all mounted mods on changed `setShared` values, including read-stage publications. Turning off the pulse or returning delayed mock results without spawning the GitHub workers did not restore the closed-frame baseline. The task registry did not reach its limit in these replays.

## Goals / Non-Goals

- Keep Git's expensive work out of irrelevant window invalidations and quantify the remaining costs before expanding the fix.
- Keep exact identity, read admission, request ordering, scheduler limits, refresh policy, diagnostics and all Git visuals. Do not copy #214, weaken existing budget tests, patch native binaries, or deploy into the live home.

## Decisions

1. **Separate invalidation from construction.** Reuse the same explicit snapshot for unchanged synchronous provider facts, state selection and presentation. Compare a bounded display key at the Git boundary and use a retained native child only if supported and shown by native traces to avoid the redundant builds. Key all actually visible dependencies: selected/held source, enable and provider generations, rows and order, counts, layout/zoom/theme, scroll/reveal, hover/focus, feedback, disclosure and time-dependent facts. Do not cache rendered element or callback trees. Captured provider collections are only for display-only queries; live inventory, events and asynchronous reads resolve fresh native collections.
2. **Reduce redundant refresh work, not refresh frequency.** Measure the fan-out from each read/result and coalesce redundant presentation and diagnostic publications in an existing owned turn only where their consumers can see the same coherent facts. Keep latest bounded sanitized diagnostics inspectable, with phases, suppression and failure distinctions intact. Newly observed rate refusals publish their timestamp and deadline on the next turn, independently of routine progress or batch completion and without replacing newer phase facts. Do not defer or batch across any visibility, authorization, lease, retry-deadline or confirmation boundary. Leave the shared exec reservation protocol and underlying reads unchanged unless a distinct measured issue calls for separate approval. Prefer explicit frame values and exact per-turn keys over TTLs or cached authorization.
3. **Prove the whole window, not just the Git render budget.** Use the same App/Core release, synthetic fleet and native input sequence for closed, idle and automatic/manual-refresh runs. Repeat serially, record the matched main and #214 controls, and report frame/FPS, worst stalls, key-to-present, interaction responsiveness, renders, calls and observed process starts separately. Key receipt and forced screenshots are not input-to-present proof. Gate landing on the closed-run range with no repeatable regression across the requested interactions. Add deterministic counters for unchanged renders and publication, with invalidation and stale-action controls.

## Risks / Trade-offs

- A display key that omits an input can leave stale UI. Start with one measured boundary and cover negative controls for changed facts, selection, fold, enablement and theme/geometry before reusing a child view.
- Optimizing steady repaint alone can leave bursts during active reads. Compare equivalent read counts and pause on residual stalls rather than disguising them by suppressing the pulse or lengthening intervals.
- A retained boundary may not survive host-driven invalidation on a supported App release. If it does not, keep the best measured smaller work reduction only if it meets the whole-window acceptance goal; otherwise report the native limitation rather than broadening scope silently.
