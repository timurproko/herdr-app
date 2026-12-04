# Design

## Context

See `proposal.md` for motivation. `src/plugins/registry.js` owns sidebar declarations; Files and Git each contribute a stable stack child. `src/shared/panel-state.js` projects the durable default and session-only source pin through native `layout.select/show/hide`. Mounted Tabs calls its yielded, acknowledgement-aware `syncPanelState`; this is the existing selection mechanism to extend, not bypass.

Browser currently contributes no sidebar. Each Browser view owns its authenticated page and receives native pane identity. Its existing safety callback handles retirement and plugin-generation checks. The Browser menu already uses shared options presentation; PR 171 is introducing Other and moving FPS, so this change must integrate there rather than recreate menu chrome. Git's `main.js`, `sidebarSectionHeader`, `panel-kit.js` and shared empty-state helpers are the visual models. The reference picture supplies the interaction idea only.

## Goals / Non-Goals

**Goals:** Context-sensitive sidebar composition, reliable GUI-local bookmark storage, and explicit bookmark actions with exact live Browser targeting. Preserve ordinary sidebar visibility, default and held source even across rapid navigation or Browser disablement.

**Non-Goals:** Drag-and-drop ordering, nested folder trees, browser-profile import, favicon network requests, browsing history, synchronization between GUI computers, Lavish implementation, browser launch/headed behavior, CDP protocol changes, frame pacing or frame publication changes. No native file patch or Core-document write.

## Decisions

### 1. Generic contextual contributions, one reconciler

Extend sidebar declarations with optional `context: { priority, matches }`. `matches({space,tab,pane})` is synchronous and read-only; it uses the captured native active-space/tab/pane snapshot, never IO or inferred terminal state. `sidebarPanels({enabled=true,scope='default'})` retains ordinary Files/Git semantics by default; `scope:'contextual'` and `scope:'all'` support projection and full layout inventory. A `contextualSidebarPanel(context)` query picks the uniquely highest-priority enabled match; exceptions or equally ranked winners fail closed to the ordinary choice. Browser's priority-0 matcher recognizes `custom-browser`.

A future Lavish contribution can use a higher priority and its own already-verified owned-session discriminator for the same Browser mod. A stale/unknown Lavish identity does not match; ordinary Browser falls back to Bookmarks. This is presentation selection only, not permission to read Conversation data. Coordinate this API with the Lavish planner; no Lavish code or authority is added here.

The active pane is the focused pane belonging to the active tab, or its sole unambiguous pane if focus is temporarily in sidebar chrome. Multiple Browser panes require a remembered last active exact pane within that tab; never choose the first pane arbitrarily. In a mixed tab, terminal-pane focus restores ordinary panels; Browser-pane focus shows Bookmarks. Native sidebar focus must not lose the captured Browser target.

Extend `projectPanelChoice`, availability, snapshots and `syncPanelState` to distinguish the projected contextual view from the durable ordinary choice. Use the same yielded single-flight/acknowledgement logic and native `layout.select`. No mod directly forces the layout on render. Include a `bookmarks` child containing `custom-browser-bookmarks` in Custom's panel stack and register owned packaging normally.

Contextual visibility is separate session-only intent, initially open, with Close and the normal sidebar toggle affecting only that contextual panel. Native App 0.1.18 isolates sessionStorage between mod contexts, so the new cross-context focus/visibility caches use bounded passive shared metadata qualified by `sidebar.context.session(context)`, Browser's fresh live-instance discriminator. Persisted records cannot carry a prior Browser instance's visibility into its replacement. Providers may supply their own verified session discriminator; no URLs, capabilities or captured source paths enter these caches. Returning to terminal work restores the prior ordinary visibility/view and exact session pin; entering Browser does not mutate or release the hold. Bookmarks has no source-pin control or Files/Git switcher. Files/Git disabled together does not hide Bookmarks while Browser is active, and enabling Browser does not create an empty terminal-side panel. No-space and Browser-off states remove contextual eligibility without deleting bookmarks. Stale controls must recheck the complete context/generation before commands or persistence.

Alternative rejected: Browser-local `layout.select` calls or saving Bookmarks as the terminal default would create competing writers and corrupt pin/default restoration.

### 2. One file, narrow standalone storage worker

