# Proposal

## Why

Crew Intelligence is buried in Plugins, inconsistent spacing makes it hard to scan and the fixed card order prevents people from putting frequently used tiers first. The Add model picker can clip its title and actions, obscures where models are used and acts on a click before the person can confirm.

## What Changes

- Present Coordinator and Workers as peer headings. Remove the Coordinator card and icon, keeping its controls, fallback order and feedback in place.
- Match the gap below worker column labels to the existing Coordinator label-to-control gap. Use the same spacing from the Not in use hint to its first line of chips; it has no table columns.
- Let people drag On demand, Hard, Normal, Simple and Not in use like Usage cards. Remember the display order per machine, keep numbered rules with Normal and leave every model in its original tier.
- Fit the shared Add model dialog inside Settings, keep its actions visible and separate selection from acceptance for both callers. Show provider, readable name and current use, hide duplicate aliases, and offer custom IDs beneath results even for partial matches.
- Use one provider and model label everywhere a person chooses a model, including fallback choices. Collapse runner variants into one choice without changing dispatch configuration.
- Show unused models as compact wrapping pills. Keep click-to-add, drag-to-tier and removal from a tier.
- Move Intelligence to the Settings sidebar after Usage with the Lucide brain icon. Hide it when the Crew plugin is absent or disabled. Remove the Crew card link and Plugins back action.
- Remove the descriptions beside tier and rule titles without removing the titles or controls.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `crew-models`: Move the page to Settings → Intelligence, replace the required Coordinator card with a plain section, specify consistent spacing, make the current worker order the default for a personal display preference and revise the shared picker, model choices and unused chips.

## Impact

Settings and Usage share the card drag and grip. Crew stores only ordered tier keys as a display preference. Update Settings navigation, icon packaging, the shared picker, model presentation, focused tests and documentation; no new dependencies, Crew commands, policy writes, dispatch changes or changes to how Edit order opens or reorders backups.
