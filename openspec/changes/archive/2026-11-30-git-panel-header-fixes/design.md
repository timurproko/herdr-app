# Design

## Context

See `proposal.md` for motivation and the three reviewed screenshots in the task brief/update for the visual reference. The later instruction replaces both proposed toolbar toggles with one three-dots menu.

Observed source at `10191ec3383c5b0dea90e691d7040ae0ae346630`:

- `src/plugins/crew/fleet.js:pullContext()` supplies `kind: tasks` only for the verified coordinator owner/home and exact machine-qualified membership. Its `links` are sanitized same-home live/reported/closed task PR URLs, with discovery enrichment when supported.
- `src/plugins/git/mod/aggregate.js:sync()` converts those links into canonical repository/PR identities, deduplicates them and reads only those identities. There is no GitHub author/current-login filter. Open/Draft task history remains eligible; historical-only Closed/Merged rows expire after 24 hours. A live task has different eligibility and fresh worker action checks.
- `main.js:renderAggregate()` selects that view for a coordinator. Other spaces retain ordinary repository pages and selected-agent association. Refresh is currently outside the `reveal()` wrappers used for Pin and Close in both renderers.
- `RepositoryDisclosure` owns the versioned local default/exceptions; bulk activation calls `toggleAll()`, then read-epoch invalidation. Individual headers save an effective-fold exception. Refresh/aggregate publication should not own disclosure.
- The current `tests/git-header-disclosure.test.mjs` passes, including persistence and direct callback activation. That is evidence of a coverage gap, NOT proof that the reported runtime reversal is fixed or of a specific root cause. No desktop instance has been started or modified during planning.

## Goals / Non-Goals

**Goals:** one minimal shared options menu, durable intentional disclosure, optional bounded repository-wide coordinator pages, and unchanged safety/geometry for PR rows and header tools.

**Non-goals:** author/account filters, searching every registered idle project, discovering repositories from names/transcripts, changing Crew status contracts, remote filesystem scans, new automation permissions, native modifications, new polling or a second animation/menu implementation.

## Decisions

### 1. Reuse the Agents/Spaces options pattern, not another toggle

Use `mods/custom-workspace-chrome/more.svg` and the same button treatment as the sidebar headings. Keep its glyph on the old bulk-disclosure / Close / repository-chevron axis using shared trailing geometry, including the existing 24px/28px target compensation. Build the popup with the existing `menuSurface`, `menuHeading` and `menuRow` primitives and existing popup/overlay lifecycle. No copied menu styling or bespoke popup renderer.

Ordinary Git offers the next **Collapse all** or **Expand all** action. Coordinator Git additionally shows a small **Pull requests** heading and two mutually exclusive icon/label/check rows: **This agent's pull requests** and **All pull requests**. Only the active scope has the existing check glyph. Opening/dismissing a menu performs no read or preference write. Choosing closes it and revalidates captured source, coordinator identity, tab and enable generation before applying once. Escape/outside dismissal is inert. Pointer and keyboard use the existing menu behavior; a stale menu cannot retarget after navigation or unpinning.

Keep disclosure actions unavailable during cold bootstrap, not the independent act of opening the menu. No standalone chevron or robot toggle remains. Individual repository headers still toggle their own exception.

### 2. Root-cause disclosure reversal before changing its state semantics

Do not assume a double click or replace durable folding with render-local booleans. During implementation, first add a deterministic event/persistence trace around the real opener → menu choice → `RepositoryDisclosure.save/sync` → `invalidateDisclosure` → controller/render/refresh sequence. Exercise pointer down/up/click, keyboard activation, retained/recreated views and native-style storage snapshots, including a refresh/read completing after a fold. Identify the first second mutation or restore that contradicts one user action. Existing model-only immediate-Map tests cannot establish native event or persistence ordering.

Turn the captured failing sequence into a regression that fails on the pre-fix code, then fix that boundary. Use explicit captured target state for menu actions and one state owner; a duplicate or retired callback must not invert it again. Preserve successful cross-view save observation, refused-write in-memory behavior, canonical exceptions and legacy rollback data. Do not claim the exact runtime cause until the reproduction identifies it. Evidence from a disposable UI, if needed, must remain in the Crew task folder and the instance must stop before handoff.

### 3. All means the existing verified home's repositories, not all GitHub or registered projects

Repository universe: distinct canonical GitHub owner/name identities in the fresh coordinator-home task/worker links, before the selected Open/Closed filter and before folding. Deduplicate full identities case-insensitively. A task with no valid PR URL does not establish a repository. Registered projects with no such task/worker link are intentionally not scanned. This bounded definition is part of the proposed plan for approval, not an implicit promise to list every registered project.

