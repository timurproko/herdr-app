# Design

## Context

See proposal.md for the requested behavior. Current source evidence:

- Ordinary `Main.liveCIInfo()` uses `noticeFooter`/`noticeCard`; only its underlined Settings child handles clicks, not the whole card. It has no Tab/Enter/Space activation.
- Coordinator `EnrollmentPicker` composes that card with a compact `choiceDropdown`. The chevron is intended to select a confirmed unenrolled repository, then navigate to Git Settings; it is not a disclosure of inline help.
- `enrollmentPresentation()` serializes `location(snapshot)` into its validation key. `captureInput()` uses the directory-free coordinator entry projection, while click-time `location()` resolves a live cwd. The existing constant-location enrollment fixture cannot catch this likely self-rejection. The analogous options-menu identity path already normalizes coordinator cwd.
- Usage's expanded summary uses outer `px(8)`, an inner 28px `U.control` row with `pl(6)`, `pr(7)`, `gap(6)`, `rounded(U.radius)` and `hover(bg(t.hover))`, with no resting fill. Git should reuse this definition, not approximate it independently.
- Spaces machine Add uses `mods/custom-workspace-chrome/plus.svg`. Reuse this asset rather than drawing a new plus or loading another panel's implementation.
- `openSettings()` supports dialog props; Settings' `initPlugins()` expands `pluginSection` and opens the item picker with `pluginSearch`. Git's `repository` declaration is the Repositories section.
- `actions.js`'s repository mutation path validates an effective GitHub account, administered repository IDs, relay readiness and unchanged settings, then calls the locked `set-repositories` worker and publishes confirmed added-repository/notice facts. This is GitHub webhook administration, not a local list append.
- Files has no matching add-repository/footer notice in this snapshot. No Bookmarks implementation is present. Do not create analogous footers to satisfy an inventory check.

## Goals / Non-Goals

**Goals:** Share one footer-row visual definition across Git enrollment and Usage; make whole-row navigation work under real render/event identity; preserve explicit account/relay/webhook safety and captured repository choices.

**Non-Goals:** Direct webhook administration from the sidebar, automatic account selection/switching, local enrollment flags without confirmed remote success, setup/read-notice redesign, Files polling changes, new panels, native patches or production-home deployment.

## Decisions

### 1. Final row text and action

The ordinary row is **+ Add this repo**, where + is the exact Spaces plus SVG, not literal text. The coordinator row has the same icon/text plus the existing functional dropdown chevron. Keep the existing menu even for one choice; it tells the person which repository is involved in a coordinator overview. Ordinary Git needs no chevron because there is no repository-choice action.

Clicking ordinary Git opens Settings → Plugins → Git → Repositories, expanded, with Add filtered to the captured canonical repo. Choosing a coordinator menu entry opens the same destination. Final enrollment is still an explicit Add in Settings; the panel then updates through the existing confirmed shared-state/notice lifecycle.

**Why not direct one-step Add:** the store does not expose a safe list append. Actual addition creates/updates GitHub webhooks and requires repository ID, administration permission, account and relay checks. Calling the worker from a footer or only writing `custom.git.added-repositories` would bypass the authoritative workflow. A new fully guarded mutation controller would be a separate feature, not a safe styling/click repair. Reusing the already-filtered Settings flow preserves those checks and makes the action useful without inventing account or enrollment authority.

### 2. Shared footer row, not a new Git skin

Extract the existing Usage summary row chrome into `panel-kit.js` with one shared geometry definition for outer inset, control height, horizontal content padding, gap, radius and hover background. Usage keeps its own quota/tooltip/controller content and compact branch; Git supplies its own plus/label/optional chevron and behavior. Callers must not hardcode a second set of these metrics.

Give Git enrollment an intrinsic, non-shrinking footer shell after its list, with no resting raised card. Keep its divider/bottom placement and the shared outer content column, and avoid double-applying the previous card padding. Setup and read cards keep `notice-footer.js` behavior and bounds. Shared native popup presentation continues to own coordinator opener toggling and outside dismissal; do not install competing pointer handlers on the same trigger.

### 3. Capture once, validate against equivalent live identity

Use the existing normalized coordinator identity approach for enrollment: coordinator cwd is not part of coordinator scope, but machine/space/tab/terminal/provider/home/view/notice revisions remain captured and checked. Retain held-source identity and ordinary directory guards. Current callbacks must reject changed membership, refresh, scope, configuration, visibility or plugin enablement even before the next render.

Use a stable Tab target and retained focus for the full ordinary row; Enter/Space activate exactly once with propagation controlled. The coordinator row uses native Popover plus its existing arrows/Enter/Escape choice handling, extended to full-row keyboard activation. Do not allocate native handles or start reads during rendering.

### 4. Regression and native evidence scope

Add a real-location regression modeled on `git-options-identity.test.mjs`, rather than retaining only the constant-location enrollment stub. Assert ordinary plus/label/padding click regions, keyboard activation, exact Settings props, expanded/filtered Settings initialization, coordinator one/many choice menus and stale callback rejection. Assert shared geometry and hover tokens at 100%/130%, including a token mutation so copied constants fail.

Select affected entries from `ciTestPlan('win32')`: panel-kit, fleet-enrollment, choice-menu, git-options-identity, plugin-ui-contract, plugin-section-geometry, sidebar-footer, Git footer/right-edge/render-budget fixtures, and the packaged usage-summary regression (resolve its emitted name from the plan). Build only as required for packaged tests and native fixtures; use CI's VM flag, source/packaged cwd and disposable home/temp isolation. No full local suite.

After approval, coordinate foreground/native screen time directly with active workers. Extend an existing disposable Git notice/sidebar fixture to capture the real Usage and ordinary/coordinator Git footers together. Take baseline/current idle and actual hovered pictures at zoom 1 and 1.3, then exercise mouse, Tab/Enter/Space, choice selection and Settings destination with inert synthetic transports. Record screenshot paths, geometry, executable hash and owned App/Core shutdown receipts outside the checkout in this task folder. No live GitHub mutation, real terminal creation or production deployment is needed.

## Risks / Trade-offs

- **Add wording still navigates before enrolling** → the filtered Add picker is the shortest existing safe flow; report the distinction explicitly.
- **Native opener conflicts or self-invalidating callbacks** → use the production location adapter and actual pointer/keyboard proof, retaining stale-source negative cases.
- **Shared extraction changes Usage geometry** → compare real before/after Usage trees and pixels at both zooms, preserving tooltip and compact branches.
- **Read/setup feedback accidentally loses its surface or height bounds** → change enrollment composition only and retain Git notice-footer and mounted-render-budget regressions.
- **Native foreground contention** → agree a turn directly with other workers; stop every owned disposable App/Core/server before reporting.

## Migration Plan

No persistent schema migration or new runtime service. Ship through the existing customization build/publication path after approval; rollback restores the previous packaged source without changing enrollment data, GitHub webhooks or user preferences. The draft plan is the only deliverable before approval.
