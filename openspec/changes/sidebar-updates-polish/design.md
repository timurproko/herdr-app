# Design

## Context

See `proposal.md` for motivation and the spec deltas for changed contracts.

- Spaces and Agents currently use 32px heading rows. Agents has a 1px top divider and no explicit section-top padding; the last menu-polish change removed its former `pt(U.gap)`. Therefore comparing only row height is insufficient: use the full Custom sidebar's native geometry before choosing the minimal inset correction. Do not blindly undo the last change or move the divider.
- `rolePillButton` in `src/ui/ui.js` currently fixes height at 24px, horizontal padding at 10px and text at 12px. Both `custom-new-menu` and `custom-space-start` consume it. Its retained Tab target, focus reveal, selected-row contrast and propagation guards already have focused tests.
- `pluginUpdateRowState` currently emits `Updating.` for a running batch. The batch controller captures each machine and row through queued/checking/running outcomes, but presentation does not use them.
- `customizationRowState` uses run-scoped verified target/peer facts to say Updating this machine / other machines, optionally with a target SHA. The all-machine worker in `tools/deploy-all.mjs` knows the actual peer during sequential execution; active-peer presentation must come from that execution, not inferred desktop currency or the Settings selector.
- Existing component controllers do not visibly create progress toasts in the inspected paths. Audit the existing native notification path before implementation; update any existing component progress surface, but add none.
- This plan intentionally replaces the lifecycle specification's anonymous running text and Custom target-based running prose. Revision titles, internal target tracking, quiet failure messages and update safety remain unchanged.

## Goals / Non-Goals

**Goals:** minimal shared styling changes, truthful run-scoped progress identity, and before/after proof using actual native renderers with synthetic local/remote facts.

**Non-Goals:** changing profile launches, actual tool updates during tests, update cadence, action labels, retry policy, update ownership, remote installation policy, portable preferences, native code or production runtime files.

## Decisions

### Match the Agents hover box's top and right gaps

The person's clarified rule supersedes matching Spaces' title inset: measure the actual 28px three-dots hover box, and give it equal clear top/right gaps. Exclude the divider's 1px stroke. Expanded right inset derives from `trailingInset(U.control)` (6px); the existing 32px header already centres the button with 2px above it, so add 4px margin before that header. Compact centres the same button on the sidebar width: at 44px the right gap is 8px, so add 6px. Derive compact padding from the actual layout width, including other narrow widths; do not hardcode a 44px rail. Keep the header 32px and button 28px, preserve their centring, and leave Spaces, the divider, trailing columns and row dimensions untouched. Native before/after bounds and hovered screenshots at 100%/130% verify the equation; geometry fixtures also vary width and the shared trailing inset.

### Resize the shared inline action, not each menu

Use a compact 20px height, 6px horizontal padding and 11px text as the initial existing-style values, subject to native fit confirmation. Update all fixed height constraints together in `rolePillButton`; retain current surface, border, radius, hover/focus, opacity, Tab target and event isolation. The + menu, Start and any other consumers then agree without caller flags. Ordinary Settings actions remain 24px.

### Share the approved progress wording with captured execution identity

Source audit: stock App v0.1.18 `defaults/frame/settings/main.js:798` says only `Updating… your terminals keep running.`; its machine action at line 670 says `Updating…`, with the separate copying explanation at line 708. The current upstream Settings has the same forms. App update/window code and Core v0.1.22 machine/update code expose no named remote formatter. The coordinator explicitly approved the person's own pattern: `Updating <component>` locally and `Updating <component> on <machine display name>` remotely. Implement it once in a pure helper rather than claim native reuse. Preserve Settings description punctuation and existing short busy button labels. Public `machines().name` and `hc machine ls`'s `name` are the user's display aliases, not SSH targets.

For plugins, use the batch's captured active row/machine during the full preflight/action/recheck lifecycle. Clear the active target on settlement or retirement and never use the currently selected Settings machine. The visible component is herdr-plugins, not an individual provider/tool.

For Custom, carry only the active execution machine as additional progress metadata through the existing updater status/projection if current receipts do not already expose it. Tie it to the existing run token/owner, clear it outside that operation, and use the captured `hc machine ls` display alias. Retain all target/provenance checks internally; the running status names herdr-custom instead of displaying the former target-SHA prose. Old or incomplete receipts show named component progress without inventing a machine.

Use the same formatter on every existing component progress surface. Audit found no component progress notification/toast in the Settings rows, shared update controllers or updater worker, so there is no corner progress surface to change. Do not add a toast, polling cadence, machine row or independently executing progress controller.

### Native proof uses safe synthetic state

Reuse or narrowly extend the existing opt-in menu/sidebar native runners. Render real production Settings update rows with controlled local/remote running snapshots, not real updates. Record before and after frames for expanded/compact spacing, Start Crew hover/focus, and local/remote component progress. All proof pictures, receipts and disposable app homes go under the crew task folder; every App and Core started for proof must stop in `finally` before reporting.

## Risks / Trade-offs

- Confusing title spacing with hover-box clearance → use the native button bounds and the Agents panel's divider/content boundary. Preserve the earlier equal-title baseline as history, but assert only the clarified top-gap-equals-right-gap rule.
- Custom currently lacks an obvious active-peer display fact → publish narrowly scoped status metadata at the worker's existing sequential peer boundary, retaining locks and unknown-outcome behavior; never infer the peer from a pending list.
- Late receipts or navigation could mislabel the target → require the same current run token and captured execution route; test replacement and obsolete callbacks.
- A smaller inline action could impair keyboard interaction → retain the native Tab/focus/action contract and assert enclosing row and popup geometry separately.
- Native proof tooling requires an installed, provenance-verified Windows App → locate it before implementing proof; report any unavailable binary honestly rather than substitute browser HTML screenshots. No disposable app or server was started while planning.

## Migration Plan

No user-state migration. New progress metadata must be optional and backward-compatible with old receipts. Build only customization packages, validate in isolated homes, and publish through the ordinary topic-branch/draft-PR path. Reverting the focused source changes restores prior presentation without modifying sessions, updater ownership or native files.
