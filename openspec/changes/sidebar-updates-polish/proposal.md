# Proposal

## Why

Agents' divider-to-heading rhythm, oversized inline Start Crew actions and anonymous component-update progress make otherwise related UI surfaces inconsistent. Correct these three details without changing launches, update execution or native session behavior.

## What Changes

- Match Agents' top spacing to Spaces in expanded and compact sidebar presentations, based on the complete native layout rather than isolated header height.
- Reduce the shared inline role-action button's height, horizontal padding and text size in the + menu and its other shared presentations, preserving hover, keyboard focus and action isolation.
- Name herdr-plugins and herdr-custom in update progress and use the approved `Updating <component> on <machine display name>` pattern wherever component progress already appears.
- Capture before/after screenshots in an isolated real App with synthetic state and run only relevant tests after implementation approval.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: matched expanded/compact section-top rhythm and smaller shared inline menu actions.
- `customization-lifecycle`: named component progress and shared remote wording, replacing the explicit anonymous-progress requirement while retaining update safety and quiet failure wording.

## Impact

- Sidebar presentation in `src/features/agents/main.js`, the Spaces reference renderer and the surrounding Custom layout.
- Shared `rolePillButton` in `src/ui/ui.js`, consumed by + and Start.
- Update presentation in `src/shared/plugins-update-model.js` and `src/shared/customization-update-model.js`; captured progress facts in their existing controllers and updater receipts only where required to identify the active machine.
- Relevant sidebar/menu/update fixtures and opt-in native proof. No native binary/frame changes, new notifications, actual tool updates, production deployment or session mutations are included.

## Approved source-audit clarification

The audited stock App 0.1.18 Settings and current upstream source have no named remote-update formatter to reuse. The coordinator explicitly approved using the person's own `Updating <component>` / `Updating <component> on <machine display name>` pattern through one shared helper, retaining each surface's punctuation. Agents spacing remains unchanged pending the person's clarification because the native baseline already has matching heading insets.

## Existing contract conflict

The current lifecycle spec explicitly requires `Updating.` without naming a component or machine, and separately fixes Custom's this-machine/other-machines target wording. This request changes those observable contracts, so it requires an approved plan before implementation despite its small visual scope.