Use `<appHome>/data/browser/bookmarks.json`, independent of props-hashed mod storage and the browser profile. Proposed version-1 JSON shape: `{version:1,revision,folders:[{id,title}],bookmarks:[{id,title,url,folderId:null|string}]}`. Stable opaque IDs identify rows and edits; folders are one level deep. Array order supplies stable insertion order, with unfiled bookmarks first. Folder deletion clears child `folderId` references without deleting bookmark IDs or URLs.

A dedicated built-ins-only worker under `src/services/browser/` performs fixed read/mutation operations via GUI-local `exec(...,{on:null})`, packaged separately from browser startup/frame code. It takes structured bounded data, never shell text or arbitrary paths. Every write takes a short exclusive file lock, reads and validates the current revision, applies one typed mutation, writes a same-directory temporary file, flushes/closes it, and renames it over the collection. Reads see only complete records. Recheck owned path boundaries and refuse links/nonregular files. Do not remove a lock merely because it looks old; a busy/refused lock leaves the file unchanged and asks for an explicit retry.

Set explicit limits (1 MiB file, 4096 bookmarks, 256 folders, 256-character sanitized titles, 8192-character URLs) and validate IDs, references and uniqueness before commit. Missing file means an empty collection; malformed/unknown schema is an actionable failure, not empty data or permission to overwrite. No silent reset or automatic mutation replay after timeout/conflict. Revision conflicts trigger a fresh read and explicit retry; disk-full/rename failures retain the previous collection. Clean only this operation's proven temporary file. The same OS account remains trusted; do not claim encryption or protection from same-user agents.

A shared client/model packaged into Browser and Bookmarks reads and mutates the canonical file. Cross-mod opaque shared revision invalidation and native refresh update mounted consumers after confirmed commits; check on contextual entry/menu opening too. The revision key contains only a revision/time/random stamp, never collection contents; isolated native sessionStorage is not used as a message bus. No new continuous disk scan or repeating timer. Publish no URLs into portable preferences or durable generic shared records. Reload, update, disablement and view teardown never delete this file, and deployment owns no bookmark contents.

Alternative rejected: mod localStorage differs by props and cannot satisfy one shared JSON file; extending the frame companion would entangle unrelated launch/protocol work.

### 3. Herdr-native panel composition

Use `panel-kit.js` header/options/context-menu primitives and `ui.js` shared sections, rows, icons, dialogs and empty states, with Git's panel gutters, header geometry and scrolling as the reference. The header reads Bookmarks and has a shared options menu containing New folder and the ordinary Close action. Place an Input search field in the strip where Git has Open/Closed. Folder headers use name, matching bookmark count and trailing chevron. Preserve empty folders when not searching so they remain manageable.

Render unfiled bookmarks before folder sections. Bookmark rows have a bounded plain-text title, a full-title/URL overflow affordance and the standard globe. No external favicon fetch is needed or promised; reuse an existing safely available icon only if it adds no network/profile dependency. Empty collection and no search matches use the shared empty-state style, not a bespoke Chrome card.

Search is trimmed, case-insensitive title-or-URL substring matching across all bookmarks regardless of folder fold state. Matching folder sections are temporarily expanded and counts reflect matching children; restore saved folds on clearing search. Nonmatching and empty folder sections disappear during search. Folder name is not an implicit bookmark match. Disclosure state and query are view-local presentation, never bookmark-file mutations.

Use the shared `contextMenu` component for right-click bookmark and folder menus with keyboard dismissal/selection and captured stable target IDs. Rename and New folder use shared prompt/dialog presentation; cancel, Escape and blank invalid names make no write. Move to folder opens existing folder choices plus New folder, and also offers Top level to unfile an item. New folder from Move creates the folder and moves the captured bookmark in one transaction. Duplicate display names can coexist because IDs, not labels, identify folders. Delete bookmark removes only that entry; Delete folder moves its surviving children to top level atomically.

### 4. Explicit current, new-tab and split navigation

Bookmark current-page toggling appears in Other after integrating PR 171's menu structure. Use Add bookmark for a supported current credential-free HTTP(S) URL and Remove bookmark when that canonical serialized URL already exists. This intentional toolbar label remains Remove bookmark; the person's Delete wording applies to bookmark and folder context menus. Add saves the confirmed page title, falling back to hostname, at top level. The URL key uses normal URL serialization without dropping query/fragment or otherwise guessing page equivalence; navigation completion updates the menu's state. Blank/unsupported pages cannot be bookmarked. A stale menu must not add/remove a different current page.

