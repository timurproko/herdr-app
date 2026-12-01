# Design

## Context

`src/features/agents/main.js` builds Space groups keyed by `sp-<name>` for local agents and `sp-["<machine>","<name>"]` for remote agents, then sorts groups by the first member's machine rank and the lowest Spaces position among members. Fold state is the in-memory `folded` set of group ids; it is not persisted and starts empty (all expanded) whenever the mod loads.

## Decisions

### (a) What is "the same section"

The group key is the displayed heading text exactly as rendered today (`group_name`, after the existing same-machine folder-name resolution), case-sensitive. `a1` and `A1` stay separate, as they do today. Two spaces on different machines that merely share a name are merged intentionally. Two different spaces with the same name on one machine already combine into one group today; that stays, so the rule becomes uniform: one heading per displayed name. Folder resolution stays machine-scoped (a folder path on pc2 is never treated as the same folder as a local one); only the resulting names merge. Reason: the person identifies a section by its visible name, and keying on anything else would reproduce duplicate headings.

### (b) Position of a merged group

Each group's sort key becomes the minimum, over its members, of (machine rank, Spaces position), using the existing machine ranking (this computer first, then remote machines alphabetically) and the existing connected-space projection. A merged group therefore sits where its earliest-ordered member's per-machine group sits today: a name with a local agent stays in the local block; a name only on remote machines stays in the first such machine's block. Pinned stays first; unavailable spaces stay at their machine's tail. Reason: this is the existing ordering rule applied to the merged group, with no new rule.

### (c) Collapse state

The group id becomes `sp-<name>` for every machine, which is exactly today's local id, so local folds keep their key. Fold state is per merged group and survives another machine's agent arriving or leaving because the id does not change. `folded` is in-memory only and resets to all-expanded when the updated mod loads, so there is no persisted per-machine state to migrate: after deploy every merged group starts expanded, which satisfies "if either was expanded, start expanded". No storage is added.

### (d) Unaffected behaviour

Priority mode builds `sec-<rank>` groups in the same loop and is untouched. Selection (`pane.focus`), attention/status badges, row machine labels (derived from each row's own address), the whole-row header toggle and keyboard order (`setAgentOrder` follows the displayed groups) keep working on merged groups. A code search shows nothing else keys on the per-machine group id: only test fixtures reference `sp-` ids, and the native fixtures use local ids that do not change. The Spaces pane is not touched. Pull request 144 (passive chevrons, whole-row toggle) is already on the default branch; this change edits only the group-building and sort lines, not the header, so no conflict is expected.

## Risks

- A remote-only name that later also appears locally moves into the local block when the local agent arrives. This follows rule (b), and the group keeps its fold state because the id is stable.
