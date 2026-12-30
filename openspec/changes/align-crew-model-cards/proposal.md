# Proposal

## Why

In Settings → Intelligence, worker model names touch the border and the wide Model column starts well to the right of Fallback order. Font-dependent symbols make tier headings uneven, and opening the page inserts a temporary status row while the header Refresh icon stays still.

## What Changes

- Give compact model and account controls and Add model the same horizontal padding as Effort, keeping plain account labels aligned with their heading.
- Start Model labels and fields at the card’s left content edge, under the leading header marks, not the title text. Move row numbers and grips out of the leading columns without losing either action or position information.
- Match Hard’s signal bars with flat, theme-tinted marks before titles for On demand, Creative, every numbered rule and Not in use. Share the header divider and spacing with Not in use. Show its count as a separate muted label, such as “1 model” or “9 models”, without a dot.
- Give Creative work and each numbered rule its own draggable card and trailing grip. Save placement per machine independently of Normal, keeping rules in number order so display moves never change dispatch.
- Replace the temporary Refreshing row with rotation of the existing Settings Refresh icon. Keep the immediate, disabled first paint and prevent duplicate reads.
- Remove “Apply to update the next start.” without a placeholder. Keep Apply and Discard, validation and actionable blocked-choice messages.
- Leave only Model, Account and Effort in the Coordinator card. Remove the Fallback order row, summary, pencil and dialog. Validate only the visible choice. Preserve saved Auto and backups unless Crew rejects a launch preview for unusable Claude accounts; try omitting Claude Auto first, then missing accounts only on continued refusal.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `crew-models`: Revise refresh and draft feedback, Coordinator alignment and removal of fallback editing, worker column order, control padding, header marks and independent rule-card placement.

## Impact

Settings model lists, fallback editor and header, shared Settings control sizing, Crew’s display columns and per-machine card order, shared card drag targets, packaged icons and focused windowless UI fixtures. No new Crew commands, routing changes, account management or native host changes.