A normal row click captures exact live pane, tab, space and Browser enable generation. Native App 0.1.18's public `run('<mod>.<command>')` / `nextCommand()` path delivers a transient event to shown mod copies. Send only the bookmark ID plus pane/tab/generation/live-instance/nonce/deadline in that event, never the URL. The exact Browser copy consumes the nonce before privately reading the canonical collection and dispatching its existing navigate action; both sides recheck native selection and instance. No automatic replay, extra repeating timer or browser-companion/frame protocol change is needed. A shared expiring passive readiness lease contains only pane/tab/instance/generation/ready facts, not URL/title/capability. URL/title stay in the collection and Browser's local view. This corrects the native storage-isolation finding without a durable navigation queue.

Open in new tab uses native `tab.new` with captured `space`, `mod:'custom-browser'` and `{url,key}` props. Open in split view uses native `pane.split` with `direction:'right'`, explicit captured Browser `pane`, `mod:'custom-browser'` and fresh URL/key props. Public App v0.1.18 `docs/commands.md` and `src/commands.rs` confirm both mod and props support. The existing page and neighboring work remain untouched; new Browser panes use the existing normal acquisition path. Revalidate native pane/space membership, generation and URL immediately before either command. Unsupported hosts get concise refusal, never a terminal split, different destination, native patch or silently substituted new tab.

### 5. Targeted coverage and native proof

Use the `ciTestPlan()` entries in `scripts/test-ci.mjs`, not the complete local suite. Add focused bookmark model/storage/view/bridge tests and include them in its automatic test inventory. Cover atomic failure, concurrent revision conflict, malformed schema, symlink refusal, restart/update preservation, cross-tab toggles, cancellation/stale callbacks, search/folds/counts, folder deletion preservation, current/new/split navigation and contextual pin/default restoration. Extend relevant existing registry/panel tests rather than weakening them.

After approval: build customization output, inspect both Windows/Linux plan inventories, and run only affected entries: the new bookmark suites, Browser plugin tests, browser-chrome, browser-external, browser-navigation, browser-title, panel-state, panel-context, panel-toggle, panel-pin-ui, sidebar-plugins, panel-kit, and packaged new-menu panel-switch/workspace-key entries when touched. Derive final exact selection from actual changed dependencies; do not run `npm test` or `npm run test:ci` locally.

Before every native foreground trial, obtain a no-overlap slot from browser-30fps worker t1vc via hc; if it is sampling, defer. Use isolated App/Core/browser profiles and local pages only, preserving live sessions. Capture 100% and 130% app zoom with host version/OS DPI and inspect real pointer/keyboard menus, folder and search states, current/new/split actions and terminal sidebar/pin restoration. Keep pictures/logs/disposable homes under `C:/Users/tprokopiev/.crew/tasks/browser-bookmarks`, not the checkout. Stop every disposable App/Core/browser/fixture server this task starts and record shutdown receipts before handoff. No native trial is part of this plan-only publication.

## Risks / Trade-offs

- [PR 171 and other Browser workers touch adjacent UI] → Integrate/rebase the approved menu structure before implementation, keep helpers separate and avoid launch/frame files. Do not merge the base merely for freshness.
- [Native focus temporarily points at the sidebar] → Retain only the exact last Browser target in the current active tab, invalidating on tab/space/pane/plugin change and refusing ambiguous cold mixed-pane cases.
- [Generic contextual provider races or exceptions] → Resolve from one captured snapshot, bounded priority and unique winner; failed providers grant no authority, and only the existing reconciler writes layout state.
- [Multiple windows/tabs race disk writes] → Atomic lock/revision transactions and publication only after commit; refresh on conflict without write replay.
- [Separate-process storage command has uncertain completion] → Preserve last-good rows, report uncertainty and require a fresh read before another edit; do not rerun mutations automatically.
- [No favicon service and no native drag ordering] → Globe is the explicitly accepted fallback; drag/drop is not required and is not simulated with host patches.
- [Native split support varies] → Known v0.1.18 contract supports it; exercise installed capability/native proof after approval and surface any unsupported host explicitly. No known requested action requires native changes.

## Migration Plan

Ship only new owned mod/helper/runtime mappings and the new layout stack child; keep the existing source/default/pin formats backward compatible. First use reads missing collection as empty without importing any browser profile. Existing bookmark bytes are not deployment output and survive subsequent builds, guarded updates and Browser disable/re-enable. Rollback removes the new UI projection while preserving the data file for a later compatible version. Unknown future collection versions are left unchanged with feedback rather than downgraded.
