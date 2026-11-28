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

### Host boundary and approved interim decision

Reviewed upstream tag `v0.1.18` resolves to commit `9a9ae13d998e6ed74c76e8eb13bdeb2e1420f50c`. Read-only GitHub inspection shows:

- `src/commands.rs:32` accepts name/folder/tab/argv/task/machine/focus for `space.new`, not mod/props.
- `src/window.rs:2715` always calls `spawn` before constructing the space's first terminal tab.
- `src/window.rs:2762` requires an existing space for `new_mod_tab`; `tab.new {mod}` cannot bootstrap a new space.
- `src/window.rs:3239` only bootstraps a space for a person's terminal new-tab path, not mod tabs.
- Current upstream master has the same command signature and terminal-spawning behavior. Local `tests/fixtures/palette/herdr-0.1.18.d.ts` agrees with this contract.

Source: https://github.com/herdrdev/herdr-app/blob/9a9ae13d998e6ed74c76e8eb13bdeb2e1420f50c/src/window.rs

The coordinator approved an interim plain-shell swap after this investigation: isolate it in one function, never launch an agent or configured profile, confirm Start before closing the initial terminal, and retain the plain terminal if the swap fails. Prefer background creation while an existing space is shown; with no space open the native API reveals the shell immediately even with focus false, so zero transient shell frames cannot be guaranteed. Replace this bridge when native mod-only space creation exists. No native source, patches or Core documents will be changed.

Upstream request text (also recorded in the PR): Please extend space.new to accept mod and props for a terminal-free first tab, with machine, folder, name and focus semantics matching ordinary creation. Return the created space/tab/pane identity, permit binding Start to that generated space, and create no terminal or process on local or remote machines. A mod-only tab.new should also be able to bootstrap an empty window. This would remove the temporary plain-shell swap and its unavoidable first-space reveal.

### Existing sidebar and close behavior

`src/shared/panel-state.js` already projects plugin availability over durable default visibility/view and a session-only hold. Mounted Tabs performs yielded acknowledgement-aware reconciliation, but no-space is not currently an availability constraint and `changePanel` permits null-tab calls. `src/features/tabs/main.js` always builds an interactive toggle when a sidebar plugin is enabled.

`src/ui/close-space.js` already bypasses confirmation for explicit `space.close` on Start-only spaces. Pane-header X passes `pane.close`; its path can return without closing when retention is enabled, or reach last-tab confirmation otherwise. `isStartTab` correctly excludes split Start tabs; reuse that evidence rather than treating every Start mod as an empty space.

## Goals / Non-Goals

**Goals:** Keep preference intent distinct from forced no-space visibility; share creation and close policies across all listed entry points; preserve captured machine-qualified identity across queued host updates.

**Non-Goals:** Native patches/rebuilds, new Core-document writers, automatic agents/profiles, input injection, new polling loops, existing-session migration, changing ordinary explicit launcher choices, or broad sidebar/Start visual redesign.

## Decisions

### 1. No-space is a temporary availability constraint

Extend the existing sidebar projection so no shown space forces effective `open: false` without saving that forced value as the default or held choice. On an uninitialized store, preserve the unconstrained native choice before issuing hide. Retain view/source and acknowledgement guards. Disable the visible toggle's interaction, pointer/keyboard activation and hover affordance while keeping the existing plugin-off hiding behavior. Guard `changePanel` and the scoped shortcut receiver too, including stale events.

Prefer a Custom-scoped shortcut route to the same policy over repeatedly undoing native shortcut layout toggles: the latter is clickable and can flash. Discover the actual binding and preserve unrelated/personal shortcuts through the existing field-aware ownership pattern. Test preference preservation, delayed snapshots, open/closed restoration, held contexts and both-disabled plugins without adding timers.

### 2. One isolated interim creation adapter

Use public commands only: capture machine/folder and original selection; create a space with focus false and a unique initial-tab marker plus a fixed plain-shell argv that bypasses profiles; observe its exact marker and machine, then add `custom-space-start` with the authoritative spaceId and focus false. After a later snapshot proves the Start pane exists, select Start and close only the exact original sole-terminal tab with confirmed true. Revalidate membership, pane identity and unchanged initial shell before every destructive step. Await native acknowledgement before revealing the prepared space where possible. Missing acknowledgement, changed identity or failed preparation preserves the shell and does not retry a destructive swap or create another space. Use a bounded ephemeral cross-mod request serviced by mounted Tabs, never persisted/replayed jobs or a new polling loop.

All ordinary routes enqueue through this adapter and Custom-scoped shortcut routing. Private palette routing uses the same adapter without legacy native patches. Worktree create with explicit argv retains its native agent launch; ordinary create/open preserves the worktree folder but uses Start. Existing-space worktree navigation and explicit launcher selections remain unchanged. Package helpers through `customization.json`.

This is the coordinator-authorized exception to the initial no-placeholder plan, not a claim of zero process creation. No configured shell/profile command or agent is inherited. Do not use `tab.new {mod}` against nonexistent spaces or expand the tab-move CAS writer. The future native operation replaces this one isolated adapter.

### 3. Reuse the Start-only space-close fast path

Resolve pane/tab/space freshly, then recognize the complete Start-only space before retention/last-work-tab policy. For pane-header X, dispatch captured `space.close {id, confirmed:true}` and no notification. Do not broaden this to Start alongside work, mixed splits, unknown panes or stale target identities. Keep ordinary native/Custom work-close protection intact.

### 4. Outcome-aligned targeted regressions

Extend panel-state and toggle/shortcut VM tests for no-space suspension and restoration. Add creation-route tests that execute actual entry handlers against a synthetic supported host boundary for local/remote plus, rows, menu, picker, palette, shortcut and worktree paths; assert only the fixed plain-shell bootstrap, safe acknowledged swap/fallback, and exact machine/folder propagation. Extend `tests/close-space.test.mjs` for pane-close Start-only spaces across all preference combinations, local/remote, stale targets and mixed work. Retain `tests/space-start.test.mjs` idle-launch and explicit launch coverage. Update only relevant test/docs contracts, not the full suite.

## Risks / Trade-offs

- [No supported terminal-free creation primitive] → Use only the explicitly approved isolated shell swap, document transient first-space reveal and safe fallback, and record the native replacement request.
- [A forced hidden snapshot overwrites the prior sidebar preference] → Preserve intent before applying suspension; keep native acknowledgement and stale-binding guards.
- [Scoped key routing clobbers personal bindings or affects other layouts] → Use ownership-aware field changes and Custom scope; test conflicts and rollback.
- [Start props cannot know the generated space id] → Bind from authoritative pane membership or a supported creation result; never infer from focus after an await.
- [Start close becomes destructive for mixed tabs] → Require every tab to be proven terminal-free Start using fresh pane membership before bypassing confirmation.

## Migration Plan

No existing space, terminal, native binary or Core document is migrated. Implement the coordinator-approved interim revision; use ordinary guarded customization build/deploy for any later authorized installation. Personal scoped key bindings remain untouched; the key policy's removal mode maps only its exact owned actions back to native panel-toggle/new-space commands when reverting. Targeted synthetic proof needs no app/server; any disposable UI proof must stop its processes and place pictures outside the checkout.
