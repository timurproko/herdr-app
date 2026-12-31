# Proposal

## Why

Today a person has to enable a profile and find its Start Crew button even though Crew, not that profile, chooses the actual CLI for a managed launch. Make Coordinator a single action and let people choose the CLI alongside the model in Intelligence.

## What Changes

- Put a one-line Coordinator row above Terminal in + and Start, with an outline robot and a focused C shortcut. Hide it when Crew is off. Ordinary profile visibility, order and number keys no longer depend on Crew roles.
- Add Profile last in the Coordinator card. List every detected CLI once for the selected machine, even if hidden in + or not yet supported by Crew. Distinguish installation from model compatibility and save the exact harness only on Apply.
- Read Crew's separate coordinator catalog for Codex, OpenCode, Copilot and existing routes, falling back to the prior managed catalog on older Crew. Keep worker choices unchanged and explain unsupported selections.
- Open the same Intelligence page from the sidebar and from the former Profiles slot in Plugins → Crew. Remove the Crew profiles page, its add link and the plugin's Claude account selector.
- Launch a new conversation on the active space's machine from a guarded request. Show the choice, confirm Auto, saved backups or changes, and open Intelligence for repair when no usable choice remains.
- **BREAKING**: Retire profile-based Crew starts. Missing setup, legacy policy and incompatible tools require setup or update, not literal profile arguments or an implicit worker login. Preserve stored legacy data for rollback.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `crew-models`: Two routes into Intelligence, four aligned Coordinator fields, installed CLI choices and revision-bound harness selection independent of worker routing.
- `workspace-experience`: Dedicated Coordinator action and guarded launch instead of inline profile actions, with explicit confirmation and repair behavior.

## Impact

Changes the private new-menu, space-start, Settings and Tabs features, shared profile and UI helpers, Crew plugin and model adapters, related packaging, guidance and windowless fixtures. Crew remains the authority for supported harnesses, account eligibility, ownership and final admission. Adding CLI implementations to Crew is separate work; no native Herdr changes, installation, worker policy migration or new preference store are needed.
