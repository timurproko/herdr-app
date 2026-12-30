# Tasks

## 1. Plain Coordinator section

- [x] 1.1 Reuse the Workers heading row and spacing for Coordinator and remove its icon, card and inset. Check both headings, accessible labels, fields, fallback row and feedback at wide and narrow widths in `tests/crew-models.test.mjs`.
- [x] 1.2 Update the README so the Intelligence instructions describe the section without referring to a Coordinator card.

## 2. Consistent label spacing

- [x] 2.1 Use the shared description gap for Coordinator fields, worker column labels and the Not in use hint. Check the visible first-control gap including row centering in the windowless Crew fixture, not just the parent gap.
- [x] 2.2 Cover populated tiers, numbered rules, empty cards, chip rows and the narrow layout in `tests/crew-models.test.mjs`; check that subsequent rows and drag targets keep their size.

## 3. Persistent worker card order

- [x] 3.1 Share the existing Usage grip through `src/ui/reorder.js`, document its API and check cursor, hover, drag feedback, cancellation and single-card behavior in the reorder and Usage summary fixtures.
- [x] 3.2 Use the shared card drag for five keyed blocks with rules attached to Normal. Cover moves in both directions, grip and card presses, markers, preview, empty targets and independent row, chip and control gestures in windowless Settings tests.
- [x] 3.3 Store the display keys through Crew's per-machine shared preference. Check default and malformed orders, reopen, machine isolation, canceled and obsolete drops, and absence of redundant writes or Crew commands.
- [x] 3.4 Exercise distinct populated tiers before and after a drop with pending edits. Assert unchanged contents, rule placement, effort and draft actions; confirm Hard edits still target Hard and its grip and unused picks default to Normal, not On demand.
- [x] 3.5 Document how to rearrange cards and check the README distinguishes display order from dispatch and model order.

## 4. Shared model choices and Add model picker

- [x] 4.1 Constrain the full shared picker inside Settings with a margin. Exercise short, narrow, zoomed and long-list fixtures for visible header, search and footer, internal scrolling, focus reveal, wheel containment and retained page position.
- [x] 4.2 Use one provider/model label helper for Coordinator, worker fields, Add model, unused choices, edit/move dialogs, fallback options and summaries, and launch confirmation. Check captions and accessibility across these surfaces without changing Edit order mechanics.
- [x] 4.3 Group eligible variants before search and paging. Test runner and alias deduplication, preserved versions and providers, hidden-agent and qualified-ID search, supported defaults, and unchanged saved runners, accounts and order.
- [x] 4.4 Render muted provider, readable model and right-aligned draft use with shared row controls. Cover each tier, multiple uses, unused and rule models.
- [x] 4.5 Implement local single selection and Cancel/Accept in both callers. Test initial disabled state, highlighting, keyboard and pointer selection, Enter, filtering, pagination, cancellation, stale events, duplicate rejection and exactly one draft edit on acceptance with no follow-up dialog.
- [x] 4.6 Replace Enter model ID with a selectable literal for all nonexact queries (including partial matches) and retain validation without a runner selector. Test both targets with mixed-case and qualified IDs, invalid and unsupported choices, Profile settings, Auto, and Claude account requirements.
- [x] 4.7 Update the README and check that picker directions describe selection, explicit acceptance and custom search without suggesting a runner choice.

## 5. Wrapping Not in use pills

- [x] 5.1 Reuse the shared tag style with muted provider and readable name. Test compound and ordinary tags, wrapping, hidden runners, unique unused counts, paging and membership across agents and accounts.
- [x] 5.2 Keep chip activation, drag to populated and empty tiers, cancel and tier removal. Check the selected destination after card reorder, unchanged adjacent lists and chip return after last removal. Document these actions.

## 6. Top-level Intelligence page

- [x] 6.1 Register the machine-scoped Intelligence section after Usage with the Lucide brain icon. Package and attribute the SVG and test catalog order, icon resolution and Crew gating in the Settings catalog fixture.
- [x] 6.2 Open the existing model session directly on entry. Remove the Crew card link and Plugins back action, update directions, and cover sidebar and initial navigation, unrelated plugin pages, live disablement, absent plugin and stale entry callbacks in the Settings navigation tests.
- [x] 6.3 Check machine switching, Refresh, scroll, dirty navigation, Escape, Apply and Discard on the new route in targeted Crew model and publication fixtures. Ensure unrelated sections do not start model reads.

## 7. Tier and rule titles without descriptions

- [x] 7.1 Remove secondary descriptions and placeholders from tier and rule headers. Check wide, narrow, empty, collapsed and expanded examples for preserved titles, rule editing, control alignment and no description text in `tests/crew-models.test.mjs`.
- [x] 7.2 Deliver the windowless preview page with title-only tier and rule headers. Show the Intelligence sidebar entry with its brain icon and no Plugins back button. Show matching headings and gaps, five grips, mid-drag and restored order, both picker callers, the bounded long list, readable rows, disabled and enabled Accept and a custom-ID result. Include consistent model labels, a wrapped chip cloud and a short narrow layout, paste the supplied zoom snippet before the closing body tag and check click-to-enlarge.