The default row **This agent's pull requests** preserves today's task-linked view for that coordinator home. It does not mean only the coordinator terminal's own PR or PRs authored by the current GitHub login.

**All pull requests** reads whole repository membership, regardless of author, labels, Crew ownership or task history. Open includes Draft; Closed includes Merged and is not restricted to the task-history 24-hour window. Read ten per repository for the selected tab, ordered with existing repository-page semantics. Cursor loading adds ten on demand with the existing end/load-more/retry affordance, not an eager all-history download. Repository section counts use GitHub selected-tab totals in All, task-eligible counts in the default; tabs remain label-only.

This deliberately costs more than filtering already-loaded task rows. A purely local filter cannot supply unrelated PRs and is rejected. GitHub-wide search and new registered-project discovery are rejected as broader and less safely routed.

### 4. Separate repository-page ownership from task membership/action authority

Keep `AggregatePulls`'s verified task inventory and existing worker targets as the task source. Introduce a small coordinator repository-page owner that composes the existing `readPullPage()`/targeted fact cache and shared Git read policy; do not fabricate task links for repository-wide PRs or reuse one ordinary controller with several conflicting roots. Both sources feed the existing section/reveal/row renderer. All mode has no permanent active PR pin.

Page state is keyed by coordinator provider/owner/home, machine, canonical repository, scope choice, tab, credential routing and enable generation. Preserve separate cursors and loaded rows, bounded runtime-only memory, same-context warm refresh, mounted reveal caps and connected-child section ordering. Switching scope retires old subscriber/publication leases before publishing a coherent matching layout; late replies cannot restore the old scope. Persistence stores only the view choice, never rows, cursors, task inventories or fresh authority.

Reuse the same fresh shown/enabled/online/context/disclosure guards, three-repository concurrency ceiling, per-repository single flight, execution admission, manual replacement demand, quiet backoff and relay invalidations. Cold All bootstrap establishes bounded first pages before applying saved folds; afterwards collapsed groups do no page/count/check work, including manual Refresh. Scope switching cannot accidentally bootstrap an already initialized folded repository repeatedly. Hidden tabs do not fetch. Removed source repositories lose eligibility on fresh authoritative inventory replacement.

Only existing verified same-home live PR targets can navigate from an All row. An unrelated repository PR has no invented worker robot. PR links and per-row Open/Copy path remain; showing a row neither enrolls it nor expands automation scope.

### 5. Persist scope with existing client-local view state

Use one versioned Git-local view-choice key beside `custom.git.view` and `custom.git.repositories.disclosure`, defaulting to task scope when absent/invalid. The choice follows coordinator visits on this client, survives panel recreation/restart and Git disable/re-enable, and is not portable. Ordinary views ignore but do not erase it. The header hold determines whether coordinator options apply; current native selection must not override a held source. Unsupported stored versions are not overwritten merely by rendering.

### 6. Match hover reveal without regressing Refresh recovery

Use the same keyed `reveal()` and hover gating as adjacent header tools, preserving Refresh · Pin · Close order, 24px targets, 12px Refresh glyph, dim theme colour, shared gap and trailing axis. Reveal the whole header tool group consistently; hidden pointer targets are inert. Keep keyboard operability through the established focus/reveal pattern rather than a transparent active control. Retain shared 600ms manual rotation/disabled feedback and independent background loading line. Background work does not rotate or busy-disable a revealed Refresh. Existing root/non-repository visibility rules remain.

This intentionally supersedes current README/spec/test claims that Refresh remains visible without header hover, including outage scenarios. A retry notice still has real recovery demand; hovering the header reveals usable manual recovery.

### 7. Request budget: source bounds, not a live measurement

Let R be admitted canonical repositories and N_r eligible linked identities for repository r. Reuse explicit repository-aware routing on the coordinator's machine. These counts exclude local Crew verification/discovery, enrollment hooks/account checks, access-error diagnosis and transport retries, which keep existing budgets. GraphQL hourly points are approximately operation counts for these bounded shapes, not measured charges or secondary-limit guarantees.

| Demand | Existing task scope | Proposed All scope |
| --- | --- | --- |
| Cold Open | Per repository, up to ceil(N_r/20) metadata plus ceil(N_r/20) detail operations | Per repository, one ten-row metadata/totals page plus zero or one check-detail operation: R to 2R operations |
| Cold Closed | Task identities classified with the same bounded targeted batches | Per repository, one ten-number membership/totals page, up to one targeted metadata batch and one detail batch: R to 3R operations |
| Warm unchanged selected page refresh | Mutable task batches only; known final rows reuse session facts | Open: one page plus needed pending/changed details; Closed: one membership page, with extra batches only for unknown/invalidated facts |
| Next ten | Local reveal only after task inventory has loaded | At most two operations for Open or three for cold Closed, only for the repository being paged |
| Counts / labels / scope menu opening | No separate count/label query | Counts and labels piggyback on page/target reads; menu opening costs zero |
| Hidden/disabled or initialized folded group | Zero group operations | Zero group operations; no extra healthy poller |

