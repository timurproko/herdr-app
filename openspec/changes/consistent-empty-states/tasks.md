# Tasks

## 1. The shared emptyState component draws icon, title and optional hint in compact and roomy sizes with status-bar shortcut text

- [x] 1.1 Add `hint`, `size` and shortcut formatting to `emptyState` in `src/ui/ui.js`, keeping the default footprint for existing callers and the loading glyph behaviour.
- [x] 1.2 Clip and wrap so short sections and narrow sidebars never overlap neighbours.
- [x] 1.3 Extend `tests/empty-state.test.mjs` for both sizes, hint colours, shortcut formatting, period stripping and existing consumers.

## 2. The Custom main content shows a roomy layers-icon "No space open" state in place of Herdr's placeholder

- [x] 2.1 Wrap the `main` tab block in a stack with a Custom empty block in `src/appearance/layouts/Custom.json`, with packaging mappings and layout-preference migration.
- [x] 2.2 Select the empty block from `src/shared/content-empty.js` (Tabs and the empty block) only with no space shown and this computer read, and restore `main` when a space is shown, without changing sidebar suspension.
- [x] 2.3 Add projection, layout and deployment tests for transitions, yielded selects, startup and preserved preferences, plus the opt-in native proof.

## 3. Spaces shows one quiet layers-icon empty state when no listed machine has a space

- [ ] 3.1 Draw one compact icon-and-title block below the machine headers in `src/features/spaces/main.js` only when no spaces is known (not loading, listing, disconnected or reconnecting), never on the collapsed rail.
- [ ] 3.2 Add spaces render tests for one machine, several machines expanded and collapsed, loading and the collapsed rail.

## 4. Agents uses the compact empty state titled No agents yet, and the docs describe the shared style

- [ ] 4.1 Title the Agents empty state "No agents yet" with icon and title only, keeping its tooltip, and update docs (README, `docs/ARCHITECTURE.md`).
