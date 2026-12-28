# Proposal

## Why

Crew now exposes a versioned desktop contract for model selection. People need to see what the selected machine actually uses, edit the next coordinator start and future worker choices, and know when another editor has changed the same settings.

## What Changes

- Add Models under Settings → Plugins → Crew, using the approved Coordinator and Worker models layout and the existing Settings controls. Load the selected home only on entry; show one update line for unsupported Crew.
- Show the saved coordinator preference, ordered backups, running facts and next start separately. Require a specific saved Claude account for each coordinator choice, while keeping Auto for workers.
- Edit ordered worker lists, effort, floors, rules and scoped overrides locally. Use catalog labels and attributable quota only. Hand account help to Usage.
- Preview typed changes before revision-checked Apply. Keep Discard local, distinguish reset from backup restore, and reload on conflicts without replaying writes.
- Route explicit Start Crew actions through the displayed managed choice when configured, retaining literal profile launch for legacy homes and ordinary profiles. Saving never starts or switches a session.

## Capabilities

### New Capabilities

- `crew-models`: Machine-scoped model settings, draft editing, safe publication and recovery through Crew's v1 contract.

### Modified Capabilities

- `workspace-experience`: Narrow the literal profile launch requirement only for explicit managed Start Crew actions, which must use Crew's fixed launcher instead of profile arguments.

## Impact

Crew plugin declarations and command adapters, the shared Settings subpage renderer and kit, the existing role launch path, focused tests and user/developer documentation. Crew remains the only policy writer. No new daemon, preference sync, native patch, account store or background panel work.
