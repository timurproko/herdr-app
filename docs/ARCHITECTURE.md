# Custom architecture

This is the decision guide for future customization work. Read it before adding a
feature or changing runtime files. See [the audit findings](ARCHITECTURE-AUDIT.md)
for resolved issues and remaining coupling risks.

## Ownership model

| Area | Owner | Rule |
|---|---|---|
| Checkout `src/` | Custom source | Edit here |
| Checkout `tools/`, `tests/`, docs | Custom development | Build/deploy/test logic only |
| Checkout `dist/` | Generated | Disposable; never edit |
| `mods/custom-*` | Installed Custom output | Flat direct children required by Herdr; never edit |
| `layouts/Custom.json`, `themes/Custom.json` | Installed Custom output | Deploy from source |
| `.customizations/runtime/` | Installed workers | Generated from the project |
| `.customizations/backups/`, `recovery/` | Machine-local safety data | Never sync or use as source |
| Unprefixed `mods/*`, `frame/*`, native layouts | Herdr | Read-only except approved registry patches |
| `shared.json`, `data/`, `.state/`, sessions | Herdr runtime state | Access narrowly through supported APIs; never rewrite wholesale |

Herdr discovers mods as direct `mods/<name>/mod.json` children. A nested
`mods/custom/feature` hierarchy is therefore not supported. `custom-*` is the
runtime ownership namespace. Herdr may add `gpui-kit.d.ts` and `jsconfig.json`
inside those directories; those two files remain host-generated.

The report uses Herdr's `installed.json` as read-only ownership evidence, never
assumes that every unprefixed directory is vanilla, and flags uncatalogued mods
as unknown. Catalog membership does not prove bytes are stock: use integration
baseline checks for reviewed coverage and `doctor` for Custom ownership hashes.

Run this read-only inventory whenever ownership is unclear:

```powershell
npm run report:ownership
```

## Choose the least-coupled extension

Use the first row that can implement the request.

1. **Existing private feature mod** — add behavior under `src/features/<feature>/`.
2. **New private mod** — use `custom-<name>` and compose it into `Custom.json` or
   open it explicitly as an overlay.
3. **Shared UI/model/service** — place reusable code in `src/ui/`, `src/shared/`,
   or `src/services/`; package a local copy into each sandboxed mod.
4. **Layout/theme change** — use `src/appearance/` and preference projection.
5. **Herdr facade adapter** — handle public API/command renames centrally under
   `src/integration/herdr/`.
6. **Native compatibility patch** — last resort, requires explicit approval,
   reviewed stock snapshots, guarded restore, tests, and a registry entry.

Never rebuild Herdr/herdr-core, edit native binaries, or patch an unprefixed mod as
a shortcut. The former `confirm`, `prompt`, and `toast` patches demonstrated why:
Herdr quarantined them as `*-edited-*` and warned after every relaunch.

## Adding or changing a private mod

1. Put canonical code in `src/features/<feature>/`.
2. Name the runtime mod `custom-<feature>`.
3. Add its entry to `customization.json.features` when it is a new mod.
4. Map every entrypoint, asset, worker and shared helper in
   `customization.json.files`.
5. Import host APIs only from local `./host.js`.
6. Add the mod to `src/appearance/layouts/Custom.json` or open it explicitly.
7. Add focused regression coverage and update integration expectations.
8. Run validation and deploy through the guarded tools.

The build deliberately injects these integration files into every mod:

- `host.js` — sole direct `herdr` importer.
- `compatibility.js` — reviewed version/API/command profiles.
- `identity.js` — stable Custom identity.
- `terminal-labels.js` — current namespaced working-directory/home reports.
- `exec-admission.js` / `exec-clock.js` — shared soft execution admission and public task-clock waiting.

Do not manually duplicate those files in feature folders.

## Dependency boundaries

- `src/appearance/`: layout/theme composition, not service behavior.
- `src/features/`: one user-facing feature and its local controller.
- `src/ui/`: reusable presentation and interaction primitives.
- `src/shared/`: reusable models/state helpers/assets.
- `src/services/`: filesystem, process, network, terminal discovery and privileged work.
- `src/integration/herdr/`: host facade and compatibility only.
- `src/integration/shell/`: shell reporting hooks.
- `src/integration/native-patches/`: approved native exceptions only.

Large built-ins-only Node workers may be listed in `compressedNodeWorkers` in
`customization.json`. The build emits a deterministic gzip/Node wrapper at that
same mapped output path, preserving the full canonical source byte-for-byte.
This keeps `hc` remote `node -e` transport below Windows' 32K command-line limit;
it changes packaging only, not credentials, endpoints or collector behavior.

A UI mod may call a narrow service worker. A service must not depend on rendered UI.
Runtime UI mods, deployed workers and shell hooks must never import from a source
checkout. Deploy owns `.customizations/runtime/shell/{bash-cwd-loader.sh,bash-cwd.sh,powershell-cwd.ps1,revision}`.
Profiles explicitly source the installed loader/reporter using `HERDR_APP_HOME` or
`~/.config/herdr-app`; exact profile lines are in README's Installed shell reporting.
Bash captures the loader directory when sourced and reads sibling files there.
Deploy publishes a deterministic content revision after script updates; compatible
payload changes reload only at idle prompts, preserving status and existing hooks.
Relocation or dispatcher structural changes require one explicit idle-prompt
re-source/new shell. No profiles, external yadm markers, terminal input or running
processes are changed by deployment.

## Host API changes

Feature code imports `./host.js`, never `herdr`. After a Herdr update:

```powershell
npm run check:host-api
```

- API or command rename: update `compatibility.js`.
- Return-shape change: normalize it in `host.js`.
- New API: add a thin facade export and contract entry, then use that export.
- Newer unreviewed Herdr version: required public APIs/commands and the import
  boundary still gate deployment, with a visible review advisory. Review metadata
  is not permission; App versions older than 0.1.13 or invalid version evidence fail.
  Tab-move retains separate minimum/capability/generation/shape checks and an
  advisory source audit. Native patches require independent reviewed-byte evidence.

Temporary diagnostic mods also receive the same facade through
`tools/temporary-mod.mjs`.

The facade shares eight soft exec reservations through the public App model, not
policy-local sessionStorage. Every dispatch has a finite native timeout (30 seconds by
default, capped at ten minutes); accounting expires fifteen seconds later if an owner
cannot settle. FIFO tickets also expire if their task stops renewing them. The
[native exec lifecycle audit](EXECUTION-CAPACITY-AUDIT.md) explains why native work may
rarely outlive these leases: eight-slot headroom is mitigation, not completion proof.
Only opaque token/expiry metadata lives in `custom.exec.admission`; commands, paths,
credentials, outputs and replay payloads never do. Existing preference allowlists do
not export this scheduler state. Build and temporary-mod packaging include the helper.

`exec(command,args,{read:true,current,done,signal,sleep,coalesce,key,...native})`
opts a verified read into queuing/coalescing and quiet capacity retries. The metadata is
consumed by the facade; native receives only cwd, on and its finite timeout. `current`
is rechecked before dispatch and publication. Matching current reads share a flight
within their mod graph; route, cwd, payload, timeout and optional key must match.
`coalesce:false` preserves a deliberately fresh read. Independent mod graphs still
share the App reservation budget. hc's safe read/get/ls and machine-ls verbs use read
semantics; hc exec requires explicit classification from its read-only caller. hc uses
native exec's bundled binary lookup with the declared Core timeout plus five seconds
for delivery (still capped at ten minutes), avoiding its old fixed-30-second wrapper
cutting short normal 60-second reads. Remote readTextFile and knownAgents also enter
the shared budget because those native APIs can internally start Core execs.

Git page/targeted/aggregate reads forward their effective surviving-subscriber guard;
root, branch, footer, notice and action-time identity reads carry captured generations.
Files batched listings/marks, Settings folder browsers, Crew checks/fleet/project lists,
Usage collection, profile catalogs, status branches, palette metadata and update status
use the same read contract. Existing domain controllers keep their single-flight and
one-catch-up rules; no scheduler wake may admit a collapsed Git group. Profile catalogs
remain machine-scoped services, not disposable popup reads. Confirmed recycle, launch,
setup, reset, access-policy and native-management operations remain non-coalesced
actions: identical commands never imply permission to replay them. Retiring an owner
stops queued reads and follow-ups, not its already-dispatched native process.
Cancellation keeps its `obsolete` marker through batch/domain adapters; owners discard
it before formatting errors, trying fallbacks or publishing a failed check. A Files
child fold can cancel demand while the parent machine/folder context is still current,
so that context check alone is insufficient. Batched sibling successes still publish;
failures for collapsed children do not. Git root and branch admission both require the
panel to remain shown, and even pre-dispatch cancellation retires the root busy latch.

The same helper classifies native pre-start capacity refusals and outer unavailable
RPC envelopes. Reads stay pending with 100ms exponential delays capped at two seconds;
no panel sees that exception or loses last-good content. One shared cooldown prevents
independent copies from retrying in lockstep. Superseded demand stops retrying. Git's
footer deadline runs only during dispatched work, not while waiting for admission.
Actions never replay, including proven pre-start refusals: they get **App is busy.
Try again shortly.** and a shared five-second-throttled notification. Quoted/encoded
child failures are sanitized but never prove retry permission; real non-capacity
failures remain actionable. Successful user data is not rewritten just because a PR
title happens to quote the diagnostic. No raw diagnostic is saved in the scheduler.

Herdr 0.1.16's public SDK, commands and stock provenance are reviewed in
[the compatibility record](HERDR-0.1.16-REVIEW.md). The separate tab-move document review below also permits App 0.1.16; neither
review opts in additional native patches.

Deployment accepts explicit `--source` selectors for mod/runtime-only updates when
unrelated branch outputs are already installed. It retains unselected ownership
hashes and bytes, never prunes, and leaves layout/preferences byte-for-byte intact.
Dependency reloads use the existing verified-owned entrypoint rather than an older
branch's copy. This remains a guarded build/deploy operation, not a manual runtime
edit or a way to adopt unknown output; see [commands](COMMANDS.md).

## State placement

| Need | Storage |
|---|---|
| Host/session state | Read through Herdr APIs; never copy session state into source. The explicitly authorized tab-move adapter is the sole Core-document write exception (below) |
| Custom cross-mod state | Namespaced `shared("custom.*")` keys |
| Per-mod ephemeral UI state | View fields or mod-local `localStorage` |
| Portable user preference | Private, versioned snapshot under `<Herdr home>/preferences/`, never the checkout; shipped defaults remain in `src/appearance/` |
| Generated deployment ownership | `.customizations/manifest.json` |
| Recovery/rollback | `.customizations/backups/` or `recovery/` |

Do not sync credentials, account caches, usage reports, sessions, `shared.json`,
`data/`, `.state/`, sockets or window files. Current runtime identifiers use only
`custom-*` and `custom.*`. Old namespace migration tools and label aliases have
been retired; third-party license notices retain their original attribution.

## Fleet context contributions

Crew owns `plugins/crew/fleet.js`: installed status supplies owner/task terminals
and task PRs. Verification prefers explicitly advertised `crew status --json --view
fleet`; legacy Crew uses projected `crew status --all --json`. Discovery runs later
as a separate lower-priority read with `--discover-prs` when shown Git needs inventory. See [the exact transport and Crew capability contract](FLEET-STATUS.md). `custom.crew.home=1` is only a role hint;
`crew.home` is a worker home tag. The resolver joins exact live machine-qualified
terminals to actual panes/spaces and verifies the fleet adoption identity. Missing,
ambiguous, moved or cross-machine identities fail closed. Unrouted custom homes
remain ordinary spaces. No Crew record is changed and no new companion is needed.

Registry `pluginWorkspaceLinks()` and `pluginPullContext(space)` expose read-only
contributions; lifecycle events refresh them after yielding. Crew's `recordedSource`
adapter accepts discovery version 1 only with complete, valid status/URL/source/reason
combinations on every task. Known canonical HTTPS GitHub URLs become sanitized task
PRs. None means no PR on that read; unavailable (including budget-exhausted) means
unknown. Both survive live/history binding and the generic pull context's
`discovery: {version:1,tasks:[{task,historical,status,url,source,reason}]}` alongside
links. No-link diagnostics add no row or worker authority. Unsupported/missing versions
retain recorded-only links without asserting none; malformed v1 results fail the read
rather than publishing absence. Discovery never changes pair identity, live membership
checks or durable display records. The removed generic incomplete-list notice stays
absent for both new and older Crew. Coalesced per-machine reads use the existing
Spaces lifecycle, a 10-second TTL and expiring sanitized runtime facts under
`custom.fleet.links`; preference/plugin generations invalidate late responses.
The installed-tool reader uses the existing read-only machine transport with a
25-second discovery timeout and 15-second recorded-only allowance. Exact unsupported
view/discovery refusals permit capability fallback; all attempts share 40 seconds
inside a 45-second maximum transport envelope. Authentication, transport and timeout failures
never trigger it or mean none. Missing/unknown discovery versions reuse the first
payload, with no extra call. An explicit help advertisement is required because
old Crew silently ignores unknown status flags. Host-local capability evidence in
`custom.fleet.capabilities` is keyed by the CLI path and modification time, rechecked
cheaply on every read and reused across copies/reloads; unchanged installations do
not run help per request. This benign capability cache grants no action authority.
The existing PowerShell request
projects unused fields before native encoding without changing historical Open/Draft
eligibility. Bounded Base64/UTF-8 pieces yield real native task turns via zero-delay
one-shot callbacks; no new periodic recovery scheduler is introduced. Only the
recurring Spaces lifecycle owns native reads; transient Settings/Git entrypoints
request or join its service. Shared two-second owner liveness is renewed by that
lifecycle only while its actual Task is not done, bounded by the 45-second maximum
transport envelope. It does not extend action freshness. Raw receipt switches to a
separate two-second processing deadline before parsing or decoding. A dead task,
retired owner or abandoned processing leaves an expired-read marker; the existing
lifecycle replaces it independently of finally and prior attempt TTL/backoff. Generation, token and exact identity checks remain unchanged. There is no
new healthy polling loop; the existing 10-second TTL/refresh cadence is unchanged.
Spaces invokes the provider at init and from its existing 250 ms lifecycle, including
after cold start or mod replacement. A cold failed first read never invents attachment;
new canonical Crew rows may be briefly deferred as described below, while remembered
display survives uncertainty. Abandoned
transport ownership expires within two seconds plus one lifecycle tick, including
across module replacement. Older leases without liveness evidence receive the same
short recovery bound rather than a remaining 45-second wait. Recorded verification
publishes before discovery; enrichment cannot renew verification age or replace pair
identity and preserves unchanged previously discovered links during recorded refresh.
Failure-only recovery stores one generation-scoped retry deadline in those runtime
facts: 2 seconds, 5 seconds, then repeated 10-second delays measured from failed
completion. Every retryable reason has this cap, including timeouts and transport
errors on ready remote machines; no slower reason-specific schedule is introduced.
Unready remote layouts retain the existing read gate and resume eligibility when
ready. Persisted deadlines from the older 15/60-second policy are rejected rather
than delaying a replacement module. The existing 250 ms Spaces lifecycle services deadlines;
no second scheduler or timer is registered. Lifecycle-triggered reads respect the
deadline even if the old failed-attempt TTL would have expired; explicit Refresh
may bypass backoff but never an active reader. Success, disablement, disappearance
of applicable candidates or authoritative absence clears recovery. Partial PR
discovery alone does not escalate it. A new mod copy respects the shared deadline
without inheriting action permission, and expired abandoned reads leave a discard
diagnostic before replacement. Healthy and workerless-history refresh stay normal.
Sleep or a blocked UI naturally delays callbacks; this is not a wall-clock service.

Crew's `fleet-diagnostics.js` preserves bounded machine-scoped reason, time and
attempted/current generation under runtime-only `custom.fleet.diagnostics` (at most
256 entries). Current failures and obsolete discards have separate slots, so an old
reply cannot replace newer binding, freshness or failure facts. The last resolved
failure remains evidence, not action permission. Reasons are allowlisted; numeric
exit/timeout facts and bounded native owner/space references are allowed, never raw
process errors, task inventories, home paths, transcripts or credentials. Generic
presentation context carries only the relevant sanitized verification fact; Git
uses the cold panel `Refreshing…` message's tooltip without importing Crew code.
Warm header bulbs/tooltips are removed. A generic presentation-only `loading`
boolean reports an unexpired current-generation read for the exact parent/owner;
it grants no action authority and distinguishes pending verification from a dormant
retry. Git uses that work evidence for its warm under-header glow. Empty verification adds no special header text. A uniquely
routed cold coordinator hint can route Loading even before a failure, with empty links, not a pair,
verified home or GitHub/worker authority.

