# Design

## Context

See proposal.md for motivation and specs/workspace-experience/spec.md for the behavioral contract.

### Observed creation paths

| Entry | Current route | Process behavior |
| --- | --- | --- |
| Local/remote machine plus | `src/features/spaces/main.js:402` → `space.new` with explicit machine | Native terminal creation |
| Local/remote New space row, including compact | `src/features/spaces/main.js:420` → same command | Native terminal creation |
| Tab-bar plus → New space | `src/features/new-menu/main.js:67` → `space.new` with captured machine | Native terminal creation |
| Workspace menu | `src/features/menu/main.js:79` → `space.new` | Native terminal creation |
| Picker new-space result | `src/features/picker/main.js:172` → `space.new` with result machine | Native terminal creation |
| Custom palette | `src/features/palette/model.js` catalogs and forwards `space.new` unchanged | Native terminal creation |
| Native new-space shortcut | Stock `ctrl-shift-n` → `space.new`; Custom Tabs currently routes only new-tab/rename/close/move | Native terminal creation |
| Worktree create/open | `src/features/worktree/main.js:193,207` → `space.new`; create also forwards `argv` | Terminal, or explicitly supplied agent |

Generic paths do not themselves select an agent in this checkout; they delegate to the host, which always starts a terminal. Worktree create can forward an agent argv. Explicit Terminal/Profile choices are launch actions, not ordinary New space actions, and must remain functional.

### Host boundary: blocked prerequisite

Reviewed upstream tag `v0.1.18` resolves to commit `9a9ae13d998e6ed74c76e8eb13bdeb2e1420f50c`. Read-only GitHub inspection shows:

- `src/commands.rs:32` accepts name/folder/tab/argv/task/machine/focus for `space.new`, not mod/props.
- `src/window.rs:2715` always calls `spawn` before constructing the space's first terminal tab.
- `src/window.rs:2762` requires an existing space for `new_mod_tab`; `tab.new {mod}` cannot bootstrap a new space.
- `src/window.rs:3239` only bootstraps a space for a person's terminal new-tab path, not mod tabs.
- Current upstream master has the same command signature and terminal-spawning behavior. Local `tests/fixtures/palette/herdr-0.1.18.d.ts` agrees with this contract.

Source: https://github.com/herdrdev/herdr-app/blob/9a9ae13d998e6ed74c76e8eb13bdeb2e1420f50c/src/window.rs

This is a blocking dependency, not a deferrable design choice. The maintainer must arrange a supported terminal-free new-space API, or explicitly authorize separate upstream work and its delivery scope. No native source or installed files will be changed under this plan. No particular nonexistent API name is assumed.

### Existing sidebar and close behavior

`src/shared/panel-state.js` already projects plugin availability over durable default visibility/view and a session-only hold. Mounted Tabs performs yielded acknowledgement-aware reconciliation, but no-space is not currently an availability constraint and `changePanel` permits null-tab calls. `src/features/tabs/main.js` always builds an interactive toggle when a sidebar plugin is enabled.

`src/ui/close-space.js` already bypasses confirmation for explicit `space.close` on Start-only spaces. Pane-header X passes `pane.close`; its path can return without closing when retention is enabled, or reach last-tab confirmation otherwise. `isStartTab` correctly excludes split Start tabs; reuse that evidence rather than treating every Start mod as an empty space.

## Goals / Non-Goals

**Goals:** Keep preference intent distinct from forced no-space visibility; share creation and close policies across all listed entry points; preserve captured machine-qualified identity across queued host updates.

**Non-Goals:** Native patches/rebuilds, new Core-document writers, throwaway terminals, input injection, new polling loops, existing-session migration, changing ordinary explicit launcher choices, or broad sidebar/Start visual redesign.

## Decisions

### 1. No-space is a temporary availability constraint

Extend the existing sidebar projection so no shown space forces effective `open: false` without saving that forced value as the default or held choice. On an uninitialized store, preserve the unconstrained native choice before issuing hide. Retain view/source and acknowledgement guards. Disable the visible toggle's interaction, pointer/keyboard activation and hover affordance while keeping the existing plugin-off hiding behavior. Guard `changePanel` and the scoped shortcut receiver too, including stale events.

Prefer a Custom-scoped shortcut route to the same policy over repeatedly undoing native shortcut layout toggles: the latter is clickable and can flash. Discover the actual binding and preserve unrelated/personal shortcuts through the existing field-aware ownership pattern. Test preference preservation, delayed snapshots, open/closed restoration, held contexts and both-disabled plugins without adding timers.

### 2. One creation adapter, only after a supported host primitive exists

After the host prerequisite is resolved and plan implementation approved, add a shared adapter using the supported terminal-free creation operation. Route every table entry through it, preserve explicit machine/folder, and initialize a sole `custom-space-start` tab without process launch. The Start page currently needs `props.spaceId`; bind that to the authoritative created space or resolve its own pane membership if the new API cannot supply the generated id in props. Never use the currently focused replacement space as a fallback.

Add Custom-scoped new-space shortcut routing and update private palette routing without opting into legacy native palette patches. Package shared files once through `customization.json`. Worktree creation/opening preserves its folder but stops forwarding implicit startup argv. Existing-space worktree navigation and explicit launcher selections keep their current roles.

Reject spawn-then-replace/kill, `tab.new {mod}` against a nonexistent space, and repurposing the tab-move CAS writer: each violates either the strict zero-process behavior or the documented ownership boundary. The second implementation outcome cannot be ticked until real supported host semantics and targeted tests prove it.

### 3. Reuse the Start-only space-close fast path

Resolve pane/tab/space freshly, then recognize the complete Start-only space before retention/last-work-tab policy. For pane-header X, dispatch captured `space.close {id, confirmed:true}` and no notification. Do not broaden this to Start alongside work, mixed splits, unknown panes or stale target identities. Keep ordinary native/Custom work-close protection intact.

### 4. Outcome-aligned targeted regressions

Extend panel-state and toggle/shortcut VM tests for no-space suspension and restoration. Add creation-route tests that execute actual entry handlers against a synthetic supported host boundary for local/remote plus, rows, menu, picker, palette, shortcut and worktree paths; assert zero terminal/agent/placeholder commands and exact machine/folder propagation. Extend `tests/close-space.test.mjs` for pane-close Start-only spaces across all preference combinations, local/remote, stale targets and mixed work. Retain `tests/space-start.test.mjs` idle-launch and explicit launch coverage. Update only relevant test/docs contracts, not the full suite.

## Risks / Trade-offs

- [No supported terminal-free creation primitive] → Block the creation outcome and obtain a separately authorized host change; do not fabricate capability or quietly weaken the requirement.
- [A forced hidden snapshot overwrites the prior sidebar preference] → Preserve intent before applying suspension; keep native acknowledgement and stale-binding guards.
- [Scoped key routing clobbers personal bindings or affects other layouts] → Use ownership-aware field changes and Custom scope; test conflicts and rollback.
- [Start props cannot know the generated space id] → Bind from authoritative pane membership or a supported creation result; never infer from focus after an await.
- [Start close becomes destructive for mixed tabs] → Require every tab to be proven terminal-free Start using fresh pane membership before bypassing confirmation.

## Migration Plan

No existing space, terminal, native binary or Core document is migrated. Implement only after plan approval and supported host capability resolution; use ordinary guarded customization build/deploy for any later authorized installation. Preserve original scoped key bindings for rollback, and remove only owned bindings when reverting. No app/server is needed for this planning handoff; any later disposable UI proof must stop its processes and place pictures outside the checkout.
