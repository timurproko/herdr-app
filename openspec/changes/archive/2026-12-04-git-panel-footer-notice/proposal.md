# Proposal

## Why

Git's bottom enrollment notice looks permanently boxed, unlike the left-sidebar Usage widget, and the reported coordinator click can be rejected by inconsistent render/event identity. Make this a quiet, accessible add entry point with the same shared footer hover treatment.

## What Changes

- Show the Spaces machine-row plus glyph followed by **Add this repo**, removing the info icon, permanent card background and inline Settings link.
- Share Usage's footer-row height, hover background, corner radius and insets through the panel kit; preserve Usage content and compact behavior.
- Make the complete ordinary row a pointer and keyboard target opening Settings → Plugins → Git → Repositories, expanded with its Add picker filtered to the captured repository.
- Keep the coordinator chevron as a working repository-choice menu, including one-choice cases; choosing opens the same filtered Settings destination.
- Correct coordinator render/event identity validation without weakening stale-context, plugin-enable or membership guards.
- Inventory Files and Bookmarks for the same pattern; Files has no matching enrollment footer and Bookmarks is absent from the inspected main snapshot, so do not invent new footers.
- Keep enrollment an explicit Settings operation: it mutates GitHub webhooks, not merely a local settings store, and the existing Settings flow owns account/admin/relay validation.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-integrations`: shared quiet sidebar add-row appearance, full-row accessible enrollment navigation and coordinator choice presentation with consistent captured identity.

## Impact

- `src/ui/panel-kit.js`, `src/plugins/usage/mod/main.js`, Git's `main.js` and `enrollment-picker.js`, and their focused regression/native fixtures.
- Existing Git settings deep-link props and shared plus asset remain the supported route; no new native API, dependencies, credential handling or webhook mutation path.
- Update relevant README/plugin UI/testing documentation with each delivered outcome.
- Capture native before/after idle and hovered footers at 100% and 130% after plan approval; proof and disposable output stay in the crew task folder.