The existing facade `writeTextFile` is exported by the plugin API for a narrow owned
log at `.customizations/fleet-verification.log`, not the updater's `update.log`.
Yielded best-effort read/CAS writes keep at most 128 lines / 64 KiB, serialize within
a mod and retry a conflicting write once. Shared episode markers deduplicate the
same reason/generation across copies. Logging failure sets a diagnostic flag and
cannot prevent verification; runtime facts remain available. No diagnostics IO
runs in render or native checking. This file and runtime key are never portable.
Only the default-off Spaces boolean is portable. Raw reports, task files and
pending ordering operations are not exported or replayed.

Successful publication separates durable identity (`custom.fleet.display`, version
1) from expiring status facts, pending leases and retry timestamps. The durable
record contains only bounded machine/space/home/owner references and adoption facts,
with one pair per machine; no task/PR inventory, reports, transcripts or credentials.
Public shared values are persisted by the SDK. Pure Spaces projection and Crew tag
reads restore that record in the first available native-space frame after a cold
start, mod replacement or layout switch, without render-time writes or IO. It is
excluded from portable preferences. Preference/plugin disablement hides the pair
and revokes fresh authority but preserves that memory for same-render enablement.
Completed negative results or ready native-space absence prune it; another
machine's loading layout cannot erase its record.

Presentation has no wall-clock expiry. Its bound is the lifetime of the exact pair
identities, not repeated re-earning after unrelated topology events. Fingerprints
include only parent/child presence, coordinator owner/home membership and fleet
adoption facts, never unrelated names/order/selection/tabs/panes. Errors do not
publish `status:null` or renew success age; independent attempt timestamps back off
retries. Crew lifecycle hooks explicitly yield before persistence, leases or reads,
including when native spawn begins inline.

Move and Git/worker action queries still require a current-runtime witnessed status
result, 30-second freshness, matching dependency fingerprints and exact live membership.
Persisted timestamps/tokens cannot authorize a cold module. Consumers can witness a
shared in-flight read, preserving coalescing across mod copies, but completed crash
leases are not fresh verification. Space-only block ordering uses the displayed
remembered link, revalidating exact captured pair identity and native acknowledgements
at commit. This exception reorders spaces only; it never permits terminal/tab moves,
worker navigation, messages or cross-space colour writes from remembered identity. Git requests presentation context
only to retain already-loaded same-home rows/counts/folds with the under-header glow during pending work, or
show `Refreshing…` with that glow and no repository header/count, extra header label or restored inventory on cold start.
There is no cross-toggle identity/inventory cache. Off or a scope change clears
the aggregate's entries; on shows Loading until fresh verification and facts arrive.
Same-context outages retain presentation only, never fresh action permission or Stale text.
Enabled current coordinator candidates pending verification or retry never fall
back to ordinary folder Git. Only a witnessed completed negative whose dependency
signature still matches the current native snapshot suppresses Loading. Old owner
results and diagnostic reasons alone never decide a new candidate's empty state. It starts no task
GitHub reads or worker navigation from stale context, and pauses its relay consumer,
not the chrome-owned shared broker or independent update checks. Fresh verification
resumes targeted reads and controls; different selected spaces or confirmed ownership
changes cannot inherit those rows. Git additionally matches the successfully
verified live-task membership, independently of the pair/adoption fingerprint: a
Core-first worker exit cannot silently remove its PR before Crew publishes a
completed record. A working/finished mismatch remains unverified rather than renewing
action freshness, while existing same-home rows remain unverified with the breathing line only while reconciliation is pending.

Spaces accepts multiple verified same-machine children per coordinator through the
existing registry contribution. Crew placement v1 validates `crew.space.version=1`,
`mode` and `project` against each supplied status task project and exact native
membership. Saved `name` is independently validated repository display metadata,
not a project-identity equality check: aliases, directory case/dots and internal
repair `core` captions are accepted alongside legacy project/`crew` names. Live
and durable decoding share the nonblank, control/separator-free basename check
with a 4096-character bound; conflicting names within one child still refuse.
Older minimal fleet views omit task projects: only combined placement can
accept that absence, because its child identity is project-independent. Present
malformed/contradictory projects still refuse; per-project placement always requires
matching authoritative task project evidence. Legacy/combined `fm-crew-<home>`,
`-project-<registered-name>` and internal `-self` (`crew:self`, repository display name) are supported together; `crew.home` remains
unchanged. The transport keeps task project, not reports or placement authority.
Durable display identity may contain multiple child placement records, never PRs.
Projected child order follows native order; explicit user names override project
metadata. Parent drags move the whole block; child drags permute only their own
sibling native slots. Canonical membership/binding guards remain stable across
expected sibling permutations, while exact native before/expected snapshots reject
concurrent changes. Parent fold identity normalizes member order, including legacy
stored keys. No separate sibling-order persistence or shortcut remapping exists.

Spaces presents accepted same-machine blocks using Agents' shared child branch
and parent disclosure primitives, with a shared vertical stem and final-child corner. The child retains its native index and badge
colour inheritance, but is indented; neither row has a chain and only the parent
shows lowercase `crew`. Casing is changed only at the Spaces rendering boundary;
the shared plugin contribution and terminal-pane `Crew` badge remain unchanged.
Unrelated tags and worktree metadata keep their ordinary trailing
edge. Childless Crew labels end at the machine-chevron glyph's right edge with
no empty count/disclosure rails; connected parents retain their label/count/chevron
grid across folding. A separate local `custom.spaces.parents.folded` set is bounded to 256 exact
machine/block/binding keys and is never exported. Full block order remains the
reorder authority; only drawing/drop geometry filters hidden children. A folded
parent moves its hidden child too. Selection and delayed attachment never write
fold state or highlight a parent for its hidden child. Computer reconnect keeps
`machines.folded`; a hidden rename target uses the native prompt rather than an
invisible inline editor. Compact rail membership and native shortcuts are unchanged.
Cross-machine candidates remain independent.

Cold worker arrival does not require a saved child: Crew's pure pending contribution
recognizes its reserved automatic-ID grammar against a unique routed live coordinator
on that machine, then reuses native membership/placement validation to reject conflicts.
The ID is only a drawing hint, never a verified relation. `Spaces.arrivalLinks` keeps
an app-view-only first deadline keyed by qualified child and coordinator identity;
partial labels do not reset it. Expanded rendering suppresses that provisional row
for at most three seconds, including before the next lifecycle tick. The existing
250 ms timer requests expiry paint even when ordinary Git readiness has settled.
Once released, the same native identity cannot be repeatedly hidden; disappearance
retires the marker. Both arrival maps cap at 4096 entries and fail visible at capacity.
Compact badges and verified child blocks bypass the hold. No render-time IO/shared
writes, durable inferred links or new periodic timers are introduced.

Crew saves a preparing task/launch intent before Core creation, but publishes the
concrete terminal address only after the labelled Core launch returns. An owner-only
or preparing snapshot therefore cannot yet supply the recorded/native join. Cold
enrollment participates in dependency signatures even without adoption history; a
pre-arrival reply becomes obsolete. A coherent preparing task without its address
cannot negatively acknowledge its pending member. While awaiting address publication,
at most two lifecycle rechecks are due at 500/1500 ms within the original three-second
window, coalesced through the existing lease. Active reads and failure backoff still
win; transport failures are not absence. Exact completed negative evidence releases
an unverified row immediately. The normal ten-second healthy TTL and durable verified
presentation/action boundaries are unchanged.

Direct colour choices require only the captured native space ID on its captured
machine, not Crew proof. The popup never changes its target after opening.
Cross-space colour is a separate binding-scoped action, not live-worker navigation.
The generic `pluginAllows('spaces.color', {pair})` guard accepts the exact displayed pair only
after a successful status read in the calling mod (or a witnessed shared read).
That success records `displayIdentity` and its dependency fingerprint alongside the
existing expiring runtime status/token, not in the durable display record. The guard
requires the witnessed token, ordinary 30-second freshness, ready machine layout,
matching current owner/home and unchanged displayed pair/adoption fingerprint.
It therefore handles live, retained finished and retained empty fleets uniformly,
including remote pairs and cold restoration after the first successful verification.
Persisted display or a fresh owner without a matching successfully verified retained
child cannot grant cross-space colour permission. This does not broaden live move
links, Git reads, worker navigation or exports. Only a palette that targets a
different space emits the verification refresh lifecycle; it yields before reads
and joins the shared lease when possible.

`plugins/git/mod/aggregate.js` consumes the registry's explicit task context only
for the selected coordinator in the default task scope. Live generic PR links carry their verified native
child-space ID. The pure repository inventory projection ranks a repository by
its earliest same-machine connected child representing exactly one repository;
combined multi-repository children and finished-only unmatched sections retain
the baseline tail order. Native sibling acknowledgements update this projection
without scope/cache reset, IO or changing rows, counts, folds or loading. Retained
same-scope associations remain presentation-only and expire with their inventory. It reads exact validated task PR URLs on that machine with
three bounded concurrent requests, keys rows by repository plus PR number, and
never probes the coordinator's directory. Working/reported live terminals are
eligible. Same-home closed-task records and reported tasks whose terminals have
ended or disappeared contribute validated links without live worker authority;
they cannot establish a fleet child. Reported means completed, not necessarily
still running. Their absence cannot block verification of the entire home; a
still-live reported terminal retains exact native-membership checks. The verified owner/home
PR scope excludes the optional child so last-worker exit does not discard PR facts.
Full PR identities deduplicate before reads/counts; current live sources win robot
selection, and historical-only rows have no target. Captured robot callbacks still
require a current live source.

Historical-only Open/Draft rows remain eligible. Merged/Closed historical rows use
GitHub's existing `mergedAt`/`closedAt` fields and expire after 24 hours; missing,
invalid or future completion dates do not admit historical Closed rows. Live-task
rows retain normal eligibility. Repository/global counts use the same eligible
rows, and repositories containing only excluded history have no empty headers.
Candidate facts remain bounded for webhook reopen/merge events; aging does not poll
GitHub. The existing 1 MiB/4096-task source limits and three concurrent targeted GitHub
reads remain; status uses the 25-second discovery / 15-second capability fallback
bounds described above. No private task timestamps are read. There is no extra task heading or generic incomplete-list notice, single
active pin or repository-wide PR inventory in this default scope. Missing task links
still cannot be inferred by the app from transcripts or branches.

