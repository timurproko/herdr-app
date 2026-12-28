# Git panel request budget

## Optional coordinator All scope

The default remains verified-home task PRs. All lists repository-wide PRs only in
canonical repositories established by that home's task/worker PR links, before tab
filtering; it does not enumerate unrelated registered projects. Menu opening and
scope persistence cost zero GitHub operations. Counts ride existing reads; labels are not read.

`node --experimental-vm-modules tests/git-coordinator-scope.test.mjs` exercises the
real panel/page owner with query-faithful synthetic transport. A selected cold Open
page uses one metadata/totals operation plus at most one check-detail operation per
repository. A selected cold Closed page uses one numbers/totals operation, up to one
targeted metadata batch and one check-detail batch. The fixtures enforce these 2/3
operation ceilings, three concurrent repository reads and ten-row cursor appends.
For two repositories that is at most four Open or six Closed operations for the
first ten per repository. Empty/cached final rows may cost less. These are synthetic
query-operation bounds, not live latency, billed-point or wire-request measurements.

Only the selected tab fetches. Ordinary same-context caching, shared admission,
quiet backoff and server deadlines remain; task-subset counts are never promoted
to whole-repository totals. Warm selected-page refreshes reuse settled details;
webhook refresh preserves loaded depth and manual Refresh restarts at ten. Initialized
folded groups start no list, count or detail work, including across scope switches.
No healthy poller is added; existing revealed-row state/check safety remains.
These budgets exclude existing Crew discovery/verification, enrollment, actionable
access diagnosis and retries, which keep their own policies below. The older measured
tables below describe the default task scope unless explicitly labelled ordinary.

## Transient read recovery

Git's existing shared read boundary also defers GraphQL server incidents (including
“Something went wrong while executing your query”), HTTP 5xx, timeouts, DNS/network
failures, resets and unexpected EOF. Returned failures, thrown errors and scoped
GraphQL alias errors share classification; successful PR text is never scanned.
Existing execution admission remains unchanged. No action is replayed.

Transient retries use 2-second exponential growth capped at 60 seconds, with equal
jitter between half and the full delay. Retry-After (seconds or HTTP date) and
X-RateLimit-Reset / GraphQL resetAt are lower bounds. Rate refusals retain their
15-minute floor and bounded explicit manual bypass. Equivalent reads coalesce;
a repository cooldown blocks fan-out without reserving an exec slot. Episodes
are read-scoped, so unrelated successful siblings cannot erase repeated failures.
Only current shown/enabled demand may retry; collapsed groups remain quiet.
A deferred coordinator repository does not block healthy expanded siblings.

After five continuous minutes of server/network failures in the current scope,
one neutral `GitHub is not responding. Retrying.` line may appear, retaining rows
or cold Loading. Rate waits and local-only root/footer failures never assert an
outage. Applicable success or context replacement clears that presentation.
Immediate read notices use plain sign-in, missing CLI, repository access/not-found
or non-GitHub-remotes wording; exact missing task PRs retain their silent absence
policy. Discovery preserves the original execution/classification facts rather
than throwing formatted text and parsing that text again. Actionable notices stay
visible during ten-second read-only rechecks on the existing retry helper, so a
fixed tool/login/access/remote configuration recovers automatically. Only selected
ordinary tabs and eligible coordinator entries recheck; hidden, folded, superseded,
offline or expired historical demand cannot start work. No auth/configuration fix
or action is replayed. Unknown failures remain debug-only and cannot trigger an
automatic render loop.

Every successful page/event/tab replacement clears that tab's old read deferral
and actionable-recheck state, not another tab's unresolved failure. A successfully
resolved event-time PR association also retires its old association deferral.
Healthy content therefore cannot acquire a delayed false outage notice.
If a selected page is still null, event/reconnect catch-up and event rechecks use
ordinary first-page loading, not a count-only probe. Once loaded, the event path
keeps its existing expanded-depth/cursor behavior. Consuming cold event demand
before that first-page read prevents a successful count response from stranding
Loading or creating a request on every render.

