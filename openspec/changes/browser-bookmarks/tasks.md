# Tasks

## 1. Shared atomic bookmark collection

- [x] 1.1 Add the bounded version-1 bookmark/folder model and credential-free HTTP(S) URL normalization; model tests cover duplicate URLs, stable IDs, invalid names/references and folder deletion preserving every child.
- [x] 1.2 Add the standalone GUI-local storage worker for data/browser/bookmarks.json with lock/revision checks, same-directory atomic replacement and path/link guards; targeted disposable tests cover concurrent conflicts, failed writes, unknown schemas, missing files and retention after client recreation.
- [x] 1.3 Package the worker and shared client/model without changing browser startup or frame code; build and focused packaging tests prove emitted imports resolve and no checkout path is required.
- [x] 1.4 Add confirmed revision invalidation across mounted consumers without disk polling or durable URL projections; client tests cover cross-tab updates, uncertain writes, explicit retry and plugin-generation cancellation, and docs/BROWSER.md documents file ownership, limits and no profile import.

## 2. Contextual sidebar projection without losing terminal intent

- [x] 2.1 Extend registry declarations with pure contextual matching/priority and scoped sidebar queries; registry tests cover ordinary compatibility, Browser fallback, higher-priority verified providers, exceptions and ambiguous winners, and architecture docs record the extension contract for Lavish without implementing it.
- [x] 2.2 Route contextual Bookmarks through the existing panel-state reconciler and native stack selection, preserving ordinary defaults, visibility and the session hold; panel-state/context tests cover open/closed/pinned terminal return, rapid transitions and native acknowledgement races.
- [x] 2.3 Add exact active/last-active Browser-pane resolution, separate contextual visibility and stale-action guards; targeted tests cover mixed and split tabs, sidebar focus, no-space suspension, Browser disablement and every Files/Git availability combination.
- [x] 2.4 Register the Browser-owned Bookmarks mod and layout child through normal packaging; build and affected sidebar/panel-toggle/pin/workspace-key and packaged panel-switch entries prove no Bookmarks leakage into terminal defaults, and docs/BROWSER.md explains restoration and contextual Close.

## 3. Searchable folder panel and non-destructive management

- [x] 3.1 Compose the Bookmarks header, New folder menu, search strip, scrolling rows and Git-style folder count/chevron headers from shared UI primitives; view tests check shared components, top-level ordering, empty folders, globe fallback and standard empty/no-match states.
- [x] 3.2 Implement case-insensitive title/URL filtering across folded folders with matching counts and fold restoration on clear; targeted model/view tests cover all-folder search and unchanged persistent collection.
- [x] 3.3 Add shared bookmark/folder context menus, Rename, Move to folder including existing folders/Top level/New folder, and Delete; menu/dialog tests cover required item order, keyboard cancellation, stale IDs, atomic new-folder moves and folder deletion preserving children at top level.
- [x] 3.4 Document search, folder and Delete behavior in docs/BROWSER.md and README.md; affected panel-kit and new bookmark CI-plan entries pass without copying Chrome styling or changing shared panel behavior for other plugins.

## 4. Current-page toggles and native Browser navigation

- [x] 4.1 Integrate PR 171's approved menu structure and add Add bookmark / Remove bookmark under Other without reverting its polish/FPS/default changes; Browser chrome tests cover valid current-page state, all-folder URL identity, blank/unsupported URLs and superseded menu callbacks; the approved Quality follow-up removes all hint text while preserving disabled readiness, trailing checks and capture/cap enforcement.
- [x] 4.2 Add bounded single-use ephemeral pane metadata/navigation receipts and a yielded Browser consumer using its existing navigate action; bridge/navigation tests cover current-pane clicks, split-pane disambiguation, generation/instance expiry, consumption before dispatch and no automatic replay.
- [x] 4.3 Implement Open in new tab and Open in split view with captured space/pane, URL/key props and native tab.new/pane.split-right; targeted host-command tests cover independent page creation, explicit targets, unsupported-capability refusal and preservation of existing work.
- [x] 4.4 Update docs/BROWSER.md/README.md for the final menu actions and known limits; build, inspect ciTestPlan inventories for Windows/Linux and run only changed/new entries plus affected Browser/sidebar dependencies listed in design.md, recording exact commands and results.
- [x] 4.5 Obtain an explicit foreground slot from browser-30fps worker t1vc via hc before each disposable native trial; capture and inspect 100%/130% screenshots and pointer/keyboard behavior for panel/search/folders, current/new/split navigation and terminal pin/visibility restoration, recording host version and OS DPI outside the checkout.
- [x] 4.6 Stop every disposable App/Core/browser/fixture server this task started and record shutdown receipts; publish the exact implemented behavior and any unavailable native evidence without waiting for CI, leaving readiness and merge ownership unchanged.
