# Follow-up: unreproduced cross-host Git task list

## Status and boundary

The owner reported pc2's task PRs appearing in the local coordinator's **Current scope** while that local coordinator had only a scout and no PR. The independently proven childless-empty fallback was fixed in PR #193: a freshly verified coordinator without a child, remembered display or canonical task PR now retains its empty task context.

The distinct report of the foreign-host task list has **not** been reproduced. PR #193 does not claim a new machine-routing fix. Its simultaneous-host regression exercises production location, registry, Crew reader/binding, passive native-frame contexts and Git controllers against inert host APIs, but is not a capture of the owner's failing native state.

The coordinator explicitly moved the original `bind-git-scope-to-host` investigation tasks 1.1–1.2 out of that change. Remaining follow-up work is:

- Extend the production-path fixture with the owner's same-frame native selection/status evidence to identify the first wrong machine, space, owner/home or publication handoff and obtain a failing regression.
- Correct only a demonstrated identity handoff, preserving existing verification and source holds, and assert agreement between native selection, verified scope, GitHub route and published rows across both hosts. If the evidence still does not reproduce the report, record that limitation rather than infer a second runtime fix.

## Evidence needed from the owner

Capture these fields **while the wrong local list is visible**, then the same fields for the local MyConfigs child and pc2 coordinator. Keep the existing sessions running; no restart, task mutation or terminal-content capture is needed.

### Native source and sidebar hold in one frame

- App version and installed customization source revision; Git tab (Open/Closed), scope choice and whether the header Pin is pressed.
- `machines()`: each `{name, layout}`.
- `spaces()`: each `{id, machine, active, tabs:[{id, active}]}`. Preserve exact IDs and machine prefixes; names are optional.
- `focused()`: `{space, tab, pane, terminal, shown, agent, cwd}`. A shown replacement/peek can differ from the selected tab's terminal.
- Relevant coordinator/child `panes()`: `{pane, tab, terminal, mod, focused, cwd}` on both machines.
- Relevant owner/scout/worker `terminals()`: `{address, state, cwd, labels}`. Limit labels to `custom.crew.home`, `crew.home`, `crew.task`, `herdr.space`, `crew.space.version`, `crew.space.mode`, `crew.space.project`, `crew.space.name`.
- `shared('layout')` and `shared('custom.panel.tabs')`: `{version, default:{open,view}}`.
- The **Git mod context's** sessionStorage `custom.panel.session`, if present: `{open,view,source}` with source `{space,tab,terminal,on,cwd,git:{mode,identity}}`. The durable shared key alone does not reveal a held pc2 source.

### Resolved context and publication in the same mod/frame

- `location()` and `entryLocation()` source scalars `{space,tab,terminal,on,cwd,git}`.
- Strict `pluginPullContext(activeSpaceId)` and presentation `pluginPullContext(activeSpaceId,{presentation:true})`: `{provider,kind,machine,parent,home,owner,ownerTab,ownerPane,scope,stale,loading,links}`. For links retain `{url,task,terminal,historical,space}` only.
- Captured-frame `pullPresentations[activeSpaceId]` and aggregate `context` with those same fields, plus aggregate row `{repo,number}` keys. This distinguishes live-provider, passive-batch and published-list divergence.

### Per-host status and actual route

- `shared('custom.fleet.links')`: version and relevant `entries.local`/`entries.pc2` fields `{machine,at,attemptAt,identity,binding,members,status:{home,owner:{terminal,live},tasks:[{id,state,terminal,project,pr,prDiscovery}]}}`.
- `shared('custom.fleet.display')`: corresponding machine/parent/child/home/owner/tab/pane identity only.
- `custom.fleet.generation` and relevant pending `custom.fleet.reads` entries `{kind,phase,generation,until,subject:{parent,owner,ownerTab,ownerPane}}`.
- For each actual Crew status response: requested machine (`null` versus `pc2`), whether `hc exec` argv included `--on` and its value, native exec `options.on`, and projected `{home,owner,tasks}` as above. Include only `CREW_HOME` if explicitly set, not the process environment. This checks whether a local request actually returned pc2's home rather than merely sharing a path string or terminal basename.

## Privacy and interpretation

Use consistent aliases for private home/cwd paths and task IDs, preserving equality and distinctions across the three snapshots. Keep machine/address/space prefixes and PR repository/number relationships intact. Omit credentials, reports, transcripts and unrelated terminal contents; no public log upload is necessary.

The evidence should distinguish an intentional remote hold, active-space/focus disagreement, a wrong-host status reply and passive/live publication mismatch without assuming which occurred. The existing empty-scope fix and its passing fixture alone establish none of those causes.