Failed stderr/exception text is sent best-effort to the host's private customization
console/debug log under `[custom-changes:debug]`, with common token, Authorization,
credential-environment and URL-userinfo redaction. No successful stdout, PR bodies,
commands or environments are logged. A module-local `GitReads.debugEntries` ring
also retains complete error entries: up to 64 entries and roughly 1 MiB of text,
keeping one full latest error if it alone exceeds the budget. Identical consecutive
failures deduplicate. The host controls disk-log rotation; this change adds no file
writer. Debug text never enters shared runtime diagnostics or portable preferences,
and log-sink failure cannot affect reads. Existing ordinary episode lines remain
sanitized and separate from this private debug evidence.

## Repository read evidence

The shown Git panel retains bounded local evidence in shared runtime key
`custom.git.read-diagnostics` (version 1, at most 128 machine/repository records).
Each entry has a sanitized read `phase` (list/target/state/count/detail/account/
repository), settled `outcome`, occurrence `at`, `startedAt` and attempt order.
Queued and reading phases remain in the bounded in-memory ledger. A composed
check read publishes its finished diagnostic once, not its successful prefixes;
identical settled evidence does not republish a new timestamp. `lastRefusalAt` and the
absolute `retryAt` survive successful recovery, distinguishing an actual refusal
from a skipped cooldown read. A repository merely skipped because another route
was refused has no invented own refusal timestamp. Attempt guards prevent late
completions replacing newer phases; a late genuine refusal can still add evidence.

This is diagnostic evidence only, not a freshness/admission/authorization source.
It adds no UI, account probe or GitHub request. It contains no command/query/output,
credentials, task inventory or folder paths and is excluded from portable exports.
Publication coalesces completed evidence from the same turn after yielding, uses
best-effort supported shared state and never notifies from render. Eviction bounds retention; it is not a full
request trace or proof of an earlier unrecorded episode. Episode console logging
and existing cooldown policy remain unchanged.

The panel needs no relay redeployment for quiet refusals, batching, final-history
caching, shared in-flight facts or selected-tab reads. Event delivery, window
activity deliberately retain main behavior: no two-second debounce, pending-demand
transfer or inactive pause/catch-up. Transient enrollment/setup reads reuse the
same guarded quiet-read wake, without a separate enrollment queue. Optional exact numbered
relay hints are **not implemented**; they are a separate, default-off follow-up.
Known final coordinator history is session-cached: external reopen/metadata edits
are not polled. An authoritative Open inventory can contradict cached final facts
in ordinary mode; restarting the mod session also starts with fresh facts.
Historical expiry remains a local 24-hour eligibility rule, not a cache TTL/read.
Relative time wording also ages locally; caching does not freeze a final row at
“merged 1 second ago” for the rest of the session. Final rows are never safety-probed,
even with pending or unknown checks; late final-row CI changes share the same
session-cache freshness limit.

## Measurement

`node --experimental-vm-modules tests/git-request-budget.test.mjs` runs the actual
before controller from main `386fcc4` and the changed controller against synthetic
GitHub transport. Workload: repository A has 3 Open + 15 Closed PRs, B has
2 Open + 15 Closed, all history eligible, one hundred or fewer contexts/labels.
The generated `.artifacts/git-budget/measured.json` contains the counts. Semantic
legacy fixtures use per-PR data suppliers; those are not HTTP measurements.

These are **measured fixture API-operation counts**, not a live GitHub wire trace
or latency benchmark. Before `gh pr view -R` represents one bounded PR GraphQL
operation; CLI/wrapper versions, additional context pagination and REST hook
pagination can add HTTP calls. After batching uses explicit single GraphQL API
operations; no implicit per-PR CLI lookup remains. Estimated GraphQL cost below
uses approximately one hourly point per bounded operation (minimum-one and
connection rounding), not a measured charge or a secondary-limit guarantee.

| Coordinator trigger | Before requests / estimated GQL points | After requests / estimated GQL points |
|---|---:|---:|
| Cold initial 35-task inventory, before consumer sync | 35 G / ~35 | 4 G / ~4 |
| Warm manual refresh, unchanged heads/summaries | 35 G / ~35 | 2 G / ~2 |
| One repository invalidated directly (A) | 18 G / ~18 | 1 G / ~1 |
| First relay consumer sync after inventory has loaded | 35 G / ~35 | 2 G / ~2 |
| Actual relay event for A | 35 G / ~35 | 1 G / ~1 |
| Three separately dispatched A events inside two seconds | 105 G / ~105 | 3 G / ~3 |
| Warm hide/show return | 35 G / ~35 | 2 G / ~2 |
| All five mutable heads changed | 35 G / ~35 | 4 G / ~4 |
| Warm Open/Closed switch and presentation paging | 0 / 0 | 0 / 0 |
| Hidden panel | 0 / 0 | 0 / 0 |
| Named-account two-repository membership refresh | 4 REST / 0 | 4 REST / 0 |

