# Design

## Context

The Crew plugin supplies the page labels and display rows. Settings renders these with shared controls. The current `crew-models` spec explicitly calls for the old page name, running facts, next choice and both help entry points, so this change revises those requirements before implementation.

## Goals / Non-Goals

Keep one settings page, its navigation state and its stored choices. No new layout engine, migration, command changes, changes to Start Crew confirmations or changes to dispatch.

## Decisions

- Use `label: 'Intelligence'` and `title: 'Crew Intelligence'` in the existing declaration. Preserve `models`, element IDs and the Plugins back destination. Update launch messages that direct people to the page, not internal keys. Use one Workers string for the section heading and accessible name.
- Remove the two obsolete link targets and their text rather than hiding buttons. Keep the existing worker toolbar as one scroll child and preserve per-list warnings and reordering.
- Drop the running display fields and dot, not the underlying coordinator inspection. Make the fallback message optional: pending edits take priority; otherwise omit routine managed and legacy summaries and keep blocked guidance. Render no blank description when absent.
- Remove the display-only harness cell and its width together with the Agent heading. Update account, floor, effort and quota lookups together. Use the original profile for agent-dependent edits and dispatch, never the projected cells.
- The generic button centers its child and the small variant adds horizontal padding. Use shared table text-cell styling to align account text at the header’s leading edge rather than nudging it or changing unrelated buttons. Keep click targets and truncation.
- Plugins adds a page inset beyond `dialogScrollBody`; the model page currently uses that helper on the scrolling element itself. Share the Plugins content inset across both paths, including the scrollbar gutter, without hard-coding screenshot pixels. Keep the native scroll handle and list children addressable by index until Jump to is retired.
- In a separate final table change, remove the Quota left heading, width and status cell, including its Next marker. Keep quota evidence and effective ordering independent of this presentation. Recheck the five remaining columns and compact tools row.
- The shared model editor body uses bare vertical overflow and its overlay only stops mouse presses. Reuse the Settings scroll frame, inner content and visible scrollbar bound to the dialog body, independent of the page handle. Let native list scrolling consume the wheel first, then contain remaining events at the modal boundary, including the backdrop and list limits. Apply this to the shared editor rather than building a picker-specific scroller.

- Reuse the tier card and heading row for Not in use, including its hint, chips and paging. Keep scope actions outside the card.
- Order the displayed groups once so Jump to, drag targets and keyboard destinations agree. Retain numbered rules with Normal in their existing relative order and leave Not in use last. Keep stable list keys and the default Normal destination for unused picks; do not reorder policy data.

- Remove the Add rule action and creation-only editor and draft branches. Leave existing rule edits, last-rule removal, serialization and dispatch intact.

- Route the coordinator control into the same Add model dialog as tiers. Pass the caller context through search and custom entry; coordinator choices update the draft launch preference, not a worker list. Keep Auto, Profile settings, supported catalog filtering, provider/model separation and explicit Claude account selection. Reuse the field description for the Model accessible name.

- Retire the exclusive Original setup, account details and override dialogs and Jump to after the ordering change. Keep revision-guarded Apply and Reset, normal account selectors, passive catalog evidence and existing overrides. Never issue cleanup writes for removed UI.
- Use the existing empty drop destination on the tier header/card instead of a filler row. Keep rule-specific editing guidance separate.

- Use the existing compact select variant for all three coordinator triggers, including the trigger that opens the shared picker instead of a popup.

## Risks / Trade-offs

- Removing summaries could hide actionable guidance. Exercise blocked, pending, usable and legacy plans independently and retain skipped reasons.
- Shifting display cells could bind a value to the wrong field. Check representative rows and editor round trips at wide and narrow widths.
- Less horizontal room can crowd controls. Compare rendered structure and logical insets with Plugins in windowless fixtures, including narrow mode and scroll retention. These checks do not prove native pixel rendering.
- Blocking wheel events too early could also disable list scrolling. Exercise a long catalog with the windowless harness, checking scrollbar targeting, event containment and the retained page offset after closing. Native wheel routing is not directly observable in this fixture.