The coordinator-only checked scope rows in Git's shared options menu use
`pull-scope.js`: `custom.git.coordinator.scope` version 1 persists only `tasks`/`all`
and a save revision, not inventory, routing or authority. Ordinary Git ignores the
choice. `coordinator-pages.js` is the separate All page owner, reusing aggregate
context/action verification and section publication but not its targeted task queue.
It derives canonical repositories from all fresh same-home task PR links before tab
filtering, then composes existing routed `readPullPage()` and shared fact/admission/
backoff helpers. It never scans registered idle projects or guesses worker targets.
Each selected-tab repository starts at ten and cursor-loads ten near the bottom or
from one existing-style Load 10 more row; that row participates in TaskReveal's
geometry and item cap. All counts come from repository totals, and Closed has no
task-history cutoff. Cold bootstrap remains bounded; initialized folded sections
(including task-seeded sections on scope switch) stay quiet. Scope and generation
changes retire subscribers before replacement; warm returns retain bounded pure
page snapshots, while unknown source identities authorize nothing. Repository-wide
rows gain actions only through independently verified current task membership.
Menu scope rows have icons, labels and the standard check mark, with no tooltip or
explanatory body text. The options Popover owns a focus handle separate from enrollment.
The shared panel kit owns options-menu surface, headings and checked rows; Git
supplies only its captured choices and action/keyboard state. Render-time options
identity uses the current frame; event handlers recheck live identity.
Repository invalidations dirty both tab pages but pump only the selected tab, so
hidden demand survives until entry without hidden-tab requests. Publication projects
facts in page-key order rather than historical fact-map insertion order. After Open
bootstrap, an unread folded Closed page with a positive authoritative total keeps
its real count/header/chevron without fetching its body. Zero or unknown totals
cannot fabricate a header. Tab readiness separately remembers header-only and
loaded-list presentation: expanding an unread page shows cold Loading until facts
arrive, while an already-shown folded header survives same-scope verification loss.
Each repository's All page follows the state table in the change's design notes
(`openspec/changes/archive/2026-11-30-git-panel-header-fixes/design.md`, "All-scope
repository page states"). Switching to All seeds warm agent rows and carried All
totals, never page lists: unread pages keep `keys: null` and show that repository's
retained facts until its own read replaces them. A read prunes only its own
repository's facts, so a sibling finishing never removes rows or headers, and a
failed read keeps its last-good rows. A folded repository whose selected-tab total
is unknown is admitted for its first page (a probe that keeps its admission until it
settles), also after a failure, so its retry deadline and Refresh recover it; known
totals keep folded groups quiet, including across an All → task → All round trip.
A tab is called empty only when every repository's total for it is known to be zero.

`ui/ui.js` owns `sidebarSectionHeader`, the common machine/repository header shell
and right-edge chevron; Spaces retains its own actions and guarded folding.
Aggregate repository headers inherit Git's disclosure default (initially expanded)
and individual exceptions, and show canonical owner/name,
the selected-tab eligible task PR count and the shared chevron. The count uses
the shared 24px centred header slot with TRAILING's adjacent gap and icon axis;
it counts full task inventory rather
than mounted rows or GitHub repository totals. The flexible name
uses all remaining width; a clipped invisible natural-width probe and the label's
available width enable its full-name tooltip only on actual overflow. Geometry is
local, scope-keyed and updated after layout with changed-only notifications, not
render-time effects. Internal task totals still include last-known folded repositories, retaining
unknown/incomplete metadata for unread identities; Open/Closed controls show labels
only, without badge subtrees or reservations.
The shared `src/shared/group-disclosure.js` supplies Git's packaged
`repository-disclosure.js` and Agents' group disclosure. Agents uses a separate
`custom.agents.groups.disclosure` record with the renderer's exact case-sensitive
group IDs, not repository canonicalization or machine-derived IDs; sub-agent
folds remain separate. Git's adapter owns a version-1 localStorage record
(`custom.git.repositories.disclosure`) with a global collapsed default and
canonical repository exceptions. Initially expanded, it imports the previous
`custom.git.task-repositories.folded` set as collapsed exceptions until an explicit
new-format save; the old key remains rollback data. Individual chevrons toggle
only that repository's exception; the strip's shared three-dots menu offers the
opposite bulk action, applying its captured default once and clearing all exceptions,
including hidden repositories. Menu rows/surface and the heading-style more glyph
reuse the existing UI primitives. Spaces, Agents and Git compose the same
`panel-kit.optionsPopover` and `optionsMenu`: one native Popover owns pointer
toggling, right-aligned anchoring and outside dismissal. The existing shared
placement helper chooses above near the bottom edge. Separate retained trigger
and content focus handles avoid focus aliasing; a single foreground callback
returns trigger focus after native dismissal finishes, rather than a focus loop.
Rows consume their captured action once and close, including Spaces icon choices. The policy survives
agent/space/tab changes, panel recreation, disable/re-enable and app restart on
this client, separately from PR snapshots and without portable preference export.
An unchanged or refused store preserves unsaved in-memory choices; restart
persistence requires working localStorage. Unsupported data is not rewritten by
restoration. Saves carry an optional monotonic revision in the same version-1
record. Byte-only reconciliation could accept an older frame snapshot after an
acknowledged save and immediately reverse a fold; lower revisions cannot replace
newer in-memory choices. Real later cross-view writes, including ABA choices,
still reconcile. Menu callbacks are single-use and apply explicit desired state
rather than blindly inverting current state again. Retained views reconcile saved disclosure before section publication.
Toggles now also gate panel PR-read admission: no preference export or
Crew/host-document writes. Collapsing starts no group list, targeted PR, count-only
or detail work; already-dispatched requests cannot start follow-ups or publish
into the folded snapshot. Expanding (chevron, bulk toggle or another view's save)
schedules the normal eligible bounded refresh at once in the shown context only.
Startup and panel recreation remember disclosure but bypass its read gate for the
normal bounded cold bootstrap. Bulk disclosure stays disabled during first Loading;
real sections/counts replace Loading with saved folds already applied. No PR facts
are persisted or invented. An ordinary first page or complete coordinator first
facts end bootstrap admission; failed initial facts retain existing guarded retry
admission. Compatible warm snapshots retain readiness rather than bootstrapping
again. Completed native aggregate Tasks that skipped finally retire their pending
leases and captured subscriber authority, then prune only obsolete GitReads queue,
target and list leases. A replacement can dispatch and publish even if the old
native promise never settles; its facade execution reservation is not released
early. Actionable Refresh feedback never becomes a permanent cold busy latch.
Repository-scoped epochs reject collapse-expand races without retiring unrelated
repositories. Folding also removes that group's pending logical leases immediately:
an already-dispatched native request retains its shared capacity reservation until
settlement, but cannot hold expanded-group publication or safety globally busy. Fold state survives tab/context changes and panel recreation.
Scoped rows/errors and repository-specific diagnostics fold with the body; global
setup stays visible. Folded per-tab headers/counts retain the last-known section,
including across local task membership/history aging, until expansion; action
membership and context/enable invalidation still take precedence over display.
Deliberately deferred unknown entries do not keep cold publication or warm activity
waiting. The ordinary selected-agent PR alone keeps targeted/event/safety reads
when folded, without refreshing siblings or group counts. One shared projection derives selected-tab sections from known eligible rows
or an applicable `readNotice` before applying folds. Header eligibility separately
requires selected-tab PRs: notice-only sections have neither count nor chevron,
ignore saved folds and never acquire synthetic continuation headers. Unknown-state queued,
in-flight and quiet-deferred first reads share one muted `Refreshing…` row directly
below Open/Closed, above the scroller; cold partial successes remain staged and
create no unknown-only headers. Published same-home return/background lists stay
mounted without body progress text; the single native glow below the Git header
covers first loads and active updates and stops on completion or failure. Quiet warm cooldowns are not active
requests. Bounded pure published snapshots are distinct from collected facts, so
leaving an unfinished cold load cannot turn partial successes into a warm list. An applicable actionable failure retains its notice, without its section header or fold suppression while cold Loading is shown; confirmed
missing and known ineligible history do not leave Loading behind. Empty settled sections have no header,
but disappearing sections retain saved fold keys. A settled tab with no qualifying
sections uses ordinary Git's **No open pull requests** / **No closed pull requests**;
notice-only and folded eligible sections are not empty. Notice-only feedback
uses the same 28px first-line text anchor as repository headers; native wrapping
can grow it below that anchor and its measured height remains reveal-owned. Pending/unverified feedback
is unchanged. The selected presentation reveals ten items initially, including headers,
notices and rows, then appends ten near the scroll bottom without inventory IO.
An unfolded header at a reveal boundary waits for its first row or visible notice;
no transition may leave it alone. Sections without selected-tab content or a
notice are omitted even if a saved fold key remains. Cold panel Loading is not a PR,
repository body, reveal item or safety target; it remains visible through folds.
Warm native line activity has the same separation and never grants action authority.
Same-home returns restore pure runtime presentation from at most four snapshots
and 4096 admitted identities, with no native handles or callback-bearing trees.
Exact scope and provider/Git enable generations reject stale cache/read results;
Git/Crew/attachment off-on and restart cannot restore old inventory. Fresh
membership reconciles restored facts before actions; hidden snapshots do no work.
Per-tab reveal/anchor facts use separately bounded pure snapshots and new native
measurement identities on re-entry.
Internal global counts remain unknown while any
admitted identity lacks authoritative facts or confirmed absence. Compatible last-good
same-scope totals survive new unread membership with loading metadata; removals and
history expiry still reconcile. Complete-count snapshots update in the controller
lifecycle, never from render, and coordinator totals never use repository inventory. Every revealed unfolded row stays mounted: PRs retain 74px blocks, shared headers
retain their control height and notices retain keyed native heights. A measured
60-PR/100-item cap bounds the mounted batch; one quiet end Show more advances it
and cycles from the last batch to the first. Full row batches defer excess arrivals
until a slot frees or a batch cycle; already revealed PRs are not evicted for them.
There are no viewport spacers.
Native handles supply render-time fade geometry and event-time bottom detection;
consumed scrollbar input may defer fades/reveal until the next render/event. A
finite post-batch layout check fills underflow, not polling. Revealed depth and
stable scroll identity are per home/tab/batch. Same-context insertions preserve
surviving row anchors rather than resetting scroll; enrollment stays outside it. Distinct-string native
probe widths use a bounded zoom/style-keyed cache; PR row presentation caches
immutable facts, never native callback-bearing elements. Rows carry no labels,
stages or verdicts, and reads no longer request them. See
[GIT-RENDER-BUDGET.md](GIT-RENDER-BUDGET.md) for measurements and native-check limits. The cross-tab repository inventory remains separate from this render
projection so membership, enrollment and invalidation do not lose filter-hidden
sections. Canonical disclosure, never a mounted header or selected-tab eligibility,
admits PR refresh. Independent Custom update attention uses the chrome relay and
its own subscription; Core CI/conflict/merge monitors use their own evidence.
Native/Crew badges, worker availability and rounds, setup/enrollment checks and
local identity/footer work remain live. GitHub-derived hidden stages/checklists/
checks and panel totals go quiet with the group; no outside-panel consumer of
those panel PR facts is paused or used to justify extra group reads.

Coordinator enrollment uses one non-shrinking footer after `task-pulls-scroll`.
`GitNotices.presentation` is a pure cached snapshot of confirmed unenrolled
canonical names, deduplicated in full repository inventory order, including sections
hidden in the selected tab; pending/unknown is quiet.
`EnrollmentPicker` uses the shared `ui/choice-menu.js` menu even for one choice,
with the panel kit's quiet `sidebarFooterRow` as its full-width trigger. Ordinary
Git and Usage consume that same 28px row, 6px radius, 6/7px inner padding and hover
token; the shared 8px outer inset compensates Git's panel border once. Git shows
the Spaces plus glyph and **Add this repo**, without a raised card or info icon.
Only coordinator Git adds the functional 12px chevron. Account pill geometry
stays unchanged. Native Popover has no style box and sizes its trigger intrinsically,
so one changed-only footer-size observer supplies its content width through the
shared inset calculation; no PR-row measurement or polling is added. The native
popup receives the opener press. Separate retained trigger/content handles provide
Tab/Enter/Space access. Each captured menu opening has a stable content ID and
requests focus once from its first native layout callback, not before Popover
content is mounted; repeated layout cannot create a focus loop.
The shared choice renderer accepts caller-declared native action/key context; Git
registers scoped Enter/Up/Down/Escape bindings during init because popup Enter can
be dispatched as an action instead of reaching raw `on_key_down`. It captures choices plus coordinator/home, selected location, view and
notice configuration/refresh generation. Opening starts no read. Revalidation
uses current cached facts before passing the captured repository to Settings;
configuration, membership or scope changes close an obsolete menu rather than
moving entries under the pointer. Coordinator render/event keys both omit the
irrelevant shell cwd, while retaining selected machine/space/tab/terminal, verified
home, view, provider generation and notice scope. Ordinary full-row navigation
keeps the exact live directory and confirmed unenrolled membership guard. Both
routes open expanded Git Repositories Settings with Add filtered to the captured
repository; they never bypass Settings' account/admin/relay checks or mutate webhooks.
Escape/backdrop dismiss; local hover and arrow navigation share menu-row highlighting.
Global missing setup takes precedence and retains its separate feedback card.
No picker action enrolls or changes account.

Coordinator task and All owners share `AggregatePulls.syncLoading`'s runtime-only
60-second no-progress deadline. An owned one-shot wake is also serviced by
lifecycle entry, independent of Task completion/finally. Accepted read stages
renew their current flight, so healthy retained-page and list/target/detail chains
may exceed one minute. Finished PR/page/absence facts advance the cold episode;
retry starts, renders and successful prefixes of a failed attempt do not renew it.
Progress observers follow surviving shared-read subscribers and never reach native
exec options. Expiry retires subscriber authority, never native exec reservations,
preserves known facts and keeps guarded retry demand. CI safety expiry retires its
scheduler lease and panel request together; old cleanup cannot touch replacement
jobs. Interrupted inventory remains unknown with applicable failure feedback,
including historical-only links in Open, until an authoritative read recovers it.
Pending verification receives the same bound without gaining read authority.
Known-total folded All headers remain valid quiet presentation, not blocked reads.
Both coordinator owners expose existing rate-limit wording on confirmed refusal,
including safety-read deferrals. Rate-wait retry demand stays dirty but no longer
blocks publication of successfully read siblings. Cooldown/reset deadlines, unknown
scoped totals and warm rows remain; ordinary quiet policy is unchanged. No deadline or failure record is persisted as inventory or preference.

Plain read-status/actionable feedback is projected into `git-read-footer` in both
Git views using `notice-footer.js`, the same content-sized raised info card and
footer shell as setup: a non-shrinking flex sibling after the
independently scrolling list and the setup card or quiet enrollment action, not an absolute overlay.
Native `overflow_y_scrollbar()` inserts a size-full wrapper that fills the cap even
for one line; this shell instead uses intrinsic `overflow_y_scroll()` and a paired
absolute scrollbar decoration, which contributes no layout height. With no applicable notice the element is absent. Long text uses native
wrapping. The footer scrolls independently within a 120-logical-pixel maximum and
one-third-panel-body cap. A changed-only native panel-size callback updates this
budget at resize/zoom, with no per-notice probes or timer. All scoped messages
remain reachable while healthy PRs keep their viewport. Repository/tab/history/fold applicability remains in the existing notice
projection; notice-only repositories create neither headers nor mounted reveal
items. Empty/non-repository body messages and cold Loading remain where they were.

The existing single authenticated WebSocket routes repository invalidations into
the aggregate index. Bursts coalesce behind each in-flight PR read; reconnect/show
catches up. Local status refreshes fetch newly linked PRs only, not unchanged
GitHub facts or CI. Repository failures retain same-binding rows with one applicable notice per
repository and selected tab. Known Closed failures never leak into Open; expired
historical rows and their errors cannot leave empty sections. Cold historical-only
failures are a Closed history-load notice, not invented PR state. Execution results
retain exit/signal/timeout facts. Shared Git classification quietly retries
server/HTTP 5xx and network/DNS/reset/EOF/timeout failures through the existing
quiet-read wake and unchanged exec admission. Last-good rows, counts, paging and
association remain; cold reads stay Loading. Local-only footer/root failures do
not claim a GitHub outage. Abnormal local process failures stay diagnostically
distinct rather than becoming invented network or absence evidence. Authoritative targeted task-PR absence (exact PR resource
resolution or HTTP 404) clears that PR's facts and leaves no row, count, notice,
hint, tooltip or empty repository header, for both live and historical sources.
A module-session canonical repository/number cache survives entry resets, context
changes and panel recreation. Historical-only misses remain suppressed for the
session; live misses can recheck after five minutes on the existing shown-panel
lifecycle, with unchanged concurrency/visibility guards and no new timer. A changed
recorded URL reads immediately; no separate head discovery is introduced. Successful
rechecks restore ordinary facts; real failures leave the absence cache and use the
normal notice path. A separate session set deduplicates one sanitized customization
console/log line per identity, even across successful or repeatedly missing rechecks.
Uncertain repository resolution and arbitrary local not-found text remain errors,
not cached PR absence. Explicit refusals and connectivity failures take precedence
over quoted missing-resource text. No missing-PR account probe or login claim is
introduced. Real permission/authentication refusals
identify the repository and effective GitHub account (or honest unknown identity),
with one identity read reused per repository/refresh and discarded afterward.
Ordinary failed responses revalidate captured request/repository identity before
starting that diagnosis. Only explicit DNS/connection failures mean GitHub is unreachable. Mixed
causes reduce to one truthful summary; partial recovery removes only recovered
failures. Setup is global and enrollment links capture each repository. Hidden/disabled or
superseded contexts cannot start follow-ups or publish stale results. Neither
presentation nor setup notices enroll repositories or grant auto-fix authority.
Ordinary folder Git retains its pin motion, pagination and existing agent matching.
Both Git lists compose `SidebarScrollState` from `ui/sidebar-scroll.js` with
`topFade` / `bottomFade` from `ui/scroll-fade.js`. These are the actual Spaces/Agents
metrics and passive 40px gradients, not copied approximations. Git retains its own
padding and background; paired native content/frame geometry and changed-only
size/input callbacks update edge hints without polling or render-time notifications.

Page/detail head, state or draft races throw a structured quiet obsolete-read
result before any new facts enter the cache. Retired requests and facts use the
same classification. Ordinary, targeted and aggregate consumers preserve their
last-good rows and use the existing 10-second bounded retry path, with no notice
or immediate retry loop. Invalid payloads and actionable transport/access failures
are not hidden by text matching. The audit found adjacent superseded-request and
facts-retirement paths already quiet; they now share the explicit constructor.

Git header Refresh uses the same keyed 140ms hover reveal as adjacent tools;
keyboard focus reveals its own target and hidden pointer activation is inert.
Revealed Refresh remains enabled at normal contrast during background work. Manual pointer/Enter/Space activation uses the same `refreshButton()` and
600 ms feedback timer as Usage, briefly rotating and disabling the icon. Git passes
background busy separately from manual feedback, so that timer independently
restores clickability even when a native read is abandoned; no second animator or
Git-specific timing implementation is introduced.
Ordinary manual generations retire old subscriber authority without clearing native
busy latches; one latest context-scoped replacement runs after settlement. Durable
per-tab actionable retries use the plugin generation rather than that manual
generation, so refreshing Closed cannot strand a failed cold Open read or vice
versa. Context and plugin-generation changes still invalidate old retry demand. Coordinator
manual revisions likewise retire old batches and refresh each eligible repository
without duplicate same-repository flights. Fresh replacements bypass equivalent
in-flight read coalescing, while retaining the same shared execution admission,
quiet capacity backoff, route and disclosure guards. Other Refresh consumers retain
their existing disabled treatment. Last-good content and the pulse stay mounted.
Aggregate abandoned-task retirement schedules the existing guarded ten-second
recheck and clears its obsolete transient deferral, rather than leaving warm rows
clean with neither a flight nor a retry. Shared native reservations are not released
early. Explicit manual recovery owns one runtime-only refresh scope for the
captured route/credential and current owner, bounded to two minutes. It snapshots
existing client transient cooldown identities and admits each distinct operation
once through that captured backoff, independent of which dependency originally
failed. List, target, checks, selected-footer association and count reads share the
same scope. Ordinary ownership lasts through root/page and pending association/
related work; coordinator ownership lasts through its bounded batches. Successful
completion retires only covered unchanged cooldowns. Failure, retirement, superseding,
context/plugin/visibility loss and expiry revoke recovery; a newer failure is never
in the snapshot and duplicate wakes get no repeated bypass. Explicit server deadlines
still gate every dependency. GitHub rate-refusal credit remains separately single-use,
and shared exec admission and per-repository serialization remain unchanged.
Invalid GraphQL envelopes grant no success evidence. Only an unaccepted GitHub
read failure poisons the scope's health flag: local root/branch/footer commands,
capacity refusals and obsolete/control outcomes are not GitHub failure evidence.
Operation contracts declare accepted outcomes, including branch exit 1 (detached
HEAD), verified non-repository exit 128, and validated scoped GraphQL exit 1.
The same predicate governs success evidence and failure classification; a target
metadata partial-result contract never leaks into strict checks-detail reads or
native exec options. Per-alias qualification and owners' incomplete/retired-work
guards remain independent. Automatic reads never inherit an expired or completed
manual scope; no new polling or persisted permission exists.

`src/ui/panel-kit.js` uses the Git empty row for both `Refreshing…` and settled
messages. The label keeps the same 8px inset, muted ink, line box and 28px row;
there is no dot or spinner. `src/ui/loading-line.js` drives the same header glow
for ordinary and coordinator Git, including pending association and verification,
and for Files while its sidebar shows that row. Headerless file viewers use only
the text. Settings uses its separate status component.

The shared line is a stationary full-width 1px accent glow with a native
0–0.65 opacity pulse over 2400ms ease-in-out. Two mirrored native two-stop horizontal
path gradients fade from transparent ends to the full accent at the centre; their
paint values follow the live accent and require no width measurement.
Reduced motion is static 0.35 without entrance/exit animation. A separate 140ms
native opacity envelope first hides without a transition, then arms at zero,
then reveals, following StatusReveal's native-default guard. The reveal callback
is queued only after constructing the armed opacity-zero tree, never just after
another elapsed interval; a deferred redraw cannot skip that tree. The pulse uses
`to: 0` because this host starts native loops at the `to` endpoint. Completion
fades the envelope before retirement; resumption reverses the same transition.
Only two one-shot arming callbacks and one guarded exit callback are used, never
a JS frame loop. Context/enable generation, hide and close retire old callbacks;
exiting presentation no longer asserts active-work accessibility. Existing read
admission is unchanged.
Because the SDK exposes no OS reduced-motion fact, the panel reads local OS
accessibility on show outside render (no timer), defaults static on refusal,
and rechecks after hide/show. Explicit host reduced_motion/reducedMotion booleans
win. No selected-machine request or JavaScript animation scheduler is used.

The PR row menu reaches the agents tied to a row: **Open related agent** focuses
the build owner (a live `crew.kind=ship`/`fix` terminal linked by `crew.pr` or the
verified branch, else the footer/tab/branch link, never a reviewer) and **Open
reviewer** a live `crew.kind=review` terminal with the row's exact `crew.pr`.
Coordinator rows add verified same-home task membership. Both live in
`related-agent.js` and re-resolve the target when chosen; ended, unavailable or
disconnected agents are not focused.

### Linked pull request and agent hover

`src/shared/link-hover.js`, packaged into both `custom-changes` and
`custom-agents`, owns one shared value, `custom.link.hover`
(`{version:1, source:'git'|'agents', token, at, addresses|address}`). It is written
only on pointer enter/leave and only when it changes, so each mod re-renders once
per enter or leave. Git's `linked-hover.js` publishes `AgentLinks.linkedAgents`
for the hovered row (best related agent plus live build and review role links;
coordinator rows admit current task members and their live task terminal) and
tints rows, the pinned row and folded repository headers tied to the agent the
Agents panel publishes. The Agents panel tints listed live agents in the Git
record, using `itemHover(t, focused)`, plus the rail item and collapsed group
headers. Writers clear on leave, list exit, close, disable and mod start; readers
ignore their own source, a hidden or disabled writer panel and records older than
two minutes. Hover starts no reads and never scrolls, expands or selects.

## Git repository entry presentation

### Controller-split entry adapter contract

The delivered two-owner boundary permits two effect categories at ordinary
repository entry: unchanged frame-recovery instrumentation and one native entry wake.
It does not claim whole-panel effect freedom; coordinator, row and geometry
preparation retain their existing active paths. Instrumentation writes
and clears attempted-frame/component/retry markers and registers one deferred
incomplete-frame check arming the existing single 64ms retry; it is not controller
work. The entry wake compares live folder/agent/machine/tab identity with the
published context and records one coalesced controller-turn request on mismatch. `entry-adapter.js` implements this
wake primitive. The ordinary panel now integrates it with an immutable
`entry-projection.js` display: compatible canonical repository snapshots or admitted
task subsets are selected from a frame-local copy of the bounded memory, without
restoring the controller or changing the real cache.
The requested turn yields before any controller access, read admission, IO,
notice/retiming/provider demand or notification. Matching frames request nothing.
A mismatched frame projects Refresh busy/disabled and withholds incompatible rows.
Cached destination facts require the existing canonical name and provider scope,
machine and generation; they are not permission to read. Unresolved same-folder
association instead retains the actually painted list and exact pin/no-pin.
Existing verified click-motion handoff is separate, not general cross-worktree
retention. The projection is pure; complete builder purity is explicitly deferred
outside this change (see [the follow-up handoff](GIT-CONTROLLER-FOLLOWUP.md)). The controller must finish reads/publication after a single mismatch
render, without relying on a second render to advance demand. Neither a new poller
nor changes to `sidebar-refresh` orchestration are permitted. `git-entry-adapter`
covers the isolated wake/projection contract. `git-entry-turn` also exercises the
actual ordinary panel: duplicate frames coalesce, queued work follows current
native identity, repository owners cannot mutate in render, and completion hooks
finish root/branch/canonical/page publication without a second render. Native
completed-Task status also versions entry input when a busy lease survived its
JavaScript finally; only the post-yield turn performs bounded abandoned-read
recovery. Coordinator
lifecycle preparation and complete ordinary/coordinator builder purity are
outside the owner's approved repository/selection delivery.

`plugins/git/mod/repository-controller.js` now owns ordinary repository state,
root/branch IO, fact ordering and qualified reset/restore. `repository-pages.js`
executes page/canonical/count reads under that owner's existing single-flight
lease. The always-present `published` state includes cold/root/work/error facts; the
coherent-list publication is absent until inventory is known. Both share the same
owned value when loaded. `snapshot-values.js` copies/freezes newly owned records
outside rendering; pure selectors only recognize those records for structural
sharing. Controller-owned retiming adopts immutable rows too, so retained
references cannot change after page, time/error or busy updates. Restore consumes facts but never restores another
request's busy/error state as authority. Main retains used forwarding APIs for
its active action/read/render integration; they own no duplicate state. Unused
aliases and the superseded prototype catch-up helper have been removed. Existing
coordinator/render-geometry preparation is deliberately retained, not an optional
half-migrated implementation.
Ordinary root/page/association/notice/check reconciliation now runs in lifecycle
turns. Its narrow native-context capability adapter queues a successor after real
async completions, without another transport queue or a new poller. This completes
the approved two-owner scope, not the broader renderer/lifecycle separation.

`selection-controller.js` independently owns selected/held association identity,
label/cache/footer resolution, selected-PR intent and immutable publications. Its
only repository input is scoped root/branch/verification facts: it owns no pages,
cursors, counts or native geometry. Cached branch association stays a selection
hint and never overwrites the repository owner's branch fact. A pure selector
preserves label/footer, explicit-tab and shown-tab-first branch precedence. Once
the qualified selection owner accepts a footer (including null and its branch
decision), projection consumes that publication before any discovery/history hint.
A retained pin is not unresolved targeted-read permission. Footer deadlines,
queued forced demand, quiet retry and the existing 256-entry session history
remain bounded. Native runtime/session, Crew PR and liveness hints invalidate
same-address replacement without treating heartbeat timestamps as navigation.
Every deferred guard resolves live selection, canonical repository and enable
revision; no ambient render snapshot is used. Targeted read leases also capture
selection identity and reject replacement before the next render.

Ordinary entry and matching frames now compose repository and selection values
through the pure projection. Repository publications also own related-PR facts,
scoped absence/failure and defer state. `painted-layout.js` separately owns one
immutable native post-layout receipt, sharing publisher-owned facts. Builders
cannot commit it. The existing content observer's activation ID includes logical
layout (existing measurement scope, tab, generation, pin and row order) and
publisher-owned row/pin fact revisions. Same-height reorder and same-size title,
check or task replacements therefore receive native acknowledgement before they
can become retained facts. Revisions are assigned during value ownership, not
while drawing. Parent scroll/measurement owners remain stable; no extra warm
row/probe or measurement subtree is added. Cold association uses its existing wrapper's post-layout callback to
retire the warm receipt. Discarded or interrupted trees deliver no receipt and
cannot replace the actual source pin/no-pin. Receipt values are display-only,
qualified by repository/context/tab/generation, and close rejects late callbacks.
Domain reset does not pretend a different layout was painted. A verified motion
handoff can rebase the identical visible receipt with its existing native content
identity and scroll measurements intact; it does not remount the content. Complete geometry
and coordinator preparation extraction are deferred to a fresh planned task.

Provider identity input remains provider-owned. The registry's passive
`pluginPullPresentations` batch reuses captured native collections and returns
explicitly display-only contexts; it cannot record a verification witness, start
work or publish state. Crew's passive path does not mutate pending/verified-token
registries. Missing/ambiguous input refuses a task seed rather than inferring
provider policy in Git. Live `pluginPullContext` rejects display-only contributions
and the public Crew live API accepts no prepared-native override. Coordinator
identity capture skips its irrelevant selected directory and filters exact task
membership before resolving candidate directories; the existing one-capture
native collection budget is unchanged. Deferred reads
and actions continue to resolve live authority, independently of these values.

`plugins/git/mod/presentations.js` owns the shared bounded entry memory and the
coordinator's existing publication adapter. The existing
coordinator warm-entry policy is shared with worker entry: restore a compatible
section before IO, keep the native header activity while refreshing, publish
coherent replacement in place, and reserve body Loading for cold data/identity.
The memory holds at most four retained contexts and 4096 admitted rows, plus 256
folder mappings; eviction/generation clearing retires mappings. No callbacks,
native handles, credentials or restart/portable PR inventory are stored.

Agent association is admitted before restored target rows paint. Live terminal
PR labels resolve synchronously even while the destination root is pending.
Fresh identity-qualified AgentLinks facts or a bounded 256-entry/10-second footer
cache can restore pin/no-pin plus branch knowledge. Otherwise the body holds calm
Loading until footer/branch resolution (or an older targeted PR lookup) settles.
Same-folder agent navigation is the exception: when this folder's list is committed
and was already painted, `retainsAssociation()` keeps that list and the exact pin last
painted (from a footer, tab, branch or none) while the destination association is
unresolved: its footer read and then any targeted read of an older destination PR.
`pullSelection()` holds that painted pin, so a destination tab number cannot repin
early. The destination layout publishes once; a failure keeps the list with the
existing error; authoritative absence releases to the final unpinned list. This is
independent of click motion. A new folder, cold or uncommitted rows still hold Loading.
The kept layout is presentation only; reads and actions re-resolve the live selection.
Raw targeted alias failures are normalized before exact-PR absence detection;
authoritative absence releases the hold to the final list. Transient targeted/root/
footer failures retain last-good layout and retry quietly rather than publishing
null association or raw errors. Actionable auth/access/CLI failures remain plain. No-folder contexts keep their ordinary explanation;
unavailable remote machines retain compatible content with reconnect/retry feedback.
Footer requests have a 15-second deadline and
share the jittered 2-second-to-60-second transient retry policy. Abandoned targeted Tasks release their admission latch.
Forced footer demand runs after root loading clears (or after an older pending
footer), including same-terminal replacement/removal. Obsolete replies cannot
resolve another selection. No click-motion controller is
introduced, and known direct-entry content has one final layout from first paint.

Identity is exact machine plus canonical repository and the existing inherited
read route; folder/agent mappings require canonical lookup, not a task label or
branch guess. Task-derived seeds retain owner/home/provider provenance and
history eligibility. They show known values with incomplete repository-total
metadata, never claim task totals are repository totals, and demand real pages
for each tab independently. Git enable-generation changes clear cached inventory;
source replacement/disablement invalidates dependent seeds. Confirmed absence
retires folder identity; late replies are rejected by request/context/enable epoch.
Ordinary reads and captured actions keep their own current authority. Hidden
snapshots perform no IO.

The resolved selected-agent PR, including Draft, pins above the repository header
for tab/sidebar/keyboard selection without entry motion. No clickPin state grants
pin ownership. Section collapse never hides the pin; the header counts only other
rows and disappears if none remain. Panel-origin stage/robot clicks alone retain
the existing animation and selection acknowledgement, settling at the top inset. Empty/unverified seeds never count as
loaded pages: worker canonical/page reads remain independently due.

Native done Tasks can release an abandoned root/page busy latch once under existing
request/epoch guards; repeated interruption needs a separate one-shot manual root
authorization, never a retained rate-bypass credit. Root budget survives rev-parse
and resets only after complete branch-resolution success; page errors are per tab. Caught row failures
keep actual diagnostics and a safe fixed-height fallback. Native aborts bypass catch:
a surviving render marker gets one deferred 64ms retry, not a frame loop. Successful
frames allocate no retry timer. Presentation collections/provider context may be
shared within one frame only; every focus action resolves live identity again.
A strict frame context also supplies its presentation, safety-job scheduling and
repository-order projection. Provider refresh hints yield before their separate
witness/proof work. Enumeration filters membership before directory resolution,
role candidates are indexed per frame, and frame settings/zoom are read once.
`location(snapshot)` reuses those collections and memoizes pure selection/cwd
facts within the frame, avoiding a native collection walk for every stage/robot
control. Unframed location calls for reads and actions always resolve live state.
Post-yield reads never borrow these objects: one fresh membership check admits a
synchronous alias commit, and any awaited error path renews that check before the
next alias. Pending token, entry, scope and generation guards remain per entry.
A freshly bound Crew child needs no additional remembered-display lookup; only
childless history follows that existing fallback. No native callback tree is
cached, and no additional healthy polling or animation scheduler is introduced. Repository name/count/folding live in the shared
section header. The main header's repository label and repository-page popup
(including keyboard actions) are removed; diagnostics remain on existing native
activity/count feedback and PR row menus are unchanged.

## Contextual sidebar contributions

`sidebarPanels({enabled:true,scope:'default'})` retains ordinary Files/Git lists;
`scope:'contextual'` selects contextual descriptors and `scope:'all'` inventories
all registered stack children. A plugin may declare
`sidebar.context: {priority, matches({space,tab,pane})}`. The synchronous predicate
uses only captured native identity and already-verified cached facts, never IO.
`contextualSidebarPanel(context)` selects the unique highest-priority enabled
match; exceptions/ties refuse contextual selection. No current plugin declares a
contextual panel. Presentation grants no data-read authority and unknown
ownership must not match.

`shared/panel-state.js` remains the only layout projection owner, called by
mounted Tabs. It resolves the exact focused native pane, or a remembered exact
pane in that active tab when sidebar chrome has focus (sole panes are unambiguous).
App 0.1.18 isolates sessionStorage between mod contexts. The new focus and
contextual-visibility caches therefore share only bounded passive native metadata,
qualified by the provider's optional `context.session(context)` discriminator.
A provider supplies its current live view instance; old instance records cannot
restore visibility or focus for a replacement. No URL, capability or captured
source is stored in these new caches. Writes occur in the existing yielded
reconciliation turn or explicit control handlers, never render. A contextual panel starts open and can close independently. Projection preserves
the durable ordinary choice and session source hold, restoring both on terminal
entry. Contextual panels never enter ordinary default/pin records or the Files/Git
switcher. Contextual-only availability, mixed panes and no-space suspension use the
same guarded native acknowledgement path, not a second feature layout writer.

## Right-sidebar context pin

`shared/panel-state.js` owns one sidebar hold for the running app session.
Durable `custom.panel.tabs` version 2 contains only `{default:{open,view}}`;
legacy version-1 per-tab pins migrate to unpinned, preserving their shared default.
The held `{open,view,source}` record lives only in cross-mod `sessionStorage`
(`custom.panel.session`), like the file-header/reload bridge. Restart always starts
unpinned and follows the current agent. Neither durable shared values nor portable
preferences receive the held machine, folder or agent context. This header hold is
separate from Git's selected PR-row pin.

The pure `shared/panel-context.js` registration boundary captures a bounded source
from the displayed panel's resolver at the pin event. Native navigation does not
change that source. View and visibility edits update only the hold; Unpin returns
to the shared default and current selection. Availability remains a projection:
disabled held views fall back to an enabled panel, both disabled hides it, and
re-enabling restores the remembered choice unless deliberately changed. Width is
native/global. No shown space is another temporary availability constraint: hide
without saving that forced state, disable the visible toggle and shortcut, then
restore intent on entry. `workspace-keys.js` inherits only native panel-toggle
bindings into Custom scope using expected-value file writes after init/checking;
personal scoped bindings win, and other layouts/global keys are untouched.
No Core or layout-document writes or new polling are involved.

Files/Git `location.js` adapters expose that held source without changing Git's
render or animation path. Files retains an explorer behind its file-viewer tab;
file opens still target the current native space with the held machine in viewer
props. Reuse requires an exact pane's proven path and read-machine record in the
session-only file-header bridge. Before queuing a new tab, a bounded open receipt
captures its route, destination and pre-command tab IDs. Later file-open events
acknowledge a unique new pane before reuse; receipt lifetime is independent of the
three-second duplicate-click lease and survives browser recreation. Conflicting
routes or ambiguous native arrivals never qualify, and no poller or IO is added.
Space machine and filename alone never prove a viewer route.
Git's ordinary PR association uses the held terminal. Capture also fixes folder
versus coordinator mode and the registry's provider ID plus exact scope, owner,
home, parent, machine and owner tab/pane scalars. A stale/provisional provider
cannot install a new hold: Pin stays unpressed until a fresh coordinator identity
is established, then a new explicit press captures it. Already-held identities
still retain stale last-good presentation during outages. `AggregatePulls.currentContext`
rejects replacement identities even at the same parent. Unavailable held scope
retains only existing stale/last-good presentation, never new inventory or action
authority. Live facts and independent fresh provider/action checks remain.
Native stage/robot navigation cannot settle the hold into its destination.

Files/Git headers share `ui/panel-pin.js`. Their Close actions, the tab-bar toggle
and the panel switcher all use `changePanel`, recording the source tab before
commands queue. The switcher captures its target when opened; stale popups cannot
retarget another tab. Mounted Tabs calls `syncPanelState` for every navigation
path, yielding before state/command work. One in-flight projection, a captured
store/binding check and acknowledgement grace prevent intermediate native layout
frames or a superseded task from corrupting a pin/default or creating a command
loop. No new polling, terminal interaction, focus command or window restart.
Unknown state versions are preserved and disable pin changes.

## Shared empty-state component

`ui/ui.js` exports `emptyState(t,{id,title,icon,hint,size,loading})` and
`EMPTY_STATE` for lists, panels, pickers, sidebar sections and the main content. It
owns centering, clipping, wrapping, icon/title/hint sizes and gaps, colours and
weights (`t.dim` icon, `t.muted` medium title, `t.dim` hint) and removal of trailing
periods. `compact` (default, 24px icon) and `roomy` (32px icon) differ only in sizes
and spacing. `shortcutHint(keys, action)` writes a binding in the status bar's
`hotkey()` format, or returns null when unbound. Contexts may supply an existing
icon, concise title and hint, not duplicate the markup/style. Search/palette/Jump,
repositories, worktrees, folders, Spaces, Agents, terminals, machine lists, Usage
and the main content share this contract. Sidebar sections pass no hint.

Custom's **No space open** lives in the layout: `main-stack` holds the tab block
`main` and `main-empty`, a `custom-workspace-chrome` block (`props.empty`).
`shared/content-empty.js` projects the wanted child — `main` whenever a space is
shown, `main-empty` only once this computer's layout is read — and Tabs and the
empty block both run it. The `layout.select` runs after a yield, never inside
render, once per change with a 1.5s retry; a host that cannot answer leaves the
stack alone. Personal layouts without the stack are never driven, and
`tools/layout-preferences.mjs` continues overrides recorded on the tab block's
former place into `main`. Spaces shows its single **No spaces yet** only when every
listed machine is connected and read with no spaces. The right
sidebar's Files/Git empty messages deliberately retain their original compact,
top-aligned text-only presentation, without a centered icon.
Loading/error diagnostics and disabled-feature explanations remain separate states.
Shared UI updates retain the public `rolePill`/`ROLE_LABELS` helpers used by the
independently installed Firstmate views; no Firstmate behavior or preferences change.

## Reorderable UI components

`ui/reorder.js` is the shared drag interaction for Tabs, Spaces and sidebar footer
icons. The `strip`, `list` and `icons` variants expose their geometry/presentation
through one API: threshold, guarded controls, suppressed hover/tooltips, source
dimming, insertion markers, zoom/scroll-aware previews and return/fade cancellation
are not implemented in individual features. Features supply icons/labels and domain
constraints/commit callbacks only. New reorderable surfaces should use the
[component API](REORDER.md), not copy another feature's mouse handlers/timers.

## Settings sections and sidebar shortcuts

`src/ui/settings-sections.js` is the canonical section catalog. Register a page there
with `{ id, title, icon }` (and `platform` if needed). Settings navigation, Look's
Left sidebar configuration and both expanded/compact sidebar shortcuts derive from
that catalog. A new section gets an off-by-default shortcut targeting its Settings
page automatically; implement its page normally and package its icon as usual.
Look's **Left sidebar ›** navigation uses the same 32px height, 8px horizontal
padding/gap and rounded hover as Settings' left navigation, with its chevron on the right.
Its 8px left hover padding sits outside the text anchor, keeping the label aligned
with other Look rows. The chevron compensates its SVG's blank right third; the hover's
right extension is reduced by the same amount to retain the chevron's original
position. Auto/stretch width absorbs these margins. The visible glyph's right gap
equals the label's left gap (not merely the invisible icon box's padding).

Optional `plugin` metadata gates runtime navigation/configuration/shortcuts through
the plugin registry, while the pure catalog retains the ID for portable preference
validation. Disabling never deletes that section's saved shortcut order/visibility.
`machineScoped` lets plugin pages reuse the common Settings machine picker.

Optional `shortcut` metadata on the section customizes initial visibility, side,
initial order, icon or action. Existing Usage keeps its quota dialog through that
metadata. Do not add ID switches or parallel section lists to footer/menu code.
The global Settings shortcut is a separate required escape hatch, not a toggle.
Existing saved visibility/order/placement values still win over initial defaults.

The snapshot validator derives its allowed IDs from `settingsShortcuts()` too.
`tools/runtime/settings-sections.js` is a development-only re-export; the build maps
the canonical catalog directly to `scripts/settings-sections.js`, so the packaged
snapshot tool is self-contained. The regression fixture adds one synthetic catalog
entry and checks automatic configuration, expanded/compact navigation, icons and
safe preference export/import, including rejection of invalid values and unknown IDs.

## Plugins

Optional integrations people switch on in Settings > Plugins. Each plugin is
self-contained in its own folder and talks to the app only through the plugin API:

```
src/plugins/
  api.js            GPUI plugin API: host facade, spaceColor(id), pluginFile(id, name)
  api.cjs           Node plugin API: shared A1 command transport and protocol validation
  registry.js       on/off state, settings, hooks/events/transforms, checks (features import this)
  <id>/plugin.js    the plugin's declaration (entry point)
  <id>/*            its own helpers, workers, assets and *.test.mjs tests
```

- **Adding a plugin is adding a folder.** `tools/plugins.mjs` finds every folder with a
  `plugin.js`; the build packages the registry, the API and every plugin folder into
  each mod listed in `customization.json` `plugins.mods` (as `plugins.js` and
  `plugins/<id>/…`, which Herdr resolves like any relative import) and generates
  `plugins/index.js` (the list) and `plugins/where.js` (which mod this copy is in).
  `plugins.order` sets hook priority and the order on the Plugins page; unlisted
  plugins follow alphabetically. No per-file manifest lines.
- **Boundaries are tested** (`tests/architecture.test.mjs`): a plugin file imports only
  `../api.js`, or `../api.cjs` for Node workers, its own folder and packages (`gpui-kit`, `node:`).
  `api.cjs` owns the single shared A1 client, never color/membership policy. Explicit
  `plugins.nodeWorkers` entries embed that canonical adapter and the worker verbatim
  into deterministic compressed self-contained transport; remote hosts need no companion.
  `api.js`
  reaches only the host facade, Spaces' color state and `where.js`; features use plugins
  only through the registry (`./plugins.js`), never a plugin's files. Plugin tests run
  with `npm test` and load code as packaged through `tools/plugin-harness.mjs`.
- Mods cannot load each other's code and mod commands reach only shown copies, so every
  plugin mod carries its own copy; only state is shared at run time.

- A plugin declares `id`, `name`, `category`, `version`, `icon`, `description`,
  `settings` (typed `toggle`/`choice`/`multiselect`/`machine`/`text` fields with defaults), `prerequisites`
  (`check()` returning `ready`/`missing`/`recommended`/`error`, optional `fix`), and how it
  joins features: `hooks`, `events` and `transforms` (below).
- A `multiselect` setting holds a unique array of declared option values, including
  an empty selection. Settings renders a native dropdown with controlled checkboxes
  that stays open between selections. Changes save immediately through the registry;
  disabled/closed/dismissed callbacks cannot save. Portable snapshots retain bounded
  unique plain-string option arrays, never nested objects or runtime request data.
- A `machine` setting holds a Herdr machine name, or `null` for this computer. Settings
  draws it with the shared machine picker. The registry only checks the type, so a
  machine that has been removed shows up as a failing check. Changing it re-checks the plugin.
- A `text` setting is one line of text (up to 1024 characters, no control characters;
  empty means not set), drawn full width with an optional `placeholder`. It is saved
  on Enter or when the field loses focus, and the plugin is re-checked only if the value
  changed. Plugins must quote it themselves before it goes into a command (Firstmate
  passes its folder to git as a separate argument and single-quotes it for PowerShell).
- A setting marked `hidden: true` is stored and validated like any other but not drawn
  in the Settings block. A prerequisite may declare
  `pick: { machine, folder, label, changeLabel }`. Its row then gets an Add/Change
  button that opens a folder browser (`features/settings/folder-browser.js`) with a
  machine switch. It lists folders over `exec({ on })` with PowerShell, so it works for
  remote machines, which the system folder dialog cannot browse. Choosing a folder saves
  both settings and re-checks the plugin. Firstmate uses this so the clone's machine
  decides where every other requirement is checked and installed.
- `check(context)` and `fix.run(context)` receive `{ setting(key) }`, the same accessor
  hooks get. `checkPlugin` passes one context object to every check in a round, so a
  plugin can share work between its checks (Firstmate does this, using a WeakMap keyed
  by the context). A check may return `fix: null` to hide a fix that cannot help right
  now. A fix with `manual: true` only helps a person do the step (Firstmate's Open shows
  Windows Settings > For developers on the folder's machine); it is drawn as a plain
  button and "Install all" skips it. Fixes run one at a time. "Install all" runs every offered fix in order and stops
  at the first failure, then the plugin is re-checked.
- Plugins today: VS Code Remote, A1 session colors, and Firstmate (a setup checklist
  for the machine that runs Firstmate, run through `hc exec --on <machine> --json`;
  pinned, SHA-256-verified exe installs into `%USERPROFILE%\.local\bin`, global npm
  installs through PowerShell. Its Agent hooks row reads `~/.claude/settings.json` there
  for each installed axi tool's SessionStart hook (matched like the installer does: the
  hook command contains the tool name) and runs `<tool> setup hooks` only when the person
  presses Set up. Developer Mode's Set up (another machine only, manual) runs one fixed
  `reg add` over `ssh <machine's target>` from this computer: an administrator's Windows
  OpenSSH login is elevated, herdr-core is not. On this computer the button opens
  Settings instead. It never edits PATH or restarts a core).
- State is `shared('custom.plugins')`: `{ [id]: { enabled, settings } }`, allowlisted
  and validated for preference sync. A plugin that took over an older preference
  supplies `state: {get, set}` instead (A1 session colors keeps
  `custom.match-agent-session-color`).
- Features name moments; plugins join them three ways, all only while enabled, each
  given `setting(key)`:
  - `runPluginHook(name, context)`: the first plugin returning `true` handles it alone;
    otherwise the feature does its own thing. Hooks: `files.open` (Files' Open…).
  - `pluginEvent(name, context)`: every plugin hears it; nobody handles it. Synchronous,
    plugins start their own work with `context.cx`. Events: `spaces.refresh`
    (`{ owner, cx }`, whenever Spaces looks at its spaces).
  - `pluginTransform(name, value, context)`: the value passes through each plugin, which
    returns a new one or `undefined`. Transforms: `profile.launch` (the argv a profile
    starts with; `{ space, machine, profile }`).
  A throwing plugin is reported once per moment and skipped; the feature carries on.
  Moment names avoid Herdr's command namespaces (`agent.`, `tab.` …), which the
  host-API audit treats as native commands.
  - `pluginGate(name, context)` is the one **required** moment: exactly one enabled plugin
    must claim it and return a prepared object, otherwise the result is a refusal with a
    reason and the feature must stop. Nothing is swallowed and there is no "carry on
    without it". Gates: `profile.role.firstmate` (`{ machine, space, profile, argv, cwd,
    token }` captured at the click plus lifetime and choice-presentation callbacks;
    returns `{ cwd, labels, env }` and, for managed Crew, a bound plan). Use a gate only where a
    silent fallback would be wrong; everything else stays a hook/event/transform.
- Add a hook only where a feature can fall back cleanly. Integration plugins keep
  their hooks free of UI; Settings draws their controls from their declaration
  (`features/settings/plugins-ui.js`).

### Plugin-owned Spaces label visibility

Spaces composes `pluginMenuItems('spaces.icons')` after its two built-in Show icons
entries using the same checked menu row and contribution-aware popup height.
A menu contribution can name one declared toggle with `setting`; the registry
derives `checked` and rechecks plugin enablement before flipping the current typed
value. Ordinary `run` menu contributions keep their existing behavior. Crew owns
one hidden, default-true `showSpaceLabel` setting and the Crew label entry; no second
Settings switch or feature-to-Crew import is needed. Spaces supplies
`{surface:'spaces'}` to the existing tag query, so Crew can suppress only that
surface's tag. Default/unscoped queries keep terminal-pane Crew badges unchanged.
The choice never invalidates fleet identity, counts or disclosure and starts no IO.

### Plugin-owned agent context actions

`pluginMenuItems('agents.context',{terminal})` freezes enabled plugin contributions
when the context menu opens. Core Menu invokes ordinary actions without knowing
plugin-specific policy. This reusable registry infrastructure remains available,
but A1 contributes no Rename action, eligibility guard or naming gate. Agents has
no inline name editor, expiring rename request or double-click rename path; clicks
retain normal pane selection/sub-agent peek behavior in every presentation.

The retired `renameSession` preference is ignored by declarations and remains
readable in old portable snapshots without destructive migration. Tab and space
inline rename remain independent. The shared Node client still validates external
`session.get` / `session.rename` calls; A1 owns external automatic-name control through
its exact-session boolean `sessionAutoName` settings API. No sidebar control calls it.
Nothing writes native title/reporting state, creates an alias, polls names or echoes
A1 name changes. Vanilla A1 → Herdr updates remain independent of plugin switches.

### Direct plugin configuration links

Settings accepts ephemeral `{section:'plugins',plugin:<known-id>}` overlay props.
`initPlugins` validates the ID, expands its Requirements/Settings disclosures and
scopes the initial checks to that plugin. Plugins marked `advancedSettings` keep
manual fields collapsed under Settings instead of opening them with prerequisites. `pluginsPage` shows only the target card;
the fixed dialog header uses `ui/settings-back.js`, shared with Sidebar settings.
Its `{id,parent,onBack}` contract derives visible text from `parent` and the
accessibility label as `Back to <parent>`; missing parent names fail explicitly.
Plugin pages show ‹ Plugins and Sidebar settings show ‹ Look. Clicking the parent
or pressing Escape returns to the parent section. Ordinary navigation clears the target. Unknown IDs fall
back to the full catalog. No plugin preference, selection or credential is changed
by opening a link. Prerequisite fixes may opt into primary styling with
`fix.primary`; this is presentation only. `fix.manual` continues to exclude manual
actions from Install all regardless of their color. Install all itself uses the
same primary control style. Git's bottom info notice uses this route through the standard
Settings overlay and says Set up Git in Settings for missing setup, or
Add this repo in Settings for an unenrolled repository. The enrollment link also
passes ephemeral `pluginSection:'repository'` and `pluginSearch:<owner/repo>` props,
captured from the rendered repository. Settings validates the target section against
that plugin's declarations, collapses Requirements, expands the section and seeds
only its searchable input once. Invalid targets/queries are ignored; ordinary setup
links retain their defaults. Git's Repositories disclosure starts collapsed on ordinary
Plugins/setup entry; the explicit enrollment link still expands it. No account,
repository checkbox or preference is changed.

`plugins-ui.js` supplies prerequisite action context with a canonical live-directory
reader and validated compare-before-write setting updates. Checks still pass through
the registry's one check/error boundary. This preserves a separately installed
registry extension rather than overwriting its branch's code. Results synchronize
unfocused public inputs; closed views and disabled plugins cannot save stale results.
Confirmation-required actions show a fixed footer outside scrolling content, bind
the approved action/account/repository snapshot, and are excluded from Install all.
Account choices are public setting selections, not secret input fields. A
`section` prerequisite uses the same disclosure as Requirements. All plugin headers
and rows reuse `statusRail`: 80px action column, 10px gap, 72px right-hand status
column. Disclosures are ui.js `collapsible` (chevron first): open, header and body share one panel, and the header's 8px inset matches the body's. **Check** stays left of the status with fixed 80×24 dimensions (including min/max
constraints) and keeps its label while disabled. Checking headers show a leading
blue bulb followed by blue **Checking** text in the right-hand status column.
Requirements and each section have independent jobs, result merging and per-group
completion tokens. A Requirements Check never runs section checks, and a section
Check never reruns Requirements. Initial checks and setup-setting changes schedule
both groups independently, so either can finish, show errors or refresh again without
waiting on the other. A group's reply merges only its own IDs and rejects superseded
or closed-view completions. Context memoization stays within a group, not between
groups. Ordinary rows retain prior results or remain quiet; only an individually
running action gets its own bulb. Buttons reject duplicate pre-paint clicks. Ready
and All ready badges both occupy the full 72px status width.
Plugin captions show only the version; category metadata remains available to the
registry but is not rendered. Collapsed state keeps header controls and search state. `searchable` adds a
local InputState filter. Optional `checklist` data renders controlled native
individual checkboxes without a bulk All option, with a fixed 240px viewport,
non-shrinking content and an explicit always-visible scrollbar. `configuredValue`
renders a read-only value instead of an editable preference field. Native Checkbox
uses `checked` + `on_change` (not `on_click`). Changes edit a per-view draft; only
Apply snapshots values and calls enabled-only actions. Plugins uses the same fixed
`modalFooter` editor row as Core, with Unapplied changes, Discard and Apply. Discard
has no remote effects. Partial success clears only acknowledged edits; failures stay
pending. Rechecks retain drafts and reject changed relay/account/repository identity.
Search, collapse, stale nodes, close and Install all cannot apply drafts. Plain
`overflow_y_scroll` pairs with the explicit Scrollbar; the viewport stops wheel
bubbling after native scrolling so the outer page does not also move. Empty search
results reuse `emptyState` within the same viewport and do not show an empty scrollbar.
A checklist can provide its shared `emptyState` title/icon for filtered results.
Section loading and zero-inventory states omit the list viewport entirely: loading
shows only **Repositories will appear here.**, while an empty account retains its
account-switch guidance. Neither has a large icon or duplicate empty-state label.
A populated inventory with zero filter matches retains search and the shared No results
state inside the normal viewport. `statusLabel: null` hides a section's redundant
status badge without suppressing checks or errors.
Section prerequisites may return public `selection` options, rendered as reusable
choice tabs (with `hideLabel` for a redundant visible title). Switching is blocked
during that section's check, mutations, drafts or stale callbacks; a valid choice
saves only its declared setting and reloads that section. Repository lists, search,
checkboxes and Apply depend on their own check state, not unrelated Requirements.

### Plugin-owned sidebar mods

Files and Git are independent, enabled-by-default plugins. Each contributes
`sidebar: {id,name,mod,icon}` in `plugin.js`; the registry's `sidebarPanels()` is the
single availability catalog. UI consumers do not switch on plugin IDs. The generic
`ui/sidebar-title.js` provides a dropdown only when several panels are enabled;
Tabs renders no toggle when none are enabled. `workspace.panels` stays native and
is not used as plugin enable state.

`src/plugins/<id>/mod/` owns that plugin's separately packaged native mod, including
its assets and service code; `panel.json` declares the stable mod name and explicit
shared-source dependencies. `tools/plugins.mjs` copies those files only into their
own mod sandbox. Peer mods receive only `plugin.js` and integration helpers, never
the panel implementation. This is an intentional plugin-boundary extension: mod
code imports its local injected `host.js`, `ui.js`, registry and declared shared
helpers, while ordinary plugin hooks still import only `../api.js`/`api.cjs`.
Panel manifests cannot import another plugin's sources; architecture tests verify
local dependency closure. The stable feature/mod registrations in
`customization.json` and layout stack children remain compatibility anchors.

Plugin manifests can also declare sandbox-local `extensions` and a `settingsPage`.
The build validates their relative paths/feature targets, copies only that plugin's
sources, and generates the Settings `plugin-pages.js` dispatcher. Core Settings
imports that generic dispatcher, never a particular plugin page. Shared dependencies
may reference the owning plugin, but never a peer plugin. Plugin-owned Node workers
use the same validated, byte-preserving compression as central workers.

No native rebuild, document writer, new watcher or background timer is introduced.
Disabled panels gate request starts, async follow-ups and stale results; Git's
agent-link controller uses the same enable guard. Existing file viewers remain
usable independently of the browser sidebar, and explicitly confirmed in-flight
recycle operations may finish. Disabled/re-enabled panels reuse their normal
refresh lifecycle. Panel switching and stale popups recheck current availability.

## Git webhook updates

`src/plugins/git/` owns public relay/repository settings, setup prerequisites and
explicit credential/webhook actions. Local keys live only in
`.customizations/git-webhook.json`, never shared state or preference snapshots.
`setup.cjs` runs only for Settings checks/actions; it verifies relay authentication
and secret fingerprint, and changes only the approved repositories' exact relay URL.
GitHub webhook secrets go over `gh api --input -`, not command-line arguments.

`actions.js` owns Install/Login/Configure and repository-checkbox prerequisites, sharing readonly
facts per check round. `cloudflare.cjs` installs Wrangler 4.162.0 privately on explicit
Install, delegates browser authorization to Wrangler, validates the chosen account,
and configures only its dedicated fingerprint-owned Worker. It uploads keys over
stdin and returns only a verified public relay URL. Wrangler logging/telemetry are
disabled; the supported auth-token command stays inside the Node worker. Existing
account subdomains and unrelated Workers are never replaced. No wizard, daemon,
automatic background provisioning, private auth-store parsing or credential export
is involved. Node/npm installation, cloud changes and webhook creation remain
separate explicit actions. Configure starts on its first click; repository checkbox
changes are drafts whose explicit approval is Apply, using the existing editor
footer rather than another confirmation panel. Core and Plugins Apply/Discard
controls both use `ui/modal-layout.js`'s `editorActionButton`: 88×32 logical pixels.
Repository hover rows use `U.radius` and symmetric `U.gutter` scroll insets so
rounded highlights have the same left/right breathing room.
`repositories.cjs` reads all pages of the current GitHub account's active admin
repositories, not local clone folders. Checkboxes reflect server hook state, never
persisted desired-state jobs. Individual checkbox actions bind the repository,
GitHub login and relay URL, revalidate immutable repository IDs before mutation,
and report failures. Unchecking removes only the matching receiver's webhook. Mutations share
the existing cross-process setup lock; duplicate/unknown hooks fail closed. The canonical receiver is `src/plugins/git/relay-worker.js`, packaged
with the plugin; the optional manual tools entrypoint only re-exports it.

`mod/notices.js` owns notice decisions independently of socket/agent state. Missing
setup is global; enrollment is cached by repository, never terminal ID. Checks are
one-shot on configuration revision, visibility or explicit Refresh. A repository
switch clears the prior enrollment notice immediately; unresolved roots and pending
membership checks stay quiet. Only the current repo's confirmed unenrolled result
shows the notice; cached same-repo results need no new check. Unknown connectivity does not claim setup is
missing. Settings publishes public membership facts via `notice-state.js` in the
runtime-only `custom.git.webhook-state` key; no credentials or secret hashes are
shared/exported. Configured non-Git contexts and enrolled repos have no prompt.

`relay-client.js` owns a single authenticated native WSS subscription through
Git's mounted non-footer `sidebar.sync` lifecycle, using a short renewable public
owner lease and a handoff grace period across duplicate mounts/windows. The plugin
API exposes only a supported socket factory; features subscribe through the
registry, never plugin imports or credentials. `sidebar.close` invalidates queued
startup, pending credential/connect replies and the socket immediately; disabled
Git revokes ownership and closes transport. Panel visibility/repository changes do
not reconnect it. Transport failures use bounded jittered backoff; missing/invalid
keys block until explicit retry or configuration change.

`mod/webhooks.js` consumes bounded public per-repository invalidation revisions and
ready generations from runtime-only `custom.git.relay-runtime`. A small retry key
requests the owner's retry, never creates a panel socket. The render-facing
consumer coalesces revision changes behind `cx.spawn` and an explicit microtask;
only then can it invoke panel callbacks, arm a CI sweep or start reads. Delivery
rechecks view scope, visibility, plugin enablement, relay configuration and
transport scope; stop/replacement invalidates queued callbacks. Hidden panels still
do no PR/agent reads. GitHub events and successful reconnection invalidate every
loaded page rather than just the pinned PR. Snapshot refreshes are single-flight with one coalesced dirty
flag, retain expanded depth, renew cursors, and guard repository/machine/request
identity before reads and writes. `pulls.js` owns one-shot state-and-check safety reads for shown Open/Draft rows:
45 seconds without confirmed enrollment, 120 seconds enrolled even during relay
outages. Uncovered pending/unknown checks also remain eligible. One repository batch
shares the ordinary pull lease or aggregate queue, with 90/180/360/720-second failure
backoff and at least 15 minutes for rate limits. Visibility, offline machines, scope
and fresh coordinator identity are rechecked at dispatch/publication. The thin probe
reads only number, state, draft/completion/head facts and the last commit's rollup
STATE (40-PR chunks). Only changed heads/summaries fetch contexts (20-PR chunks),
under the same non-overlapping lease. Unchanged 5/30-row cycles use one request
and no context lists. Primary/secondary refusals keep values for at least 15
minutes or a longer Retry-After; hourly remaining quota cannot override that.
Tasks, checks and all displayed values remain during reads. Ordinary totals are repository-wide;
aggregate totals and 24-hour history eligibility derive from current task PR state.
Coordinator safety selection uses every revealed PR in unfolded sections of the
selected batch, including offscreen rows, but excludes unrevealed rows and the
other tab. Reveal/fold/tab/home/relevant projection changes advance the captured
selection generation and reject obsolete replies, including away-and-back changes.
Viewport-only scrolling within an unchanged set preserves its generation and starts
no extra probes or inventory reads; normal cadence consumes the selection. Full tab totals and the event inventory remain independent of it. Thin/detail
API reads use repositoryRead's per-child GH_REPO transport and guarded refusal
diagnostics; complete ordinary pages apply their combined totals even on append.
Full metadata/pagination refreshes still use event/manual reads.
The local branch/footer and agent-link discovery lifecycle is separate.

**Check-fact ordering rule:** every list, targeted/older-PR, fallback and event
read carries a context epoch and monotonically issued read generation. Publication
is per repository/PR: a reply from an invalid epoch or older than that PR's
published generation is discarded. All ordinary paths share one snapshot lease;
older-PR reads cannot start during a list/event/fallback snapshot, and events
coalesce behind any current reader. Aggregate targeted reads and fallback share
the same per-PR publication guard and aggregate queue. A discarded or failed read
never leaves a lookup cache key blocking the next attempt; failed replacement
snapshots release the related-PR cache key while retaining last-good rows. Failed
standalone older-PR reads use a separate 10-second retry deadline (not a cached
success key) to avoid a render-driven failure loop.
Safety selections use at most 40 PRs per thin command and 20 per changed-row detail
command under the same repository lease, checked again before each command and committed only after the
complete selection succeeds. No oversized selection is retried unchanged.

The explicitly configured private Cloudflare Worker uses
a hibernating Durable Object. It verifies raw-body GitHub HMAC, bounds input and
clients, authenticates WebSocket subscribers, and forwards only invalidation
metadata, adding only validated push ref or PR action/merged/base fields for exact
main filtering. Protocol 1 remains compatible; configuration reports notice version
2 so Settings can offer explicit Configure for an old relay. It is not installed
or provisioned by customization deployment. There
is no local daemon, native rebuild or persistent deferred job queue. Opening and
reconnection catch up from authoritative GitHub reads rather than replaying jobs.
The public `checking()` API is exposed through the facade to prevent subscriptions
during eager native checks. See [setup and trust boundaries](GIT-WEBHOOKS.md).

Custom's updater owns its separate 120–180 second jittered availability cadence,
persisted failure backoff and startup/idle-activation/sleep catch-up. A fixed-repo
`updates.watch` subscription only accelerates it: authenticated main hints bypass
healthy freshness under the same worker lease and persisted 15-second rate floor,
never failure backoff or installation gates. One dirty generation and a short
debounce bound storms; a deferred hint survives check-lease contention. The worker
rechecks its cache after acquiring the lock. Checks compare remote main with
manifest-linked installed provenance; no event SHA, checkout HEAD or local tracking
ref becomes installed truth. Disabled/unconfigured Git cannot disable this updater
fallback. Runtime counters, leases, retry state and credentials are never portable
preferences. Native App/Core update behavior is unchanged.

Git's opt-in auto-fix now automatically provisions a **Core-side companion on each
connected supported machine**, authorized to operate after desktop closure and main-PC shutdown. The
panel no longer instantiates `CIFix`; the old controller remains only for legacy
manual tooling/evidence tests, not an automatic delivery path. Shared pure
`ci-evidence.js`, `ci-delivery.js`, `ci-footer.js`, `ci-history.js` and `ci-states.js`
own policy for both legacy tools and the new worker.

`monitor-engine.js` verifies only its local Core's live agents, repository allowlist,
current footer/explicit-label/unique-feature-branch PR mapping, fresh terminal
identity, selected state, open PR/head and latest complete Actions attempts.
`monitor-runner.js` owns the ~60-second loop, per-Core singleton and atomic bounded
attempt history; uncertain sends survive restarts and are never replayed. No private
agent API, force, interrupt, raw keys, transcript-based PR matching or credentials
are used. A blocked target is never eligible. Different Core hosts have separate
histories, not globally coordinated failover.

`monitor-host.cjs` is explicit limited-user Windows scheduled-task setup; it never
patches Core, restarts an agent, elevates, stores a password, or copies credentials.
`monitor-control.cjs` transports its owned code/public config/history over supported
local/SSH `hc exec` with stdin. Enabling auto-fix authorizes guarded provisioning;
there is no separate Background status/Check section, machine picker or repository
input. Existing Git repository selections own the scope. `ensureMonitors` yields
from the header's existing lifecycle event and coalesces connected-host/config
changes without a timer, desktop polling or persisted setup jobs. It checks package
hashes and installs only missing/outdated owned companions; ordinary settings
updates do not restart them. Native checking/disabled contexts cannot provision.
Explicit preference changes synchronize to reachable hosts recorded in runtime-only
`custom.git.monitor-hosts`.
Offline hosts retain their last config, with failed sync reported. Closing the app
does not disable monitors. Registry `onSettingChange`/async `onEnabledChange` are
explicit preference-action hooks, not render observers or persistent job queues.
The host must remain awake/online with its Windows user signed in; other OS/custom
sessions and pre-logon/logout operation are not claimed. Build/tests never install
tasks or send to real agents; the enabled runtime provisions authorized hosts. See [worker lifecycle](GIT-CORE-MONITOR.md)
and [message/evidence rules](GIT-CI-FIX.md).

The 1px native CI pass is owned by the panel body immediately below the header,
independent of pin/agent selection; no JavaScript frame loop is used. Merge-conflict
icons require GitHub's explicit `CONFLICTING` mergeability, never a CI failure or
`UNKNOWN`. The red-circle wrapper owns its native hover tooltip. Both circle and
X are SVG strokes with no fill, matching PR icons' 2-unit rounded stroke style.
The normal or hovered row background shows through without hard-coded colors.

## Complete Usage plugin

`src/plugins/usage/` owns the quota dialog, summary, settings UI, collection store,
models, account-display selection and compressed collector. Stable `custom-usage`,
`custom.usage.<machine>.*`, Settings `usage` and footer IDs remain unchanged.
The plugin is enabled by default; existing per-machine preferences remain independent.

Generic `pluginIsEnabled(id)` gates UI and request boundaries. Optional
`onEnabledChange` handles explicit toggle cleanup/invalidation. Usage increments
runtime-only `custom.usage.generation`; the store captures it around worker-file
reads and local/SSH execution. A disabled or obsolete generation cannot launch
follow-up work or publish results. Stale loading flags cannot block a fresh
collection after re-enabling. Already-executing workers are not killed.

The generic `pluginEvent('sidebar.sync')` moment runs from the permanently mounted
header. `lifecycle` handlers receive the current `enabled` flag even when disabled,
so plugins can hide/reclaim owned UI; ordinary enabled-only events are unchanged.
Usage's handler performs only existing narrow layout reconciliation, with no polling,
credentials, provider reads or render-time commands. Disabled dialog copies close
by captured overlay ID after yielding; stale shortcuts/settings controls are guarded.
The Settings page and footer/Look entries are availability projections, not destructive
preference migrations. Node preference validation still knows disabled section IDs.

`ui/choice-menu.js` owns pure account-style pill/choice presentation: the 12px
muted chevron, upward native Popover, menu bounds and shared row/selected-slot
geometry. Callers supply focus, index and callbacks; the account controller keeps
its authentication, loading, cache and switching behavior. Left trigger presses
bubble to native Popover rather than a second JavaScript opener.

Claude session switching is not quota collection: its read-only terminal-label
identity helper is shared in `src/shared/claude-context.js`, independently of Usage.
The collector, credentials, caches and session/account IDs are never exported with
portable plugin preferences. No native source or Core document changes are needed.

Usage's widget is navigation only, even while stale or loading: it preserves pin
positions/provider identity and opens the selected machine's dialog. It shows the
last-known percentage of each pin regardless of refresh health: loading, stale,
timed-out, failed, unavailable, paused or empty collections never clear it, and
only a matching finite numeric window replaces it. `---` is reserved for pins that
have never had a known value. That display-only history (`summaryHistory`) lives in
the private per-machine Usage cache beside the live reports, keyed by pin and
account identity; it holds no credentials, reset grants or read provenance, is
pruned to current pins, and is restored from saved shared state before the next
collection. It never feeds reset eligibility, availability or freshness. The
restoration regression reconstructs the store from serialized cache data; it does
not prove native desktop durability beyond the host's shared-state storage.
The dialog keeps its stricter policy: `reportDisplayable` allows the next
minute tick after the ten-minute TTL and holds good values through a bounded
135-second in-flight request. Missed ticks and hung requests become actionable there;
expired loading leases release manual refresh controls and invalidate late replies.
A prior collector error stays visible in the dialog during recovery until a successful result. Its reusable quota-value cell keeps healthy text at its original intrinsic width
and alignment. `on_size_change` converts its rendered widths through the captured app zoom into
logical widths without triggering a reflow;
unavailable placeholders reuse those measured widths. An invisible layout-only
reference sizes a never-known placeholder from a nominal `00%` width.
No oversized fixed value/caption columns are introduced. Each pinned quota renders
its own icon/value pair, even for the same provider. Pair identity and fallback
artwork come from pin keys. Per-view metadata retains only icons, captions and
measured widths (quota values come from the cache's `summaryHistory`), scoped by host and pin set.
`reportFresh` retains the strict ten-minute age contract for cross-machine reuse;
card presentation instead uses `reportDisplayable` so scheduled work
does not flash placeholders or demand manual action. Cards retain clearly marked last-known
values; their **Refresh required** action and refresh icon force a scoped collection,
with the existing single-flight/generation guards and Retry-After handling. The
Claude-card refresh collects every Claude account on the selected machine, including
hidden accounts and new discoveries, without querying or replacing other providers.
The selected report ID still owns feedback; per-account Retry-After and last-success
history remain intact. Account selection and pins are not rewritten by refreshing.
A reset's follow-up is narrower than an ordinary Claude card refresh: it forces
one authoritative read for the captured machine/report, then publishes through
the same shared account publication observed by the dialog, sidebar and Settings,
including a dialog opened later. It waits through an existing collector's full
135-second lease rather than dropping the forced read after 60 seconds. Other
accounts and machine collection leases are preserved; no quota is optimistically
set to full. A confirmed reset creates a bounded private account revision under
`custom.usage.reset-publications`. Each cache projects that account's authoritative
follow-up facts (including known peer copies) without changing account selection;
peer projections have no `actionRead` spend authority. A private shared read-admission
sequence orders publications within the reset revision: an earlier peer failure
cannot defeat a later captured follow-up, and an older completion cannot replace a
newer admitted reading. Pre-reset replies still fail the revision barrier; unrelated
successful reports still land. Whole-collector exceptions, nonzero exits and malformed
responses reconcile as account-scoped failures when a reset is involved. Obsolete
aggregate failures cannot mask newer confirmed account facts; unrelated failures stay
scoped and honest. Before a scoped completion clears a prior machine-wide error,
its invalidation is retained as account-level failures on all untouched reports;
neither a scoped success nor another failure can revive those accounts without a
successful read of their own. Pending reset facts are never presented as live quotas. Unknown
counts remain blank during reconciliation and failure keeps last-known treatment. The shared
publication is not portable preferences and no consumer-specific/open-only refetch
or extra timer is introduced. Reset worker reads, results and waiting refresh
continuations retain their enable generation, so disabling/re-enabling cannot
revive an old reset's collection. No additional timer or success UI is added.
The Usage view coordinates one active refresh icon: only the initiating provider or
global icon rotates; all refresh controls stay disabled through collection and
the existing 600ms feedback floor. Live click guards also reject stale pre-paint
callbacks, without starting feedback on a second control. No widget leaf starts collection. The existing minute timer also redraws age-dependent status.
The mounted view observes window activation, selected machine and Check usage changes,
then yields before calling the same guarded refresh path; no click/modal is required
and no additional timer is introduced. Collection completion time cannot postpone an
older reused or unrefreshed report's expiry. Automatic collections reuse fresh reports
from this machine as well as peers, so one expiring account does not re-query healthy
siblings. Manual refresh still bypasses reuse; Retry-After and generation/single-flight
guards remain unchanged.

Automatic reset adds a Usage-owned collection coordinator on the same mounted
header lifecycle. It yields before work and uses the existing minute cadence,
ten-minute TTL and shared machine collection lease; a hidden/absent summary is
not its owner. Only the active-space machine is eligible, while the desktop is
active, Usage/Check usage are enabled and that machine's Automatic reset is on.
No closed-app worker or hidden-machine scan exists. Settings Refresh for another
machine remains a display read, not automatic spend permission.

The canonical controller is `plugins/usage/store.js`; each panel's `store.js` is
a packaging adapter. New successful real readings carry request, machine, enable
epoch and local receipt provenance; reused and retained reports are display-only.
Consent keys bind provider/account/organization and semantic reset scope. The
collector preserves explicit cleared-window scope and per-grant eligibility;
unknown coverage has no automatic authority. The target worker rechecks that
exact account, scope and grant immediately before an automatic consume action.

Private bounded `resetInventory` in each machine's Usage cache remembers known
account/type descriptors independently of live grants. The collector retains typed
exhausted/paused metadata; a confirmed Codex total zero retains its supported Full
reset choice without another endpoint request. Complete zero and missing/failed
inventory remain distinct. Settings merges this display memory and valid saved
consent without retaining old grants or creating action authority. Zero/unmapped
rows stay selectable and silently dormant; later current grants resume evaluation.
This supersedes the hide alternative in `usage-reset-dead-checkboxes` (PR #111):
unknown coverage stays visible, never inferred from a label. Cache/inventory and
account-scoped consent remain excluded from portable preference export.

Per-type availability sums distinct usable, mapped, unexpired/noncooling grants:
Claude's `cedar_ember.grants[].resets_left`, or Codex's reset-credit list. A Codex
total zero establishes zero, not a positive allocation to guessed types. Failed,
partial/truncated, stale or reset-invalidated readings leave counts blank; complete
zero is numeric zero. The same strict ten-minute quota TTL, existing minute cadence
and explicit/post-reset reads supply counts, with no count-specific polling.
Declarative option `trailing` text uses the existing `KIT.badge` status width and
shared chevron slot/gap at the right; availability and selected-summary texts are
left-aligned in that same fixed-width column. Unknown counts retain a blank rail so
row height and checkbox/label anchors do not shift. Native checkboxes, email-first
stacks and provider disclosures stay unchanged.

`plugins/usage/reset-journal.cjs` is a Node-builtins-only local admission worker.
It uses exclusive process-owned locks, atomic synced writes and bounded hashed
account records under the desktop home's `.customizations/usage/`. Acquisition
prepares and syncs a uniquely named owner record in a private temporary directory,
then atomically renames the complete nonempty directory to `admission.lock`.
A writer killed before publication owns no lock. Legacy missing, empty or malformed
owner records are reclaimable after the journal's ten-second exec budget; a known
live PID is never reclaimed on age alone. Cleanup uses the captured unique owner
name so racing recovery cannot remove a newly published owner. No spend receipt
is deleted or expired by lock recovery. It reserves before submission and shares
healthy-journal arbitration with manual claims. An account's episode
spans selected machines and reset types, preventing cascading grants. Unknown
outcomes, restarts and toggle changes cannot clear an episode. Later authoritative
recovery of all recorded low quotas, or a proven new natural period after the
old period actually ends, rearms it; a changed reset timestamp alone does not.
No unresolved record is evicted to make space. A dead process lock can be
reclaimed, never its spend receipt. Workers refuse to start a POST after their
90-second action deadline. A crashed uncompleted claim stays excluded; after a
conservative five-minute transport bound it can settle only from a later fresh
recovery or proven natural-period read, never from timeout alone. This journal
and account consent are excluded
from portable preferences and contain no credentials or raw provider responses.

An unhealthy/unavailable journal is distinct from a healthy pending owner: the
former denies automatic claims but cannot remove the person's already-confirmed
manual Reset action. That manual fallback uses the existing target-machine action
and request ID, without requiring local Node/journal success. It first writes a
bounded account/machine recovery fence to runtime-only
`custom.usage.manual-reset-fences`; current active claims still exclude a racing
manual fallback. The fence survives module replacement and journal repair and
cannot rearm from another low reading, cached data, restart or timeout alone.
A later real target-machine recovery/new-natural-period read clears it; an
unfinished fallback also requires the existing five-minute transport bound.
Unknown/full fence state keeps automation fail-closed without deleting records.
These fences are not settings or portable preferences and add no UI controls.

Both reset origins use `refreshAfterReset()` in the canonical controller, retaining
PR #107's full collector-lease wait, captured enable epoch and account-only scope.
An automatic confirmed spend owns one standard host success notification with
captured machine/provider/account/type; manual success remains silent. A result
already submitted can still report that confirmed spend after disablement, but
cannot revive disabled refresh work. A failed validation read publishes only its
existing unavailable/error report and Retry-After rather than immediately retrying
it, only while its captured account-read identity and latest collection ownership
still match. Collection ownership is retained through completion, failure and lease
expiry, so an older validation cannot erase a newer reading or install an obsolete
Retry-After even within the same enable generation. Follow-up read failure never
invents a refill or triggers a second spend.

The collector discovers the default A1 Codex OAuth store (`~/.a1/agent/auth.json`)
even when the desktop/SSH environment lacks `PI_CODING_AGENT_DIR`. Login candidates
remain grouped by account identity, so a fresh A1 copy can replace expired CLI copies
without changing pins, borrowing another account, rotating credentials or launching
a CLI. Discovery adds only a local read; credentials remain worker-private.

## A1 space-color matching

All of it is the A1 plugin (stable ID/folder `src/plugins/a1-colors/`); Spaces and Tabs
only announce `spaces.refresh` and `profile.launch` and know nothing about A1.
The plugin owns its master switch and `matchSpaceColor` setting under
`custom.plugins`. The retired `renameSession` field is ignored. `state.js` reads the legacy
`custom.match-agent-session-color` only as the fallback for unset master/color choices;
explicit generic preferences win without destructively rewriting legacy records.
No plugin switch gates vanilla A1 → Herdr name reporting. For each Spaces view copy it keeps `session-sync.js`, a single-flight,
per-machine synchronizer targeting every live reported A1 pane in each space,
not only the focused agent. Space color and membership changes trigger a new
sync immediately; unchanged groups get a five-second fallback check.
Its worker `session-color.cjs` (shipped in the plugin folder, found with `pluginFile`)
uses the shared Node plugin API (`../api.cjs`) for versioned descriptor discovery
and exact runtime/session `accentColor` settings reads/updates, only when it differs. It checks fresh captured
terminal/session/space/tab bindings and a short expiry before writing; nothing
is persisted for later replay. Disabling stops new work, not already-applied or
in-flight changes. Only A1 Current color changes, never its saved Default.

Space colors remain the source of truth in `custom.space-colors`, mirrored to
`space.colors`. Matching neither migrates unrelated stored state nor rewrites
space colors. Named mapping aligns
hues (including the pink-tinted Red swatch); saved hex colors map to the nearest
A1 palette because the API does not accept RGB. No private endpoint records,
transcripts, input injection or native patches are involved.

A1's shared integration API requires exact session and runtime UUIDs but exposes no terminal inventory.
The native contract uses `a1.session`, `a1.runtime` and `a1.at` labels,
written by A1 itself to its local Core. Only complete fresh native identity is
accepted; partial bindings fail closed. This requires no remote App/customizations/companion.
Live matching validates the target's fresh identity and acknowledged settings API,
not a desktop installation's version; see [A1's integration contract](A1-COLOR-CONTRACT.md).

The API separately validates the exact active runtime. There is no companion,
older-protocol adapter or stored-state cleanup path. Explicit profile A1 executable
paths survive their shell wrapper as the launch-time `custom.profile.a1-command`
routing hint, captured and rechecked by the worker, never used as identity authority.
The generic client never falls back from an explicit installation to another PATH A1.

The plugin's `profile.launch` transform (`launch-color.js`) targets the merged protocol-1 A1 contract,
without version/capability negotiation or compatibility retries. With matching
on, an explicit interactive A1 profile launch in an existing identified space
receives `--session-color <latest-space-color>` in its actual startup argv, before
any literal `--` prompt boundary. This selects the matching color before A1's
first startup/trust/editor frame. Profile names/IDs do not matter: only a recognized
A1 executable and interactive argument grammar qualify. Explicit user color
options, wrappers, comparison/CLI commands and unknown flags remain unchanged.
Disabled matching adds no option. Actual startup argv is the only launch-color
payload; queued colors are never authoritative. No settings or persistent shell
color environment are written. Older A1 installations are not automatically
negotiated; update them before using this launch path with matching enabled.

Manual shell starts and new-space launches without a known space ID retain
identity-driven live matching after startup. Existing live synchronization also
handles subsequent space-color changes. Identity/membership changes schedule
immediate sync; matching retains a five-second fallback for live API changes.
Unavailable identity/control is silently skipped, with no warning toasts. No private runtime inventory is read.

## Empty spaces and close policy

`shared/space-preferences.js` owns the version-1 `custom.spaces.preferences`
switches (`confirmLastTab: false`, `closeOnLastTab: true`, and optional
`connectFleetToCoordinator: false` by default). Settings exposes the inverse as
**Show Start page in empty spaces** (`showStartPage`, default false): old close
true maps to OFF, old false to ON. The normalized positive value is never stored;
saving it writes only the inverse version-1 `closeOnLastTab` bit. Existing close
and lifecycle readers keep that negative policy alias, not a second user setting.
This semantic migration requires no startup rewrite and preserves older mod
copies and portable snapshots. The namespace belongs to Custom, not Herdr Core:
one desktop's shared choice applies to local and remote spaces, without automatic
cross-desktop synchronization. Settings edits these switches through the host
facade; the preference exporter allowlists and type-checks the existing wire
format without exporting runtime identities.

Herdr cannot retain zero-tab spaces through its public commands. The mounted
Custom Tabs view starts `shared/space-lifecycle.js`: when retention is enabled,
it prepares connected spaces with one terminal-free `custom-space-start` mod tab.
This is a supported layout operation, not a document write or native override.
`run()` enqueues commands while model readers retain the current snapshot. Pending
creation therefore returns not-ready without being treated as an immediate error.
A five-second `custom.spaces.start-pending` lease coordinates requests across mod
copies; it is runtime-only, expires, and never replays deferred close/create jobs.
The lifecycle observer acknowledges the actual Start pane on a later snapshot,
then settles/moves it. Missing acknowledgements warn once after ten seconds;
loading/offline/removed spaces are not failures, and exceptions/backoff are isolated
per space rather than blocking other local/remote preparations.
It restores selection/focus after preparation, hides only a sole Start-mod pane
from the Custom tab strip, and settles it out of native tab-next/previous while
work exists. Normal terminal exits leave that tab in place. Steady state issues
no structural commands. Turning the positive Start switch OFF (auto-close on)
removes only terminal-free Start tabs alongside work; it never closes already-empty
spaces or real processes.
A split Start tab is ordinary work, never automatically removed.

`isAutomaticSpace` exempts spaces whose id is Firstmate's own adoption label
(`fm-<home>`, optionally machine-prefixed): reconciliation treats them as auto-close
regardless of the preference and closes a Start tab left alone there, so Herdr removes
the space. Ids Herdr issues (`sp` + 32 hex) and any other id are unaffected.

The controller observes new/reconnected spaces every 250ms; it cannot intercept
native creation/removal atomically or override another client's space.close.
A space that disappears before observation cannot be recovered without new native
APIs. Preparing spaces requires Custom's mounted tab bar and a ready machine
layout. Prepared Start tabs persist across desktop shutdown because they are
ordinary machine-layout mod tabs, not runtime shared-state snapshots. Other
layouts/clients can expose those mod tabs, and need the private mod installed to
render them. No fake terminal, daemon or terminal input is used.

`ui/close-space.js` applies the policy to explicit Custom close entry points,
counts only work tabs, and ensures retention before closing the final work tab.
`features/confirm` captures the space and (for retention) tab ID; stale targets
never fall back to focus. Explicit Close space retains its confirmation when
work remains, but bypasses it for a Start-only empty space across all preference
combinations, including pane-header X. This path dispatches confirmed close of the
captured space without toast or retention work. Start headers carry captured
space/tab identity so stale controls cannot close replacement work; a split or
contradictory mod/terminal snapshot is not terminal-free. A freshly rendered Start
header in a split uses ordinary pane.close for only its captured Start pane; an
old sole-Start header cannot escalate after a split appears, and an old split
header cannot become space-close after its sibling disappears. A Start tab alongside
work never grants whole-space close: retention keeps it, or only that Start tab
closes. Other mod panes and mixed Start/terminal splits remain protected.
`shared/space-actions.js` resolves the positive Start preference once per ordinary
user request. OFF uses native `space.new` with the captured machine/folder, as
before Start existed: no explicit argv, bootstrap marker, platform probes, swap
or dependency on the Start receiver/queue. ON captures machine/folder requests in
transient native mod commands to Tabs' existing command receiver. A later toggle
does not change an already-admitted ON swap; subsequent clicks use the new choice. Session storage
is policy-local and cannot deliver between mods. Only opaque expiring admission,
receiver-generation and swap-protection tokens enter public shared state; payloads
stay in native messages and the receiver's local session queue, never durable jobs.
Unavailable controls, duplicate requests and admission failures show short reasons.
Mounted Tabs services them through one isolated `features/tabs/space-creation.js`
bridge, maintained by its existing lifecycle rather than render: fixed CMD `/d /q` or POSIX
`/bin/sh -c 'unset ENV BASH_ENV; exec /bin/sh -i'`, focus false, unique initial-tab
marker, acknowledged Start creation, then confirmed close of only the captured
sole-shell tab. Platform probes are current-request reads, sharing normal capacity
admission and retries within a 45-second request lifetime; inconclusive busy reads
cannot pick the POSIX fallback. The existing lifecycle reports expired/abandoned
requests even when their task cannot settle, and never reconstructs a mutation.
It rechecks exact machine, pane, terminal and shell identity and refuses destructive
cleanup after extra work appears. The lifecycle skips that
space during the bounded session lease. These are fixed inner arguments, not the
native terminal argv: native agent_argv wraps them in local PowerShell without
-NoProfile, POSIX $SHELL -ic (macOS -lic), or the remote login/interactive shell
through remote_shell::launch, with a PowerShell fallback on Windows. The user's
outer startup profiles run first and may start agents, block or take over; inner
CMD /d or unset ENV/BASH_ENV cannot undo those effects. This native behavior is an
accepted interim limitation. Failed/uncertain preparation leaves the terminal and
any profile-started work untouched, clears its internal tab marker and never
replays creation or swap. Ready remote platform probes use fixed commands, not
Node or a companion. Successful background swaps reveal only after acknowledgement
and do not override subsequent user navigation. With no existing space, native
creation reveals the terminal immediately; this bridge cannot promise zero
transient terminal frames. Explicit-agent worktree creation stays native. The
future native `space.new {mod,props}` capability must avoid both terminal creation
and user-profile execution, eliminating these limitations. No Core document or
native source is changed.

`shared/profile-actions.js` is the shared +/Start-page launch path, using existing
machine-scoped discovery and the tab bar's profile worker. Merely showing a Start
page never starts a terminal or agent. Compact icon rows mirror menu visibility,
including unavailable profiles. The content has no large title, icon or Edit
profiles action; a checkered racing flag belongs before Start in the pane header and uses the
same programIcon wrapper/16px geometry and 2px rounded outline as the robot glyph.
A visible-page metadata check follows the existing Tabs catalog without extra
discovery. Unavailable or pending rows ignore clicks while keeping their normal
text/icon colors: no native disabled style, opacity changes or added status content.
Explicit bounded profile-list height prevents later rows being clipped by native
scroll-container measurement.

`ui/directory.js` stores the last valid live location in the bounded, machine-bound
runtime map `custom.spaces.last-directory`. `ensureSpaceStart` captures it before
returning, both from explicit final-tab closes and the existing 250ms lifecycle
observer. With no terminal panes, directory resolution uses that record before the
original launch folder. Start and + launches share the same resolver; direct native
commands are unchanged. Empty unnamed spaces keep their last directory label.
Missing reports cannot overwrite a valid snapshot with a fallback HOME, and paths
never cross machine identity. The map is not a preference and is never exported.

## Cross-space tab moves (explicit document-write exception)

**Move to...** in the tab context menu lists other spaces on the **same machine**,
including connected machines such as `pc2`, with sidebar badges/names. Cross-machine
moves are rejected. Enter/Right opens the list; Left/Escape returns. Compatibility
inspection starts as soon as a valid tab's parent context menu opens (hover/entry
are fallbacks). Destinations appear immediately from the existing model snapshot,
without loading text; unverified actions cannot write. No item tooltips. Mouse-open
does not select the first destination; keyboard selection suppresses pointer hover,
and separate submenu row IDs prevent retained parent-hover state leaking across.

`shared/tab-moves.js` sends a short-lived domain request over the existing native
mod command channel to the mounted Tabs receiver (`features/tabs/rename-keys.js`).
There is no persisted mutation queue or restart replay. The popup never owns the
write. A bounded shared busy lease coordinates local copies, not other clients.

`services/tabs/move-tab.cjs` orchestrates the operation; the document shape, exact
App/Core profile and **sole CAS write site** live in
`integration/herdr/documents/tab-move-v1.cjs`. The packaged local worker uses
`core-rpc.cjs` for a short-lived `hc connect` process; it never stops a Core. No
native rebuild/patch or new remote companion is used. This exception is explicitly
authorized for tab moves only; it does not apply to shell replacement or other docs.

The adapter requires App 0.1.15+ / running Core 0.1.19+ / generation 1, required
Core methods and App preparation commands. Newer unreviewed versions remain
eligible; the review list records evidence, not runtime permission.
Remote routing remains in that same adapter: validate the connected machine's
identity/session/version, verify its live hello using a fixed read-only Node/hc
probe, then route document calls with `on` and terminal calls with the exact
machine prefix. Normalize only terminal address/parent and clicked UI IDs, never
mod props or adoption-label values. Recheck the pinned binding around each call.
No remote App installation, new companion or cross-machine terminal migration.
Below-minimum/unreadable versions, missing capabilities and unknown generations/shapes
disable moving, not Custom. Whole tab objects and stable
pane/terminal IDs are retained; unrelated fields are not reconstructed from UI
projections. Unknown structural data, floating panes/custom pane headers/previews,
Start pages and detected space-bound mod props are refused. Moving never opens the
moved tab or switches to its destination. Prepare a normal Start tab through public
commands so even a final-tab move leaves the source space open. The shared busy
lease protects that preparation from the lifecycle's normal auto-close cleanup;
afterward ordinary close preferences resume without changing any saved setting.
Work is inserted before a target's trailing Start tab to avoid an extra reorder. No terminals are killed or
created by the move worker; cwd/startup environment do not change.

After committing, verify Core/app membership and reconcile only terminal adoption
labels, including verified unshown descendants (not children with their own panes
elsewhere). A label failure is partial success; the submenu offers explicit
**Repair move metadata** on the tab's current location. Repair derives desired
membership from the latest document and never writes that document. Timeouts are
unknown outcomes, not permission to replay or restore an old whole-document backup.
There is no automatic-follow selection request after a move; user navigation is
left alone. After a moved/partial result is acknowledged in the window snapshot,
Tabs sends a three-second `custom-spaces.tab-arrived:` presentation command (not
shared state). `features/spaces/tab-arrival.js` validates qualified destination/tab
membership, expiry and duplicate tokens, then sequences a native content-only pop
with three one-shot phase callbacks. No background/glow layer is added; hover and
selection surfaces stay still. New moves supersede old callbacks. Expanded rows
pop their icon/label; compact rows pop their badge; folded machines pop their
header label/icon without changing folding, focus or scroll. Hidden/unmounted views do not replay feedback.
Failures, unknown outcomes, missing acknowledgements and repairs send no arrival.

CAS cannot protect a native client's unflushed model edits; labels have no CAS or
transaction with the document. No competing watcher tries to make this atomic.
Capability/shape checks and synthetic failure tests reduce coupling but cannot
prove silent semantic compatibility: a generation-1 `doc.set` that stopped
honoring its expected-version CAS could overwrite another client's newer tabs,
even while its method name still exists. No exact-version pin is retained to
avoid that risk; native CAS/atomic semantics remain an explicit dependency. `check:host-api` reports the separate tab-move gate and,
for unknown App versions, automatically runs the development-only pinned-source
and synthetic regression audit. Known versions stay offline in that ordinary check;
`npm run check:tab-move` explicitly audits upstream evidence. No audit rewrites a
runtime profile, runs downloaded code, connects to a Core or proves native continuity.
See [audit commands and limits](TAB-MOVE-COMPATIBILITY.md).
See [the decision and limits](TAB-MOVE-ADR.md) and
`tests/tab-move.test.mjs` / `tests/tab-move-ui.test.mjs`.

## Native patch policy

The registry retains `frame/palette` for historical recovery and `frame/feedback`
for the optional active exception. Custom now owns `mods/custom-palette`: normal
full install and mounted startup maintain its Custom-scoped user binding through
expected-value writes, an ownership record and visible diagnostics. Once owned
intent exists, palette native refresh is disabled even if retirement must defer;
retirement preserves current/unknown stock and personal edits, never assumes an
old backup matches the current binary. Feedback remains independent. See
[the palette ownership and persistence contract](PALETTE.md).

A new patch must have all of the following before approval:

- no supported private-mod/facade alternative;
- exact reviewed stock baseline(s);
- Custom-only behavior where possible;
- atomic apply/check/restore with unknown-edit refusal;
- explicit local opt-in record;
- disposable native test plus real UI inspection;
- documented behavior loss if retired.

Never patch `mods/confirm`, `mods/prompt`, `mods/toast`, or another built-in mod merely
to restyle it.

## Anchored click menus

Panel titles, terminal titles and tab + use `ui.menuPopover`: one native Popover
owns toggle/dismissal, keeps the trigger outside its 4px gap and composes the
canonical panel/shell/new-tab controllers. Controllers retain their captured scope
and dismiss through an injected callback; standalone overlay entrypoints still
use their original close route. Handles are allocated on opening, never render.
Packaging reuses the same source modules rather than maintaining another menu.
Shared field/pill dropdowns apply hover/open fill, not a focus-only latched fill.
Right-click menus remain context gestures, not competing left-click toggles.

## Shell tabs and profile startup

The pane's shell menu is **Open new tab in…**. Selection uses `run('tab.new',
{space, folder, argv})` through the facade. Keep machine-qualified space IDs and
use the clicked pane's working directory. The existing terminal/tab/splits remain
untouched; there is no replacement worker, shell handoff queue or automatic kill.
Do not restore the retired `shell-replace.cjs` or replay old `custom.shell-switch`
state. Architecture tests forbid core-document writes everywhere except the exact,
explicitly authorized tab-move CAS boundary described above.

Profile launching remains a separate explicit action, implemented in
`src/services/terminals/profile-launch.cjs` and `src/features/tabs/profile-launches.js`.
It uses supported terminal APIs and adoption labels, with a disposable default-shell
probe when needed. Its existing `doc.get` space-existence check still depends on a
read-only internal shape; this narrower dependency is not covered by `check:host-api`
and must not acquire write access through the separate tab-move exception.
No profile startup path writes the core document.

### Coordinator catalog

Intelligence combines two independent reads for the selected machine. Passive
profile discovery supplies installed executable identities before menu visibility
and without interpreting role flags or copying profile arguments. Crew's
`coordinatorHarnesses` and `coordinatorModels` extend the original agents'
coordinator catalog, efforts and compatibility. Model efforts override CLI
defaults. Only explicit Refresh requests fresh model listings; cached machine
profile discovery completes independently without blocking policy editing. The picker offers every reported model, grouping only
identical provider/model pairs and retaining their CLI variants. A Copilot Claude
model is not an alias for a Claude Code model. The worker picker and Not in use
stay on `harnesses` and `models`. Older managed catalogs without the new
fields keep their existing coordinator verdicts. Empty additions introduce
no new routes and malformed data cannot grant support. Installation is not approval
to save a combination or launch it.

### Profile roles (Run as Firstmate)

`shared/profiles.js` exposes `role` (`'firstmate'` or `null`) from a validated boolean
`firstmate` on the custom entry or its override, keyed by the stable profile key; the
Terminal row never has one. The editor's checkbox is separate from **Show in + menu**;
`ui/rolePill` marks role profiles in Settings, the **+** menu and the Start page.
`profile-actions.js` copies the role into the captured launch job and allows one pending
role job per machine. `tabs/profile-launches.js` runs `pluginGate('profile.role.<role>')`
before reading the worker source and treats any refusal as the job's failure: a
coordinator profile is never started as an ordinary agent. `roleLaunch` accepts only a
startup folder, `custom.*` labels and a scoped environment (`PATH`, `CREW_*`, `FM_*`).
`profile-launch.cjs` revalidates the role request and adds `custom.profile.role` and the
prepared labels at `terminal.run`. The portable role key remains `firstmate`; Crew owns
its gate. On an explicit click it checks the machine, tool and profile command.
Crew Intelligence and Start run passive `crew home` once for the launch folder. Explicit
`CREW_HOME` wins, resolved in the same working directory as Crew. Otherwise the
folder can be the home if it has a `crew.json` marker and no `coordinator` child.
Its parent can be the home if the folder is named `coordinator` and the parent
has a `crew.json` marker. Only existence is checked, never registry contents.
Two candidates stop both paths with “Two Crew homes were found.” No candidate or
a failed `coordinator inspect` of the one selected home also stops both before
policy reads or planning. Resolution never lists projects, scans tasks or asks
Fleet about terminals. Only Crew's explicit no-home-yet refusal with `CREW_HOME`
unset lets first Start use legacy `home --ensure`; Crew Intelligence only asks for setup.
Only legacy startup uses the live-terminal label guard.
A known pre-contract tool or `mode:legacy` keeps the literal profile argv, optional
transforms and legacy account environment. An ambiguous probe is not a legacy decision.
A shell can outlive `crew end`, so managed starts rely on Crew's planned owner state
and admission rather than a terminal label.

Managed Start Crew is the only command exception. The gate presents the first choice
by notification; backups or a changed choice use a one-shot confirmation in the same
Tabs job. Only the decision returns through the existing command pump. Neither the
revision nor the choice token goes into shared settings. Tabs validates the home and
plan identifiers and constructs `crew coordinator launch --home HOME --expect REVISION
--new --choice CHOICE_TOKEN`, not arbitrary gate argv. The normal shell, role labels
and PATH remain; profile transforms, arguments and account overrides do not. Crew
rechecks ownership and eligibility at admission. A terminal start is not proof of
harness success: preflight refusals stay in the terminal and Herdr never retries.

The built-in Claude profile now carries its profile ID through the startup queue.
At explicit launch time, the worker routes a configured `claude` executable through
the target machine's companion `claude-as.sh` launcher. Only that companion creates
and removes private credential/config mirrors; the customization does not copy login
files. `--command` preserves the configured binary, and `--` preserves literal CLI
arguments. Git Bash/Bash is resolved read-only on that host. Missing isolation support
fails before starting a visible agent, with no fallback to a shared login. Other agents
and custom launcher commands retain their configured behavior. Running sessions are
never converted or restarted by deployment.

Other intentional couplings remain: gpui-kit/gpui-base APIs, native command
argument/result shapes, and explicit external network/auth/core-management workers.
The facade handles public Herdr API/command naming; it cannot guarantee those
contracts. Native tests and focused integration/manual checks remain necessary.

## Required workflow

```powershell
# Run from your standalone source checkout, wherever cloned
npm run report:ownership
npm run check:host-api
npm test
npm run test:integration
npm run test:native
npm run deploy
npm run doctor
npm run check:native
```

Do not force a deployment through conflicts. Investigate unknown files and preserve
personal edits or recovery material before cleanup.