The first-consumer row measures that trigger separately after inventory is loaded;
its timing relative to cold in-flight reads changes the before overlap, so do not
unconditionally add all rows together. Main's initial consumer catch-up is not
suppressed: a non-overlapping startup can therefore spend 4 inventory + 2 catch-up
operations after this change. The membership counts come from
`tests/git-membership-budget.test.mjs`. One A-only consumer event previously lost
its repository identity and refreshed both repositories; direct invalidation did
not, which explains the separate 18-versus-35 before rows.

Cold reads use one metadata/summary batch and one check-detail batch per
repository. Metadata and details are bounded to twenty PRs per command; safety
probes retain forty state aliases but at most twenty detailed pending aliases. A single new PR can therefore need two reads rather than
one monolithic read: the aggregate win is batching, not a claim that every
isolated trigger is cheaper. New/changed checks require details. Unchanged settled heads/summaries reuse known
contexts; pending rows reread numeric details on events and other refresh paths.
Pending safety probes include those details inline rather than adding a request.

## Additional trigger bounds

These are source/query-shape bounds, not additional live measurements. Counts
exclude separately listed enrollment and identity diagnosis. G means one GraphQL
API operation; estimated hourly cost is approximately its G count for these shapes.

| Trigger and workload | Before API operations / GQL points | After API operations / GQL points |
|---|---|---|
| Two-repository unchanged shown-open safety cycle | Up to 2 G / ~2 | Up to 2 G / ~2 |
| Two-repository changed shown-open safety cycle | Up to 4 G / ~4 | Up to 4 G / ~4 |
| One newly linked task PR, cold contexts | 1 G / ~1 | Up to 2 G / ~2; adjacent links share batches |
| Known thirty final task PRs on generic refresh | 30 G / ~30 within the full refresh | 0 final-row G / 0 |
| Unchanged local Crew membership tick | 0 / 0 | 0 / 0 |
| Aggregate counts, history aging, labels or linked hover | 0 / 0 | 0 / 0 |
| Explicit access/auth failures across both repositories | Up to 2 REST identity reads / 0 | Up to 2 REST identity reads / 0 |
| Global setup notice | 0 GitHub / 0 | 0 GitHub / 0 |
| Ordinary cold Open page (up to ten rows) | 1 canonical G + 1 full page G / ~2 | 1 canonical G + 1 metadata G + up to 1 detail G / ~3 |
| Ordinary next cold Open page | 1 full page G / ~1 | 1 metadata G + up to 1 detail G / ~2 |
| Ordinary cold Closed page | 1 full page G / ~1 | 1 membership G + 1 targeted G + up to 1 detail G / ~3 |
| Ordinary warm Closed page refresh | 1 full page G / ~1 | 1 membership G / ~1; no final-row details |
| Ordinary event with 5 Open and 30 previously loaded Closed | 1 Open + 3 Closed page G, optional older pin / ~4+ | 1 selected Open G + up to 1 changed-detail G, optional mutable older/transition batch / ~1–2+ |
| Older/pinned cold PR outside loaded pages | 1 G / ~1 | Up to 2 G / ~2; compatible pending facts shared |
| Known final older/pinned PR | 1 G / ~1 on reread | 0 / 0 |
| Complete page totals | 0 additional / 0 | 0 additional / 0 |
| Missing-page-count compatibility fallback | Up to 1 G / ~1 | Up to 1 shared G / ~1 |
| Ten-second ordinary agent-link tick, F unchanged folders | Up to F canonical G / ~F | 0 G / 0; local config/footer reads only |
| Robot action confirmation | 1 canonical G / ~1 plus local footer | Same fresh confirmation / ~1 |
| Explicit inactive window | Normal shown-panel trigger budget | Same trigger/cadence behavior as main; no activity gate |
| Automatic demand during rate cooldown | Safety 0, other paths could spend full budgets | 0 / 0 |
| Manual during cooldown, first request refused | No unified bound | 1 attempted API operation, then stop; refused hourly billing unknown |

