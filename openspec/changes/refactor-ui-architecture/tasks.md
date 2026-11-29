# Tasks

Implementation is blocked until explicit approval and PR 117 has merged (the other named prerequisites have). These three groups match this draft's three Implementation outcomes in order and implement only roadmap stage one. Later roadmap stages require separate proposals/PRs. No implementation box is complete in this planning submission.

## 1. Git publishes independent immutable repository and selection presentation

- [x] 1.1 Same-folder agent navigation keeps the committed, already painted list and its previous pin while the destination footer is pending, independently of click motion, and publishes the resolved pin once (`retainsAssociation()` / `associationMasked()` in `main.js`).
- [x] 1.2 Cold, uncommitted, never-painted and new-folder entries keep the existing Loading; a failed or hung footer keeps the list with the existing actionable error; `tests/git-navigation-retention.test.mjs` covers 100/130% with zero repository reads, and the existing entry, association, motion and geometry suites pass unchanged.
- [x] 1.3 Document the same-folder retention rule and its presentation-only authority in `docs/ARCHITECTURE.md`.

## 2. Git keeps its demand on the shared execution admission small and selection-first

- [ ] 2.1 Deduplicate config/canonical discovery per machine, normalized folder, routing fingerprint and generation for every target kind, removing the `crewPr` per-agent branch; counted 20/40-agent same-folder and worktree fixtures through the real `createExecAdmission` prove one lookup per qualified folder.
- [ ] 2.2 Submit background discovery in waves of at most two shared-admission reads per Git consumer, retire obsolete waiting targets without a ticket, and submit the selected footer read before any sweep; counted tests prove the footer waits behind at most two Git discovery reads.
- [ ] 2.3 Keep the last coherent same-repository list, paging and scroll on refused, timed-out, failed and obsolete reads, with fresh per-consumer dispatch/publication authority after yields; existing `exec-capacity`, `exec-read-lifecycle`, rate-cooldown and `git-quiet-collapsed` suites pass unchanged.
- [ ] 2.4 Document the per-folder formula, wave size, ordering and the unchanged shared admission in `docs/GIT-REQUEST-BUDGET.md`; targeted scheduling, diagnostics, action and cross-machine routing suites pass unchanged.

## 3. Ordinary and coordinator Git render prepared snapshots cheaply without UI changes

- [ ] 3.1 Remove controller synchronization, repeated selection/provider projection, retiming, read dispatch and storage/diagnostic publication from render; real-location/provider whole-controller counters prove zero per-row native identity/provider reads and no render-time transport or notify.
- [ ] 3.2 Compose existing row/header/feedback builders from immutable snapshot and separate geometry; preserve IDs, native size lifetimes, probes, scroll/anchor/fades, tooltips, hit targets, stage actions and 320ms pin motion, with existing geometry/interaction/frozen-budget suites unchanged.
- [ ] 3.3 Preserve native watchdog, actual failure diagnostics and bounded once-only recovery; targeted caught-row, aborted-frame, stale callback and fresh action/read authority tests pass without suppressing errors or relaxing caps.
- [ ] 3.4 Execute the review's ordinary/coordinator, growth, navigation and refusal matrix three serial repetitions per cell at both zooms, plus separate profiles; report every sample, actual mounted counts, p50/p95/max, aborts and nominal margins against the 20ms small-view p95 and 35ms maximum gates.
- [ ] 3.5 Compare native before/after captures at both zooms for rest/hover/focus/motion/scroll states and scoped native input; publish parity results and known gaps with all owned App/Core/server shutdown receipts and updated render/admission documentation before handoff.
