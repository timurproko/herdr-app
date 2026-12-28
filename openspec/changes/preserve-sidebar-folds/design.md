# Design

## Context

`Spaces.checkNew` calls `syncConnectedSelection` every 250 ms. A change of active space records a pending target. Once that target is a linked child, the observer deletes its parent's fold and saves the deletion. Switching agents inside one space does not trigger this path. Three existing workspace scenarios require this reveal, including when a link arrives late.

## Goals / Non-Goals

Separate navigation from disclosure for every parent, not just Crew coordinators. Keep existing group identities and storage, row styling, native selection, compact presentation and reorder rules. Do not introduce a new preference, indicator or navigation handler.

## Decisions

- Remove the selection observer and its pending state, not just its call for agent clicks. Every navigation route publishes native selection; filtering individual entry points would miss external focus and delayed attachment. Keep the existing lifecycle for attachment, arrival expiry and reorder acknowledgements.
- Keep `visibleRows` and the existing explicit toggles responsible for presentation. Do not copy child selection to a parent. Agents already toggles its independent saved groups only through disclosure controls; cover this without changing its renderer.
- Stop reconnect and inline rename from deleting machine folds. For a rename hidden by a folded ancestor, use the existing native rename prompt for the captured target instead of focusing an invisible inline input. Keep visible-row editing unchanged.

## Risks / Trade-offs

- A selected child can be out of sight by design. Check both the native target and the absence of a selected parent, then explicitly expand to show the selected child.
- Tests that call the removed observer can pass without exercising the real lifecycle if simply deleted. Drive selection changes through the normal refresh and render path, including a late link and a fresh view restored from storage. Update the native interface fixture too.
- Existing saved folds need no migration. A choice the old code already erased cannot be recovered; subsequent explicit folds persist normally.
