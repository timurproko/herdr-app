# Design

## Context

`emptyState(t,{id,title,icon,loading})` in `src/ui/ui.js` already owns centring, the 24 px icon, the 8 px gap, regular 13 px muted text and trailing-period removal; ten callers use it. Two places do not: the native "No space open" placeholder in the main content (drawn by Herdr, not by a mod, so a mod cannot restyle it) and Spaces, which draws nothing when every machine has no spaces. The stacked-layers icon already ships as `mods/custom-workspace-chrome/layers.svg` (Git's "All scopes").

## Goals / Non-Goals

Goals: one visual language (icon, title, optional hint) in two sizes; the layers icon for space states; a quiet Spaces empty state; shortcuts in the status-bar format; light/dark, narrow sidebar and short sections hold.

Non-goals: changing the right sidebar suspension, Files/Git row feedback, loading/error diagnostics, or native Herdr code.

## Decisions

1. **Component API.** `emptyState(t,{id,title,icon,hint,size='compact'|'roomy',loading})`. Both sizes share colours and weights: icon `t.dim`, title `t.muted` medium, hint `t.dim` regular. `compact`: 24 px icon, 13 px title, 12 px hint, 8/2 px gaps, 16 px side inset (the existing footprint, so current callers keep their size). `roomy`: 32 px icon, 15 px title, 13 px hint, 12/4 px gaps, 24 px inset. Titles and hints lose a final period. The component clips (`overflow_hidden`) and wraps, so short sections and a narrow sidebar never paint over neighbours.
2. **Shortcut text.** `shortcutHint(keys, action)` formats the binding with `hotkey()`, so "ctrl-shift-n" reads like the status bar's "ctrl-shift-p". The key is Custom's routed new-space binding, else Herdr's `space.new`; with no binding there is no hint rather than a wrong one.
3. **No space open.** The Custom layout's tab block `main` sits in a stack `main-stack` beside `main-empty`, a block of the existing `custom-workspace-chrome` mod (`props.empty`) drawing the roomy state inside a pane-like card. `src/shared/content-empty.js` projects the wanted child: `main` whenever a space is shown; `main-empty` only once this computer's layout is read (no flash at startup). Tabs and the empty block both run it; the `layout.select` runs after a yield, never inside render, with one pending select per change and a retry after 1.5 s. Personal layout overrides recorded on the block's former place continue into `main` (`tools/layout-preferences.mjs`). An isolated App/Core run confirmed a new space takes the main area and the keyboard and closing it returns the empty block.
4. **Spaces.** One compact block (layers icon, "No spaces yet", no hint: the content area beside it already shows the shortcut) after all machine headers, at the 112 px height Agents uses. It is shown only when the empty answer is known: no spaces at all, this computer's layout read, the machine list answered, and every remote machine connected, read and not being reconnected. Inside the scrolling list it scrolls rather than overlapping in a short section. An expanded machine without spaces keeps its "+ New space" row. The collapsed rail shows nothing extra.
5. **Agents.** Compact, title "No agents yet" (matching "No spaces yet"), icon and title only; existing tooltip retained. No sidebar empty state carries a hint.
6. **Left alone.** Files "No files/No folder" and Git "No … pull requests" are inline row feedback inside lists, top-aligned with rows, and the right sidebar is hidden whenever no space is open; giving them a centred block would fight their list layout. Loading and error lines remain separate states.

## Risks / Trade-offs

- Changing the layout tree can interact with saved layout clicks and `layout-preferences`; overrides on the moved block are migrated and covered by `tests/deployment.test.mjs`. A personal layout without `main-stack` is never driven.
- A stack switch adds one layout command on every no-space transition; it reuses the existing suspension path, so no new polling.

## Preview

Real screenshots from an isolated App/Core home of this copy (never the person's running Herdr), before and after, dark and light, narrow sidebar, plus Spaces with several machines expanded and collapsed, collected in `.artifacts/empty-states/preview.html`. Spaces with several machines uses the real renderer with synthetic machine data (labelled).
