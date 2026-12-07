# Proposal

## Why

The Browser and Lavish plugins were proofs of concept. They are no longer needed, yet they keep a large private browser service, two extra mods, about sixty test files and two specifications that every change has to carry.

## What Changes

- Remove the Lavish plugin: `src/plugins/lavish/`, its Conversation mod, `src/services/lavish/`, its tests, `docs/LAVISH.md` and its packaging and layout entries.
- Remove the Browser plugin: `src/plugins/browser/` (including the Bookmarks mod), `src/services/browser/`, the browser-only tab-title and status-bar FPS helpers, its tests, native proofs, fixtures, `docs/BROWSER.md` and `docs/BROWSER-PERFORMANCE.md`, and its packaging and layout entries.
- Remove remaining Browser/Lavish references from README, architecture/testing docs, `.gitattributes` and shared tests, so nothing points at deleted code.
- Other plugins (Files, Git, Trello, Crew, Usage and the rest) keep their behaviour.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `browser-tabs`: every requirement is removed with the Browser plugin.
- `lavish-review`: every requirement is removed with the Lavish plugin.
- `plugin-integrations`: requirements that used Browser or Bookmarks as their example or participant now name only the remaining plugins.

## Impact

- `customization.json`, `src/appearance/layouts/Custom.json`, `src/features/tabs/main.js`, `src/features/workspace-status/main.js`, `src/ui/browser-*-model.js`.
- Deploy already removes owned files that a new build no longer produces, so previously installed `custom-browser`, `custom-browser-bookmarks` and `custom-lavish` output is cleaned up on the next deploy.
