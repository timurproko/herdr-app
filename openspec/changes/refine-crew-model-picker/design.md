# Design

## Context

`model-editors.js` inserts two mode rows above Coordinator results. Crew already derives the correct closed-field captions independently in `models.js`. The shared picker has a fixed **Add model** title. In `model-lists.js`, Model, Account and Floor currently open the same row editor. Narrow tables wrap the latter fields onto a second line.

## Goals / Non-Goals

Keep selection local until Accept and all changes local until Apply. Reuse the current picker, modal, row and icon controls. Do not migrate settings, change launch or fallback semantics, alter drag behavior or introduce a second search or account policy.

## Decisions

- Remove mode results and their acceptance paths, not the underlying modes. Keep **Profile settings** and **Auto · use fallback order** as the respective field captions. Never initialize a concrete choice from the first result.
- Decide whether to show **Use** once in the shared picker, using the full filtered result count before paging. Require nonempty text that is not an exact catalog ID and either no matches or a slash. Keep the existing catalog-wide exact-ID check even when Coordinator eligibility filters out the matching entry. Visibility never replaces custom ID validation.
- Only tier and rule **+ Add model** enable multi-select. Use Settings' `Checkbox` and a single toggle path for row, checkbox and Space. Keep arrow focus separate from an insertion-ordered map of checked provider/model keys in the dialog. Search and paging reset the visible results, not the map. Show **Accept (N)** and pin checked choices missing from the current page above its results, in check order, inside the existing scroll area. This lets people uncheck hidden choices without duplicating matching rows or shrinking the viewport with a separate chip tray. Pinned checks do not count as search matches. Keep focus on the intended model when rows change.
- Enter and Accept use the same nonempty check set. Resolve all choices, including custom IDs, before changing a copy of the captured list. Skip provider/model pairs already present or already appended, regardless of runner or account; never merge existing rows. Append in check order using fresh defaults (Auto inherits list effort, no floor). Save and project once, not once per selection. All duplicates produce no edit; invalid input leaves the list untouched for correction. Apply remains the only publication path.
- Pass the original group, row index and current choice into the same picker used by **+ Add model**. Keep the generic title. Show the selected model once at the top on open, pulling it forward rather than expanding every page. For an unlisted or suppressed saved ID show a current-only selection, not a new catalog entry. Use Crew's provider/model key, not the caption, runner or result index, to compare choices, including resolved custom IDs. Share the changed-selection guard between Accept and Enter and recheck the captured draft before editing.
- Resolve replacements through the same Crew choice and `workerModel` path as adds. Use the existing indexed `edit` operation and duplicate check rather than remove then append. Preserve effort and floor exactly, including Auto, zero and no floor. Carry a saved reference only when valid for the chosen account-capable model; otherwise keep the fresh row's empty reference (worker Auto or provider login). Do not carry stale model-specific bindings to a different model.
- Make Model a drag-guarded picker trigger; keep × independent. Use the rule header's `icon` with `pencil` and the existing `editRow` dialog once after Effort. Account and Floor become display cells, not competing editor triggers. Reserve the same trailing button width in wide headers and align the pencil at the end of the narrow controls line.
- Share one table gap across headings, rows and wrapped controls instead of padding Account. Constrain the flexible chip so its × fits inside its boundary. Use the same gap between the model and controls lines when wrapped. Preserve existing label alignment and label-to-control spacing.
- Suppress only the confirmed success notice in Crew's `publish`, not the shared notice renderer. A boolean `changed` (including false) still requires the authoritative reread. The clean draft removes the footer. Preserve all error, stale-revision, unknown-write and failed-reread messages.
- Let Usage expose only safe account captions through the existing plugin boundary. Use `reportFresh` and the selected machine's current reports, never a selected display tab, another machine or historical pins. Use just the local part of an unambiguous Codex email or the GitHub login for Copilot (not an invented email). Ambiguous, disabled, stale or missing sources keep Provider login. No collection, writes, account binding, or changes to Claude Auto or Coordinator captions.
- Group the rule title and its existing pencil before a flexible spacer. The shared modal footer accepts arbitrary children: use a spacer after the last rule's secondary Delete with destructive text, before secondary Cancel and primary Apply. Keep the existing confirmation and draft-only semantics.

- Reuse the tier `card` container for Coordinator content only, keeping both plain section headings as page-level siblings with the same stack gap.

## Risks / Trade-offs

- Stale callbacks or a drag ending over Model could edit the wrong row. Exercise cancellation, changed content, reordered cards, row dragging, duplicate rejection and keyboard acceptance through the production page and modal together.
- Reusing attached GPUI elements can break deferred rendering. Construct fresh elements per slot and exercise repeated renders at both widths with the strict single-use harness in `tests/crew-models.test.mjs`.
- Render-tree checks cannot establish native pixels. Provide a windowless screenshot preview using synthetic data, including wide and narrow rows, picker states and Edit model. Embed the supplied zoom snippet before `</body>`. No visible app, terminal or browser, deployment or live home access.
