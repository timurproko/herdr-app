# Design

## Context

See proposal.md for motivation. `shared/space-preferences.js` currently normalizes `confirmLastTab: false`, `closeOnLastTab: true` and `connectFleetToCoordinator: false`. Settings changes are visible across mods through native persisted shared state. The portable exporter accepts the version-1 object and allowlists those booleans. This is a customization-owned namespace, not a Core setting. One desktop choice governs its local and remote spaces; the source does not automatically sync it between independent desktops, but exported snapshots can carry it to other installations.

All ordinary UI creation routes now enter `requestSpaceStart`: sidebar local/remote plus and rows, new-menu, workspace menu, picker, palette, shortcut, and ordinary worktree creation/opening. The Tabs receiver owns transient delivery and the guarded shell-to-Start swap. Before commit `6af7515` (Start creation, PR 123), sidebar/new-menu used `run('space.new', {machine})`; worktrees passed folder/machine and only explicit launches supplied tab/argv. Native creation without bootstrap argv is the historical terminal path.

`space-lifecycle.js` and `ui/close-space.js` read the old close boolean. The Agents context menu resolves pane-backed Close to `pane.close`, passing through `closeWithConfirmation`; its no-pane `terminal.kill` fallback remains native. Picker, palette, tab/pane controls and shortcut routing share that helper. The confirmation dialog captures a tab ID for retention and a space ID for auto-close. Tab moves deliberately prepare Start independently of the ordinary preference.

## Goals / Non-Goals

**Goals:** One inverted user-facing setting, historical native terminal creation when OFF, unchanged last-tab behavior for existing values, compatibility across mod copies and saved snapshots, and consistent local/remote target capture.

**Non-Goals:** A second setting, a new schema requiring coordinated upgrades, native mod-only creation, suppressing the user's shell startup profiles, changing explicit Profile/agent launches, deploying the app, or altering automatic Firstmate-space and tab-move policies.

## Decisions

### 1. Semantic migration at the preference boundary, stable wire format

Expose a normalized `showStartPage` boolean as the inverse of `closeOnLastTab`, with false when absent. Accept setting updates in the new positive vocabulary, then serialize `closeOnLastTab: !showStartPage` in the same version-1 object. Do not persist a second independently mutable positive field. Existing lifecycle/close readers can retain the legacy normalized inverse where that reduces unnecessary churn; derive both from the same authoritative stored bit.

Mapping: old true -> new OFF, old false -> new ON, absent -> new OFF. Reading old data requires no destructive startup write. The next explicit save uses the existing allowlisted wire field, so export/import, older customization copies and shared readers still understand it. Keep fleet/confirmation fields and fleet generation behavior unchanged.

Rejected: rename the stored field outright (breaks older readers and snapshot validation); dual-write positive and negative stored fields (stale copies can disagree); invert the meaning of the existing stored bit (reverses last-tab behavior).

Settings title and accessibility label become **Show Start page in empty spaces**. Description, verbatim: **New spaces open on a Start page with a Terminal row and your exposed profiles, and a space stays in the sidebar when its last tab closes. Turn off to open a terminal straight away and close the space with its last tab.**

### 2. Choose creation behavior once at the shared user-action boundary

Resolve the preference synchronously in `requestSpaceStart`. OFF dispatches one native `space.new` with the captured machine/folder and no bootstrap `argv`, token tab name, temporary fixed shell, platform probes, swap or initial-tab close. It keeps existing ready-machine validation and short refusal handling, but does not depend on the Start receiver heartbeat or its queue. Native default terminal behavior is the pre-Start contract; do not substitute a configured Profile or hardcode another shell.

ON preserves the existing bounded cross-mod Start adapter, duplicate admission, captured route, acknowledgements and uncertain-outcome protections. The choice is fixed for that creation intent; changing the preference while an ON swap is in flight does not turn its cleanup into a different operation. Lifecycle protections still cover the active swap and subsequently reconcile current policy. An OFF creation issues no replayable work.

Rejected: invoke the temporary fixed-shell adapter in OFF and skip only the last close (does not restore native launch behavior and unnecessarily depends on probing); duplicate setting checks across individual menus (inconsistent entry points).

All consumers already route through this boundary; add package mappings for its new shared preference dependency where needed. Explicit worktree argv launches continue bypassing ordinary creation; existing-space selection remains selection only.

### 3. Preserve close semantics through one inverse policy

Keep confirmation independent and default off. Cover final work-tab closure with confirmation both off/on, process exit, non-last tabs and splits, captured stale targets, silent sole-Start close, automatic `fm-` spaces and move-specific retention. If compatibility keeps legacy internal readers, document that their names are wire/policy aliases, not a second user setting. Do not change confirmed native operations or terminal.kill fallback behavior.

Turning the switch OFF removes only terminal-free Start tabs beside work, as current auto-close does. It does not kill processes or immediately close already-empty Start spaces. Turning it ON prepares connected eligible work spaces through existing lifecycle behavior.

## Risks / Trade-offs

- [Default users now get a terminal rather than Start on new space] -> This is the explicitly requested default-equivalent policy: preserve today's default last-tab auto-close, making the new switch OFF.
- [Legacy negative wire name remains] -> Explain inverse serialization in docs and test mapping plus round trips; never store two competing bits.
- [ON adapter still runs outer startup profiles and can reveal a transient first terminal] -> Preserve its documented host limitation and failure safeguards; no native changes.
- [A raw native/CLI or another layout creates a space] -> Native actions outside Custom remain outside this UI interception; current retention observation limits remain documented.
- [Older customization installations still always create Start] -> Stable wire storage preserves their close behavior, but the new creation policy requires updated source on that desktop.

## Migration Plan

1. Add positive normalized preference and inverse writer, retaining version-1 on-disk keys and strict snapshot allowlisting.
2. Bind Settings to the positive value and branch ordinary creation through the native OFF path or unchanged ON adapter.
3. Refresh focused fixture expectations and docs; no live shared.json rewrite, Core migration or deployment is part of this task.
4. Rollback restores old source without rewriting preferences: old readers see the same close behavior. New-space landing returns to the older always-Start behavior.

## Targeted Validation Plan

Run only relevant fixture files, not npm test: `node --experimental-vm-modules tests/spaces-settings.test.mjs`, `tests/space-start.test.mjs`, `tests/spaces-startup.test.mjs`, `tests/space-creation.test.mjs`, `tests/space-creation-dispatch.test.mjs`, `tests/space-creation-routes.test.mjs`, `tests/close-space.test.mjs`, `tests/fleet-preferences.test.mjs`, `tests/fleet-toggle-live.test.mjs`, and `tests/regression/preferences.test.mjs` as affected. Include targeted tab-move coverage only if its policy reader is changed. Add ON/OFF and old-value/absent cases rather than deleting existing ON swap/failure cases. Validate the OpenSpec delta using the pinned delivery wrapper. No disposable app or server is needed for planning or fixture tests.
