# Design

## Context

Browser added a private screencast service (`src/services/browser/`), central Browser tabs (`custom-browser`) and a contextual Bookmarks panel (`custom-browser-bookmarks`). Lavish built on top of Browser with a Conversation panel (`custom-lavish`) and helper workers (`src/services/lavish/`). Both are disabled by default and were proofs of concept.

## Goals / Non-Goals

**Goals:** delete all code, packaging, layout entries, docs, tests and specs that exist only for Browser or Lavish, keeping the build, deploy and remaining tests green.

**Non-Goals:**
- Changing any other plugin, including Trello.
- Removing generic plugin-registry extension points (contextual sidebar panels, pane roles, the `previews.open` hook). They are part of the plugin API, are covered by other specs, and fall back to today's default behaviour with no contributor.
- Removing Crew's recommendation of the external `lavish-axi` and `chrome-devtools-axi` command-line tools; these are separate agent tools, not these plugins.
- Editing archived OpenSpec changes, which stay as history.
- Touching people's runtime state: stale `custom.browser.*` or `custom.plugins.browser` shared values are host state this repository never edits; nothing reads them after removal.

## Decisions

- **Lavish first, then Browser.** Lavish depends on Browser, so removing it first keeps each pushed step buildable.
- **Packaging removal travels with the code.** Each outcome removes its own `customization.json` mods/files/plugins entries and `Custom.json` blocks in the same commit, so the build never references deleted sources.
- **No migration code.** Deploy's ownership journal already deletes obsolete owned files that a new build no longer produces, and refuses if a person modified one.
- **Specs.** `browser-tabs` and `lavish-review` lose all requirements; three `plugin-integrations` requirements are reworded to stop naming Browser/Bookmarks while keeping their scenarios.

## Risks / Trade-offs

- A person with Browser or Lavish enabled loses those tabs and panels after deploy; open Browser panes become unknown-mod panes the host already handles. Accepted: the features are retired.
- Shared tests that used Browser files as fixtures (panel kit, plugin UI contract) need replacement fixtures rather than deletion, so their coverage stays.