Example: the screenshot's two represented repositories require 2–4 operations for cold All/Open, or 2–6 for cold All/Closed, to load at most twenty rows total initially. The selected tab only is read. The existing safety cadence applies to revealed mutable rows; generic events refresh loaded selected-tab depth with existing coalescing. Reuse compatible cache facts without treating task-subset totals as repository totals. Add transport-counting fixtures to check these bounds; do not present them as measurements before implementation.

## All-scope repository page states

One repository R, selected tab S, in All scope. Its S page has a list (unread `keys: null`, or read keys), a read
(idle or in flight), an outcome (ok, or failed with an error or quiet deferral), a total (known `count`, or unknown
`null`), a disclosure (expanded or folded) and retained facts (seeded task rows or last-good rows of R in S).
`CoordinatorPages` follows this table; `tests/git-coordinator-tab-regressions.test.mjs` checks it generically.

| S page of R | Expanded | Folded |
| --- | --- | --- |
| Unread, total unknown | Read the first page now; retained rows show meanwhile, otherwise Loading | Read the first page once (bootstrap probe); retained rows give a folded header meanwhile |
| Unread, total known > 0 | Read the first page | No read; folded header with the known total |
| Unread, total known 0 | Read the first page | No read; no header; counts as known empty |
| Reading | Last-good rows stay; admission is fixed until the read settles | Same; a probe keeps its admission until it settles |
| Read | Rows in GitHub page order; read again only when dirty | No read; header with the total, none when 0 |
| Failed, total unknown | Last-good rows stay with the footer notice; read again at the retry deadline or on Refresh | Same admission as the probe: retry deadline or Refresh |
| Failed, total known | Last-good rows stay with the footer notice; read again at the retry deadline or on Refresh | No read; header with the known total stays |

| Event | Effect on R |
| --- | --- |
| A sibling repository's read settles | None: R's lists, totals, retained facts and visibility are unchanged |
| R's read succeeds | Replaces R's S list and both totals; prunes only R's facts that a read list of R no longer holds; facts of R's unread tab stay |
| R's read fails | Sets the error or deferral; keeps the list, totals and facts |
| Refresh | Dirties selected-tab pages and bypasses retry deadlines; admission follows the table |
| Retry deadline | Dirties the page; admission follows the table |
| Fold / unfold | Fold never reads; unfold dirties the selected tab |
| Tab switch | Only the selected tab is admitted; the other tab's pages keep their state and dirtiness |
| All → task → All | Totals carry over, lists never do; seeded facts are retained facts of unread pages |

Visibility: R appears in S as rows (expanded, with read or retained facts), as a folded header (folded, with a positive
total or retained facts) or not at all (total known 0, or unknown with nothing retained). `No … pull requests` appears
only when every repository's S total is known to be 0.

## Risks / Trade-offs

- [Reported reversal not reproduced by current synthetic tests] → First implementation work captures a failing production-boundary sequence; record the cause and pre-fix failure, rather than claiming that moving the button fixed it.
- [All omits an idle registered project with no task link] → State the exact repository universe in this plan; adding registration discovery would be a separate scope decision, not silent fallback.
- [All can expose much more history and consume more GitHub quota] → Selected-tab ten-row cursors, shared backoff/admission, fold gates, bounded concurrency and existing mounted caps; no eager exhaustive fetch.
- [Scope changes mix totals or revive worker targets] → Scope-qualified publication/cursor generations; all rows remain separate from verified live task authority.
- [Popup callbacks outlive coordinator selection or a held source] → Capture exact source and generation, revalidate before action, close obsolete menus and reject late results.
- [Hover reveal hides outage recovery until interaction] → Match the person's requested panel pattern, preserve accessible focus and real fresh-read semantics when revealed, and update the previous no-hover assertions explicitly.

## Migration Plan

No runtime deployment during planning. Implementation preserves the existing disclosure key and legacy folds, adds only a client-local scope choice, updates relevant README/architecture/testing/request-budget descriptions and packages any new canonical module through the existing manifest. Default installations keep task scope. Rollback ignores the new scope key and retains existing disclosure memory; no Crew/host documents or credentials require migration.
