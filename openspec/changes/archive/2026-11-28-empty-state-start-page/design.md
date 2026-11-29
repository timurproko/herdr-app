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

The coordinator approved an isolated interim swap and, after review, accepted native startup-profile execution as a documented limitation. Fixed inner argv is not forwarded directly: native agent_argv uses local PowerShell without -NoProfile, POSIX $SHELL -ic (macOS -lic), or remote_shell::launch through the remote login/interactive shell and Windows PowerShell fallback. Outer user profiles run before CMD /d or inner /bin/sh; they can start agents, block or take over, and inner flags cannot undo their effects. The adapter selects no configured agent/Profile launch itself. It closes the captured initial terminal only after Start acknowledgement and unchanged shell identity; failed preparation leaves the terminal and any profile-started work as-is, without retry. Background creation is preferred, but native first-space creation can briefly reveal the terminal even with focus false. Native mod-only creation must replace this bridge. No native source, patches or Core documents are changed.

Upstream request text (also recorded in the PR): Please extend space.new to accept mod and props for a terminal-free first tab, with machine, folder, name and focus semantics matching ordinary creation. Return the created space/tab/pane identity, permit binding Start to that generated space, and create no terminal or process on local or remote machines. The operation must not invoke the user's interactive/login shell or execute startup profiles: current argv creation wraps even fixed inner commands, so profiles may start agents, block or take over before Start preparation. A mod-only tab.new should also be able to bootstrap an empty window. This would remove the temporary swap, startup-profile side effects and unavoidable first-space terminal reveal.

### Existing sidebar and close behavior

`src/shared/panel-state.js` already projects plugin availability over durable default visibility/view and a session-only hold. Mounted Tabs performs yielded acknowledgement-aware reconciliation, but no-space is not currently an availability constraint and `changePanel` permits null-tab calls. `src/features/tabs/main.js` always builds an interactive toggle when a sidebar plugin is enabled.

`src/ui/close-space.js` already bypasses confirmation for explicit `space.close` on Start-only spaces. Pane-header X passes `pane.close`; its path can return without closing when retention is enabled, or reach last-tab confirmation otherwise. `isStartTab` correctly excludes split Start tabs; reuse that evidence rather than treating every Start mod as an empty space.

## Goals / Non-Goals

**Goals:** Keep preference intent distinct from forced no-space visibility; share creation and close policies across all listed entry points; preserve captured machine-qualified identity across queued host updates.

**Non-Goals:** Native patches/rebuilds, new Core-document writers, adapter-selected agent/Profile launches, input injection, new polling loops, existing-session migration, changing ordinary explicit launcher choices, or broad sidebar/Start visual redesign.

## Decisions

### 1. No-space is a temporary availability constraint

Extend the existing sidebar projection so no shown space forces effective `open: false` without saving that forced value as the default or held choice. On an uninitialized store, preserve the unconstrained native choice before issuing hide. Retain view/source and acknowledgement guards. Disable the visible toggle's interaction, pointer/keyboard activation and hover affordance while keeping the existing plugin-off hiding behavior. Guard `changePanel` and the scoped shortcut receiver too, including stale events.

Prefer a Custom-scoped shortcut route to the same policy over repeatedly undoing native shortcut layout toggles: the latter is clickable and can flash. Discover the actual binding and preserve unrelated/personal shortcuts through the existing field-aware ownership pattern. Test preference preservation, delayed snapshots, open/closed restoration, held contexts and both-disabled plugins without adding timers.

### 2. One isolated interim creation adapter

Use public commands only: capture machine/folder and original selection; create a space with focus false and a unique initial-tab marker plus fixed inner shell argv that the host wraps in the user's startup shell; observe its exact marker and machine, then add `custom-space-start` with the authoritative spaceId and focus false. After a later snapshot proves the Start pane exists, select Start and close only the exact original sole-terminal tab with confirmed true. Revalidate membership, pane identity and unchanged initial shell before every destructive step. Await native acknowledgement before revealing the prepared space where possible. Missing acknowledgement, changed identity or failed preparation preserves the terminal and any profile-started work, without retrying a destructive swap or creating another space. Use a bounded ephemeral cross-mod request serviced by mounted Tabs, never persisted/replayed jobs or a new polling loop.

All ordinary routes enqueue through this adapter and Custom-scoped shortcut routing. Private palette routing uses the same adapter without legacy native patches. Worktree create with explicit argv retains its native agent launch; ordinary create/open preserves the worktree folder but uses Start. Existing-space worktree navigation and explicit launcher selections remain unchanged. Package helpers through `customization.json`.

This is the coordinator-authorized exception to the initial no-placeholder plan, not a claim of zero process creation. The adapter selects no configured agent/Profile argv, but native outer shell profiles still execute and may start agents or arbitrary work; this cannot be disabled through the current public creation API. Do not use `tab.new {mod}` against nonexistent spaces or expand the tab-move CAS writer. The future native operation replaces this one isolated adapter.

### 3. Reuse the Start-only space-close fast path

Resolve pane/tab/space freshly, then recognize the complete Start-only space before retention/last-work-tab policy. For pane-header X, dispatch captured `space.close {id, confirmed:true}` and no notification. Do not broaden this to Start alongside work, mixed splits, unknown panes or stale target identities. Keep ordinary native/Custom work-close protection intact. A fresh split Start header captures split membership and dispatches only ordinary pane.close after validating the same Start pane, tab and space; an old sole-Start header still rejects a newly split tab, and a stale split header cannot become space-close if its sibling disappears.

### 4. Outcome-aligned targeted regressions

Extend panel-state and toggle/shortcut VM tests for no-space suspension and restoration. Add creation-route tests that execute actual entry handlers against a synthetic supported host boundary for local/remote plus, rows, menu, picker, palette, shortcut and worktree paths; model the pinned native wrapper, assert a profile sentinel before fixed inner argv, safe acknowledged swap/fallback, and exact machine/folder propagation. A blocked profile with missing Start acknowledgement and a profile that takes over both time out with the terminal/program/output retained and no second attempt, even after lease expiry. Extend `tests/close-space.test.mjs` for pane-close Start-only spaces across all preference combinations, local/remote, stale targets, fresh local/remote split-header pane-only closes and mixed work. Retain `tests/space-start.test.mjs` idle-launch and explicit launch coverage. Update only relevant test/docs contracts, not the full suite.

## Risks / Trade-offs

- [No supported terminal-free creation primitive] → Use the approved isolated swap; explicitly document outer startup profiles and possible first-space reveal. Profile-started agents/work cannot be prevented by fixed inner argv. Failed preparation retains that terminal without replay; the native replacement request must eliminate both limitations.
- [A forced hidden snapshot overwrites the prior sidebar preference] → Preserve intent before applying suspension; keep native acknowledgement and stale-binding guards.
- [Scoped key routing clobbers personal bindings or affects other layouts] → Use ownership-aware field changes and Custom scope; test conflicts and rollback.
- [Start props cannot know the generated space id] → Bind from authoritative pane membership or a supported creation result; never infer from focus after an await.
- [Start close becomes destructive for mixed tabs] → Require every tab to be proven terminal-free Start using fresh pane membership before bypassing confirmation.

## Migration Plan

No existing space, terminal, native binary or Core document is migrated. Implement the coordinator-approved interim revision; use ordinary guarded customization build/deploy for any later authorized installation. Personal scoped key bindings remain untouched; the key policy's removal mode maps only its exact owned actions back to native panel-toggle/new-space commands when reverting. Targeted synthetic proof needs no app/server; any disposable UI proof must stop its processes and place pictures outside the checkout.
