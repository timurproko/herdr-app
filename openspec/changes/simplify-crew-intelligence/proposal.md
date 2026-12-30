# Proposal

## Why

Crew’s settings page covers coordinator and worker choices, not just models. Calling it Intelligence and removing routine status text makes the settings and problems that need attention easier to find.

## What Changes

- Rename the Crew card entry and its accessible name to Intelligence, the page to Crew Intelligence, and update directions to the page. Keep the existing `models` identity and saved settings.
- Remove the Coordinator header’s Next start tag and How it works link, along with its unused dialog and copy.
- Remove the running status row, live dot and routine next-start summaries. Keep draft reminders, skipped reasons and remedies for blocked choices.
- Hide the Agent column in worker lists without changing the agent used for editing or dispatch.
- Left-align account values with the Account heading.
- Remove the worker hint row and How Crew picks dialog without leaving an empty gap.
- Match the Plugins page’s content insets on both sides, including at narrow widths.
- Remove the Quota left column and its Next marker without changing quota reads, floor controls or effective ordering.
- Give overflowing Add model lists a visible Settings scrollbar and keep wheel input inside the open modal so the page behind it stays put.
- Put Not in use in the same card and heading layout as the worker tiers.
- Show On demand, Hard, Normal and Simple in that order, with Not in use last. Keep navigation in sync without changing policy order.
- Remove Add rule without disturbing existing numbered rules or their editing controls.
- Open one searchable Add model dialog from worker tiers and the coordinator, retaining coordinator-specific modes and account checks.
- Label the coordinator field Model, including its accessible name.

- Remove Original setup and its conversion and restore dialogs, leaving stored backups and receipts untouched.
- Remove Accounts, Overrides and Jump to and their exclusive dialogs. Retain the saved accounts and overrides used by Crew.
- Show only the header row for empty tiers, retaining Add model and drop support.

- Match all three coordinator fields to the compact worker Effort select and retain labels above them.

- Name the worker section Workers visually and for assistive technology.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `crew-models`: change the navigation name, coordinator feedback and worker list presentation in Settings.

## Impact

Crew’s plugin declaration, presentation data and launch guidance, the shared Plugins layout, model-list renderer and dialog, navigation and model fixtures, and user documentation. Settings retains editing and deletion of existing rules but removes rule creation. No change to the Crew command contract, stored overrides, launch decisions or dispatch.
