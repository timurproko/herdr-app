# Proposal

## Why

The Coordinator picker offers two modes where people expect model names. Workers cannot add several models across searches or switch a model in place, and the remove button crowds the next column.

## What Changes

- Offer only models in the Coordinator picker. A saved **Profile settings** or **Auto · use fallback order** still appears in the closed Model field and stays in effect until explicitly changed.
- Reverse the earlier custom-ID decision: search only the eligible Crew catalog, grouped by provider. Never offer typed text as a choice. Keep existing unlisted models visible and editable in settings.
- Let **+ Add model** collect multiple checks across searches. Show **Accept (N)** and pin otherwise hidden checks above the results for review and removal. Append new models in check order in one draft edit, skipping those already in that tier or rule.
- Open the shared **Add model** picker from a tier or numbered rule's Model field. Preselect the current model if listed and require a different choice to replace it. Keep position, supported effort (otherwise Auto), floor and a valid account; otherwise use fresh-add account defaults.
- Put one **Edit model** pencil after Effort, matching **Edit rule**, for account, effort and floor edits. Keep × for removal.
- Give Model and Account the same separation as Floor and Effort in wide and narrow tables.
- After a successful Apply and reread, dismiss the draft footer without a success message under Coordinator. Keep failures and conflicts visible.
- Show a known Codex email local part or Copilot GitHub login from existing machine-local Usage results. Keep Provider login for unknown identities and Auto for Claude Auto.
- Place Edit rule beside the rule title. Its footer puts red-text secondary Delete on the left when permitted, secondary Cancel and primary Apply on the right.

- Frame Coordinator fields and Fallback order in the same card as a worker tier, below the plain Coordinator heading.

- Paint read-only Intelligence cards immediately from session data or placeholders. Shorten fresh reads by reusing the home probe's inspection and overlapping independent requests, without refreshing discovery.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `crew-models`: Coordinator choices, shared picker selection and worker row actions, spacing and Apply feedback.

## Impact

Settings model lists and editors, a passive Usage label lookup, Crew's local draft and choice helpers, Intelligence documentation and focused render tests. No Crew command, saved format, deployment or running-session changes.
