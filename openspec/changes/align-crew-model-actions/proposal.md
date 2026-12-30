# Proposal

## Why

Row numbers take space from model names, and the Edit model pencil pushes the row grip out of line with the card grip. People should find both drag handles at the same right edge.

## What Changes

- Remove the `#` heading, row numbers and their space from every worker list, including On demand and rules. Keep the remaining columns aligned with Coordinator.
- Name models in the below-floor order hint instead of referring to removed row numbers.
- Place Edit model immediately before the rightmost row grip at both wide and narrow widths. Leave Edit rule beside its title.
- Remove bright selection outlines in the shared Add model picker. Keep the subtle background, multi-select checkboxes and keyboard focus feedback.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `crew-models`: Replace the numbered worker column and far-right pencil requirements with a four-field grid and aligned row and card grips. Distinguish picker selection from keyboard focus without outlining selected rows.

## Impact

Only the Crew display data, Intelligence layout and windowless regression tests change. Model order, rule priority, saved settings and drag behavior stay the same.