Both views retain a one-second busy recheck for safety queue contention, not a
new independent check poll. Cold page/singleton counts may increase because
GraphQL cannot condition contexts on a summary returned in that same response.
The documented measured aggregate and steady-state savings are the target, not
an assertion that every isolated first page uses fewer operations.

## Collapsed repositories

Saved disclosure gates ordinary panel PR admission, not just row rendering.
Manual, webhook/reconnect, page/append, retry and safety demand start no group
list, sibling PR, detail or count-only request while collapsed. Already-started
requests may finish but cannot launch retired follow-ups or replace the folded
snapshot. The resolved selected-agent pin alone keeps targeted mutable facts and
its existing safety cadence; those reads never refresh group counts. An explicit
older link remains targeted, and a known cached branch match remains usable. A
cold branch-only association waits for expansion rather than listing a quiet group.
Coordinator targeted queues use the same canonical policy, including new task
links and repositories hidden by Open/Closed. Deferred folded identities do not
block expanded sibling publication or hold active-work feedback. Folded task
sections/counts retain the last-known per-tab snapshot until expansion; removed
members cannot acquire actions from that presentation. Counts/history aging do
not trigger reads. Expanded groups retain the measured budgets above; collapsed
groups use zero panel PR operations, apart from the ordinary pin exception.
This includes startup: saved folds are restored before the first list/count read,
and an all-collapsed restart reads only the explicit or cached pin. Expansion
consumes accumulated demand once with one immediate bounded refresh of the shown
tab; hidden tabs and contexts are not fetched.
Local root/branch/footer identity, enrollment/setup checks, Crew/native status,
independent Custom update attention and Core-side CI/conflict/merge monitoring
are not disabled. No external consumer of panel-derived PR stages/checklists or
checks is silently frozen.

## Agent discovery on the shared exec admission

Every Git read goes through the shared exec admission (`src/integration/herdr/exec-admission.js`,
eight soft slots across all mods, FIFO, coalescing of identical in-flight reads, silent retry of
proven pre-start refusals). Git adds no second queue and does not change that limit. It shapes
its own agent discovery before it:

- One config and one canonical repository lookup per due machine/folder per sweep, for every
  target kind, Crew-labelled agents included. A sweep over N agents in F folders makes F config
  and at most F canonical reads, plus one footer `hc read` per due unlabelled Claude Code/A1 agent
  in a GitHub folder.
- `AgentLinks` keeps at most `DISCOVERY_WAVE` (two) of those reads in the shared admission at
  once per consumer. The rest wait inside Git; a target that becomes obsolete or a panel that is
  disabled while waiting leaves without taking an admission ticket.
- The ordinary panel does not start a sweep while the selected agent's footer read is pending.
  The footer read therefore waits behind at most two Git discovery reads plus other mods' demand;
  its completion notifies, and the sweep starts on the next frame.

`tests/git-discovery-waves.test.mjs` counts this through the real admission for 20/40 agents in
one folder (with and without Crew labels) and in distinct worktrees.

## Complete request inventory

