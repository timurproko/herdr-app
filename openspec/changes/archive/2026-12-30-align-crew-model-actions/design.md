# Design

## Context

`src/plugins/crew/models.js` supplies a numbered display tuple and five headings. `src/features/settings/model-lists.js` reserves that number’s width and gap in the wide Coordinator inset. Wide rows end in number, grip, pencil; narrow rows split the grip and pencil across lines.

## Goals / Non-Goals

**Goals:** Use one shared four-field layout and one pair of trailing actions for every populated worker card. Keep fresh and cached displays consistent.

**Non-Goals:** No changes to saved positions, numbered rule identities, pagination, dispatch, or drag and keyboard handlers.

## Decisions

- Remove the position from display data and headings rather than hiding it. Update tuple consumers together. Keep the actual list index for commands, focus and drag targets.
- Map the effective sequence to the same provider and model captions displayed in rows. For captions that repeat in the list, include the safe account label, never an address or account reference. Do not change the order calculation.
- Attach the pencil to Model and keep the grip last on the same line. Leave Edit rule beside its title. Remove the provider-login note rather than reserving a blank row; keep the account selector for Claude.
- Use the Default effort and Add model widths for Effort and Floor respectively. Anchor them to the same right edge and grip slot in every card. On wide cards, align Coordinator fields with Model, Account and Effort while allowing for the pencil, Floor and grip. On narrow cards, wrap Account, Effort and Floor together below Model and leave the compact Coordinator layout intact.
- The white border comes from the chosen-row override in `model-editors.js`, not the checkbox or focus ring. Remove that override for all picker callers. Reuse the shared menu highlight and use native focus to tint a reserved leading mark as well as the fill. Hover can replace the fill without hiding the mark or shifting labels. Leave unrelated menus and checkbox borders alone.

## Risks / Trade-offs

- A stale tuple index could shift account, floor or effort values → check distinct values and retained order in the windowless Crew fixture.
- Matching action order alone can hide a leftover spacer → compare row, header and Coordinator widths and gaps, and check the trailing controls on both layouts. Reuse shared controls; if a shared defect surfaces, fix and test it at its source.
