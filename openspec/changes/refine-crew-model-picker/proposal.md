# Proposal

## Why

The Coordinator picker offers two modes where people expect model names. Workers cannot switch models in place, and the remove button crowds the next column.

## What Changes

- Offer only models in the Coordinator picker. A saved **Profile settings** or **Auto · use fallback order** still appears in the closed Model field and stays in effect until explicitly changed.
- Hide **Use** for plain searches with matches, but keep unmatched custom IDs and unlisted qualified IDs even beside partial matches.
- Open the shared **Add model** picker from a tier or numbered rule's Model field. Preselect the current model and require a different choice to replace it. Keep position, effort, floor and a valid account; otherwise use fresh-add account defaults.
- Put one **Edit model** pencil after Effort, matching **Edit rule**, for account, effort and floor edits. Keep × for removal.
- Give Model and Account the same separation as Floor and Effort in wide and narrow tables.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `crew-models`: Coordinator choices, shared picker selection and worker row actions and spacing.

## Impact

Settings model lists and editors, Crew's local draft and choice helpers, Intelligence documentation and focused render tests. No Crew command, saved format, deployment or running-session changes.