| Reader / trigger | Before | Current policy |
|---|---|---|
| Aggregate initial unknown live/history | One full PR query per identity | Repository metadata batches, then only needed details; unknown history is classified once for truthful totals |
| Aggregate warm manual/events/reconnect/show | All linked identities reread | Mutable facts only; session-final facts and their checks reused |
| Aggregate counts/history aging | Local, no GitHub count API | Local verified inventory for expanded groups; folded per-tab presentation/counts stay last-known until expansion |
| Ordinary initial/Open pages | Canonical repo lookup, then ten-row page including checks/totals | Canonical lookup then metadata/summary page and only new/changed details |
| Ordinary Closed pages | Full ten-row page with checks | Membership numbers/counts only; cached final details reused, unknown rows hydrated once |
| Ordinary events after both tabs visited | Every loaded Open and Closed page, plus older pin | Selected-tab pages only, no hidden Closed rereads |
| Older/targeted/pinned PR | Independent full PR query | Shared targeted facts, final cache, pending page result when compatible |
| Counts | Embedded in pages; one compatibility query if missing | Same; no extra count query after a complete page, shared admission/cooldown |
| Shown-open safety | Thin state/head/summary, changed details | Pending contexts inline, at most 20 detailed rows / 40 state rows per chunk; settled rows stay thin |
| Pending checks | Same safety controller | No independent polling reader added |
| Webhook burst | Delivery/in-flight-only coalescing, coordinator loses repo identity | Same immediate main delivery; retain affected repository identity; three dispatched events mean three batches |
| Hidden/disabled/obsolete reads | Existing guards, some list follow-ups unguarded | Retain shown/enabled/current-context checks and last-good facts; safety keeps its online check |
| Inactive window | Shown panel continues reads | Same as main; no activity pause or inactive-return catch-up |
| Rate cooldown | Safety blocked; other paths could retry | All panel API starts share cooldown; manual admits one bypass attempt, refusal stops fan-out |
| Access identity diagnosis | REST user, at most once per repository/refresh | Same; pure rate refusal starts no account diagnosis; refused diagnosis preserves original access notice |
| Enrollment | REST hooks pages, named-account REST user per worker | Same per-repository checks and account verification; no membership batching; transient failures reuse the existing quiet-read wake |
| Global setup notice | Relay configuration HTTP, not GitHub | Same; not counted as GraphQL |
| Ordinary agent linking | Canonical repo query per distinct machine/folder every ten seconds | Reuse verified unchanged folder identity; footer reads remain local; action confirmation stays fresh |
| Coordinator agent/older pin discovery | None: explicit task identities | None |
| Labels and linked hover | None | None: labels are not read; hover matches cached agent links |
| Legacy desktop auto-fix / Core monitor | Not panel readers | Independent, unchanged; excluded from panel totals |

REST hooks and user endpoints already avoid GraphQL. Moving full PR/check/review
facts wholesale to REST would multiply PR, check-run, status and review calls,
so batching GraphQL is preferable. Local root/branch probes, Core footer reads
and Crew status are not panel GitHub requests; Crew may have its own independent
discovery budget. Neither this panel nor its cooldown throttles other agents.

The host exposes `window().active`, but this reduced scope does not use it to
pause Git reads. Inactive/minimized windows retain main's read scheduling. No
activity deferral or native patch is added. Safety delay is cadence plus queue/read/propagation
latency, not a fixed end-to-end SLA. A stable overall summary no longer conceals pending numeric changes: pending probes
include the existing context selection in the same repository request. This preserves
newest-workflow/rerun counting; raw rollup aggregates include superseded runs and
are not used for displayed counts. PR 64's live aggregate was 16/17 under the
pass-state rule, while full-detail filtering and GitHub's list both showed 11/11.

## Pending numeric-read budget

A bounded steady-state probe remains one GraphQL operation per repository/chunk,
estimated about one hourly point before and after. Live one-PR measurements were
cost 1 / nodeCount 1 for aggregate-only and cost 1 / nodeCount 101 for the existing
full context selection. Pending probes deliberately choose the latter for correctness.
Live read-only queries repeating PR 64 under ten and twenty aliases measured cost
1 / nodeCount 1,010 and cost 1 / nodeCount 2,020 respectively. The existing
20-detail-row cap therefore bounds a fully detailed chunk at about 2,020 nodes;
a mixed chunk can add up to twenty thin aliases (about 2,040 nodes total). Settled aliases
remain thin, with at most 40 total aliases per chunk. Selected fields are unchanged;
these are connection-node estimates, not a count of every returned object/scalar.
Additional chunks add operations; a newly changed settled row can still require the
existing detail follow-up. Pending event/list/target refreshes also reread details
rather than reuse an unchanged PENDING summary. Pending shown rows use 45 seconds
even when enrolled (about 80 one-chunk cycles/points per hour, formerly 30 at 120
seconds); settled enrolled rows keep 120 seconds. After more than 90 seconds
without numeric confirmation, the next eligible pending cycle requests fresh
facts past coalescing shortcuts. Active reads and rate cooldowns are not bypassed;
existing cooldown refusals retry at their absolute expiry, without another event.

The existing first-100 limit remains: hasNextPage causes incomplete-context refusal
and retention of last-good facts, not publication of a partial total. This change
does not add context pagination or claim correct fresh counts above that limit.
