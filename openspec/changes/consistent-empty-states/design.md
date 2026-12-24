# Design

## Context

`emptyState(t,{id,title,icon,loading})` in `src/ui/ui.js` already owns centring, the 24 px icon, the 8 px gap, regular 13 px muted text and trailing-period removal; ten callers use it. Two places do not: the native "No space open" placeholder in the main content (drawn by Herdr, not by a mod, so a mod cannot restyle it) and Spaces, which draws nothing when every machine has no spaces. The stacked-layers icon already ships as `mods/custom-workspace-chrome/layers.svg` (Git's "All scopes").

## Goals / Non-Goals

Goals: one visual language (icon, title, optional hint) in two sizes; the layers icon for space states; a quiet Spaces empty state; shortcuts in the status-bar format; light/dark, narrow sidebar and short sections hold.

Non-goals: changing the right sidebar suspension, Files/Git row feedback, loading/error diagnostics, or native Herdr code.

## Decisions

1. **Component API.** `emptyState(t,{id,title,icon,hint,size='compact'|'roomy',loading})`. `compact`: 20 px icon, 13 px title in `t.muted` medium weight, 12 px hint in `t.dim`, 6 px gaps, 16 px side padding. `roomy`: 32 px icon, 15 px title in `t.foreground` medium weight, 13 px hint in `t.muted`, 12/6 px gaps. Hints keep their final sentence period stripped like titles. The default stays `compact` so existing callers keep their footprint; exact numbers are settled from screenshots and reported. The component sets `overflow_hidden` and lets the hint wrap so short sections and a narrow sidebar clip cleanly instead of overlapping.
2. **Shortcut text.** A hint may carry `{keys}`; the component formats it with `hotkey()` and draws it in the same colour as the status bar's key text, so "ctrl-shift-n" reads like "ctrl-shift-p". The binding is read from the user's keys, falling back to the default.
3. **No space open.** The Custom layout's `main` tab block is wrapped in a stack (`main-stack`: `main` and `main-empty`). `main-empty` is a block rendered by an existing Custom mod drawing the roomy empty state inside the same rounded card (background, border, radius) as a pane. The no-shown-space signal that hides the right sidebar also selects `main-empty`, and selects `main` again when a space is shown. Herdr's own placeholder then never appears in Custom. If stack switching disturbs tab focus or startup in the isolated instance, fall back to leaving the native placeholder and reporting the gap; that fallback is shown in the preview as a mockup and needs a new approval.
4. **Spaces.** One compact block (layers icon, "No spaces yet", hint with the new-space shortcut) below all machine headers, only when no listed machine has a space and none is loading. It fills the leftover height and hides itself when there is less room than the block needs, so the headers stay usable. An expanded machine without spaces keeps its existing "+ New space" row (an action, not a second block). The collapsed rail shows nothing extra.
5. **Agents.** Compact with title "No agent status yet" and hint "Agents appear when they report status"; existing tooltip retained.
6. **Left alone.** Files "No files/No folder" and Git "No … pull requests" are inline row feedback inside lists, top-aligned with rows, and the right sidebar is hidden whenever no space is open; giving them a centred block would fight their list layout. Loading and error lines remain separate states.

## Risks / Trade-offs

- Changing the layout tree can interact with saved layout clicks and `layout-preferences`; the migration keeps the user's sidebar and panel sizes and is covered by a test.
- A stack switch adds one layout command on every no-space transition; it reuses the existing suspension path, so no new polling.

## Preview

Real screenshots from an isolated App/Core home of this copy (never the person's running Herdr), before and after, dark and light, narrow sidebar, plus Spaces with several machines expanded and collapsed, collected in `.artifacts/empty-states/preview.html`. At most two variants where a real choice exists (for Spaces: single block below headers vs. one dim line per machine); the first is implemented.
