# Proposal

## Why

Ordinary Git still performs repeated identity projection during render, masks an intact list with cold Loading on same-repository navigation, and offers one discovery read per agent worktree that now queues ahead of the selected agent's read in the shared execution admission added by PR 124. The UI needs a structural separation of data, publication and rendering, not another local patch; the architecture review and measured limitations are in `docs/UI-ARCHITECTURE-REVIEW.md`.

## What Changes

- Plan only until explicit approval, with stage-one implementation held until PR 117 has merged (110, 111, 112, 113, 115 and the activity-line change in 118 already have).
- Stage one separates Git repository facts, selected-agent association, native geometry and action authority. Immutable committed presentation survives same-repository navigation and failed/refused refreshes.
- Stage one adopts PR 124's shared execution admission unchanged and shapes Git demand before it: one discovery lookup per qualified folder, background discovery in waves of at most two, and selection reads submitted before any sweep. No second queue.
- Stage one makes ordinary/coordinator render functions consume prepared facts, preserving native diagnostics, the watchdog and every existing UI/interaction detail.
- Later independently proposed PRs extract the existing component kit and migrate Files/Usage, Settings/plugin adapters and Spaces/Agents/Tabs. Their boundaries, deletions, risks and parity gates are the review's roadmap, not implementation authorization in this change.
- No redesign, new messages, controls, options, preference migration, native patch, polling policy change, change to the shared admission limit or changed animation. Visible differences remain explicit variants unless the person separately approves convergence.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: strengthen ordinary/coordinator same-repository navigation retention and bounded read admission without changing successful UI behavior. Existing render-recovery, geometry, lifecycle, fresh-authority and collapsed-group requirements remain intact. `host-execution` is unchanged.

## Impact

Stage one affects `src/plugins/git/mod/` and targeted Git fixtures/docs only; `src/integration/herdr/exec-admission.js` is not edited. No new external dependency, host API, native binary, credential handling or persisted preference schema is proposed. The review covers `src/ui/`, `src/shared/`, Settings, sidebars, and Git/Files/Usage/Crew/Trello ownership. Implementation must take its visual baseline from the merged prerequisite head, not restore this planning head's styling.
