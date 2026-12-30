# Design

## Context

`src/plugins/crew/models.js` supplies a numbered display tuple and five headings. `src/features/settings/model-lists.js` reserves that number’s width and gap in the wide Coordinator inset. Wide rows end in number, grip, pencil; narrow rows split the grip and pencil across lines.

## Goals / Non-Goals

**Goals:** Use one shared four-field layout and one pair of trailing actions for every populated worker card. Keep fresh and cached displays consistent.

**Non-Goals:** No changes to saved positions, numbered rule identities, pagination, dispatch, or drag and keyboard handlers.

## Decisions

- Remove the position from display data and headings rather than hiding it. Update tuple consumers together. Keep the actual list index for commands, focus and drag targets.
- Map the existing effective sequence to the same provider and model captions displayed in rows. This changes only the below-floor hint, not how the order is calculated.
- Remove the number width and gap from the table and Coordinator. Reserve only the two existing inset control widths and their gaps after Effort on wide cards. Let Model absorb the released width.
- Append the existing pencil and grip in that order on the Model line, after Effort when wide. When narrow, wrap only Account, Floor and Effort below. Keeping the grip on the first line avoids squeezing those fields and aligns it with the trailing header grip without offsets. Leave the rule header alone.
- The white border comes from the chosen-row override in `model-editors.js`, not the checkbox or focus ring. Remove that override for all picker callers. Reuse the shared menu highlight and apply a subtle theme-based fill on native focus so keyboard users can distinguish the focused row among several checks. Leave unrelated menus and checkbox borders alone.

## Risks / Trade-offs

- A stale tuple index could shift account, floor or effort values → check distinct values and retained order in the windowless Crew fixture.
- Matching action order alone can hide a leftover spacer → compare row, header and Coordinator widths and gaps, and check the trailing controls on both layouts. Reuse shared controls; if a shared defect surfaces, fix and test it at its source.
