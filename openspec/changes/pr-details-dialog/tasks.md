# Tasks

## 1. Clicking a PR row opens a details dialog in Herdr, while Ctrl+click and the context menu still open the browser

- [x] 1.1 Route row clicks (ordinary, coordinator, Open/Closed, fallback row) to a details opener; keep Ctrl/Cmd+click and the menu's Open on the browser, and leave chips' own actions unchanged.
- [x] 1.2 Add a `custom-changes` dialog overlay built from the shared dialog parts, with Esc, outside click, close button, one dialog at a time and focus return to the Git panel.
- [x] 1.3 Add click-routing tests.

## 2. The details dialog shows title, number, repository, state, checks, updated time, tasks and the PR link with copy

- [x] 2.1 Render header, number/repository, facts row and the link/copy footer from the row's facts, showing unknown values as unknown.
- [x] 2.2 Add the single details read (with `pageInfo` and `viewer{login}`), extend check counting by kind with required/optional flags, and follow the panel's live updates of the open PR.
- [x] 2.4 Gate coordinator-row reads on fresh verified aggregate identity and show the reading machine and login.
- [x] 2.3 Handle long titles, narrow windows and a PR that leaves the list; add model and read-budget tests.

## 3. The merge-state block mirrors GitHub's merge box for every merge state

- [x] 3.1 Map GitHub's merge state, mergeability, draft, review decision and required/optional checks to headline, detail, icon and button state per the design table.
- [x] 3.2 Check the table's unverified wording against GitHub's page and add mapping tests for every row, including the mixed pending/cancelled case.

## 4. A permitted person can merge from the dialog after an in-dialog confirmation, against the exact head shown

- [x] 4.1 Add the permission, merge-queue and push-restriction gates, method choice and dropdown, inline confirmation naming PR, target, login and non-passing checks, and progress without double submit.
- [x] 4.2 Re-read before merging and send the merge with the shown head as expected head; show the merged state or GitHub's reason; add guard tests.

## 5. A fake GitHub layer drives tests, the screenshot preview and an isolated live window with one made-up PR per state

- [x] 5.1 Add the fake GitHub layer and made-up PR fixtures for every state, with merging simulated.
- [x] 5.2 Capture the preview page from an isolated instance and leave one isolated live window open for the person.
