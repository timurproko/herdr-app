# Browser bookmarks delta

## MODIFIED Requirements

### Requirement: Optional packaged Browser plugin
The customization SHALL ship Browser as an independently switchable, initially disabled plugin through its normal generated plugin and mod packages. Enabling SHALL require no separate installer or agent configuration. Disabling SHALL remove opening entrypoints, stop browser work and release browser resources without deleting the private profile, bookmarks or unrelated preferences.

#### Scenario: Enable and open
- **WHEN** the person enables Browser in Settings → Plugins
- **THEN** Open Browser appears in the command palette and + menu without installing another mod
- **AND** Files, Git and their remembered sidebar selection remain unchanged; active Browser context may temporarily project Bookmarks

#### Scenario: Disable with existing tabs
- **WHEN** Browser is disabled while Browser tabs are open or connecting
- **THEN** those tabs stop displaying web content and forwarding input, and release owned browser resources
- **AND** stale callbacks cannot create new browser sessions or restart the service
- **AND** the private profile, bookmarks and other plugins' preferences remain intact

### Requirement: Upstream attribution and limited scope
Adapted upstream code SHALL retain its complete MIT license and attribution beside the vendored code and in its shipped package. Browser SHALL omit upstream MCP, agent-driving tools and installer behavior. Documentation SHALL state enable/open instructions and IME, file-picker and download limits without promising unsupported native browser capabilities.

#### Scenario: Package and documentation inspection
- **WHEN** Browser is built and its documentation is read
- **THEN** attribution identifies the upstream repository and pinned revision with its original license
- **AND** no MCP server, agent automation tools, Claude configuration edit, Lavish reroute, sidebar contribution beyond optional Browser bookmarks or native Herdr change is installed
- **AND** the person can find Settings → Plugins → Browser and Open Browser instructions plus the script URL-prop example and known input/download limits

### Requirement: Per-tab Browser display controls
Browser SHALL reuse Spaces' shared menu styling with stable content-fit width. Zoom SHALL precede four Quality choices, then Other with Show FPS, the current-page bookmark toggle and Open in system browser. Quality rows SHALL show only Low, Medium, High or Max and a reserved trailing check; unavailable choices SHALL be disabled without hint text. Zoom SHALL affect only the page; Quality SHALL affect capture, not layout/input. Choices SHALL persist locally without portable browsing data.

#### Scenario: Change controls and reopen
- **WHEN** the person changes Zoom and Quality, dismisses the menu, and recreates the same Browser tab view or restarts the app with that tab restored
- **THEN** the choices remain applied to that tab, other tabs and app zoom remain unchanged, and the documented local store contains only bounded display choices and tab identity
- **AND** the Zoom label matches Quality's heading style, controls align to the Quality options' text edge, and standard icon buttons replace the circles and magnifier
- **AND** the percentage slot keeps plus stationary and repeated pointer or keyboard zoom leaves the menu open

#### Scenario: Remembered Quality for new tabs
- **WHEN** the person chooses a Quality level and opens another Browser tab
- **THEN** the new tab starts at that last explicitly chosen Quality and 100% page Zoom
- **AND** existing tabs keep their own choices; High is used only before any remembered Quality exists in the current schema

#### Scenario: Menu dismissal and retired page
- **WHEN** the person clicks the menu trigger again, clicks outside, presses Escape, or activates a callback after its tab is retired
- **THEN** the menu follows shared dismissal/focus conventions and a retired callback changes no page or saved choice

#### Scenario: Quality hint and check alignment
- **WHEN** Quality has an unverified DPI or an effective cap, including on the selected row
- **THEN** rows still show only Low, Medium, High or Max with the existing reserved trailing check column and no hint text or hidden hint-width reservation
- **AND** actual unavailable choices remain disabled while existing capture, DPI fallback and cap enforcement stay unchanged

#### Scenario: Shared compact sections and stable width
- **WHEN** Browser options opens at 100% or 130% app zoom and live DPI/cap values, selected Quality or Zoom change
- **THEN** Zoom, Quality and Other use Spaces' shared section-header geometry, with identical row/surface padding and inter-row gaps
- **AND** the menu fits its labels within shared menu limits, without a fixed oversized Browser width or width changes during that opening
- **AND** Other contains Show FPS, Add bookmark or Remove bookmark, then Open in system browser, retaining their current enablement and actions

## ADDED Requirements

### Requirement: Browser contextual Bookmarks sidebar
An active enabled Browser context SHALL show Bookmarks through the normal right-sidebar selection mechanism, without replacing the ordinary Files/Git choice, visibility or session hold. Returning to terminal context SHALL restore those choices. Sidebar composition SHALL permit a higher-priority verified integration contribution without a second layout writer or new data authority.

#### Scenario: Browser entry and terminal return
- **WHEN** the person enters an ordinary Browser tab from a terminal with Files or Git open, closed or source-pinned
- **THEN** Bookmarks is the contextual right-sidebar panel, initially open for its session-local visibility choice
- **AND** returning to a terminal restores its prior panel, open/closed state and exact held source without selecting that source

#### Scenario: Only Browser is enabled
- **WHEN** Files and Git are both disabled and Browser is enabled
- **THEN** Bookmarks remains available in Browser context and no Bookmarks panel is substituted for terminal context

#### Scenario: Several Browser or mixed panes
- **WHEN** focus moves between Browser panes or between Browser and terminal panes in one tab
- **THEN** Bookmarks targets only the exact active Browser pane, while terminal-pane focus restores ordinary sidebar behavior
- **AND** focusing the sidebar preserves the last unambiguous Browser target in that same tab without choosing an arbitrary pane

#### Scenario: Contextual Close and suspension
- **WHEN** the person closes Bookmarks, toggles the sidebar in Browser context, disables Browser or leaves all spaces
- **THEN** terminal sidebar intent and the held source remain unchanged
- **AND** no-space and disabled Browser states admit no bookmark navigation or stale contextual layout actions

#### Scenario: Higher-priority integration presentation
- **WHEN** an enabled integration supplies a uniquely higher-priority contextual panel based on its current verified Browser-session identity
- **THEN** that panel may replace ordinary Bookmarks through the same sidebar reconciler without granting data-read authority
- **AND** a missing, stale or refused integration match leaves ordinary Bookmarks eligible rather than treating an arbitrary Browser pane as owned

### Requirement: Shared private bookmark collection
All Browser tabs on one GUI client SHALL share one versioned JSON bookmark collection under that app home's data area. Atomic serialized writes SHALL preserve valid existing data on failure or conflict. Updates, restarts and plugin disablement SHALL preserve the collection. Real-browser profiles SHALL NOT be imported or modified.

#### Scenario: Cross-tab add and restart
- **WHEN** one Browser tab adds a bookmark and another tab opens its menu or Bookmarks panel
- **THEN** both display the same confirmed collection and current-page bookmark state
- **AND** the saved entry remains after restart or customization update without a source-checkout dependency

#### Scenario: Concurrent or failed mutation
- **WHEN** two clients attempt conflicting edits or a write/rename fails
- **THEN** readers see a complete old or new valid collection, never a partial file, and no confirmed unrelated edit is silently lost
- **AND** uncertainty or conflict requests a fresh read and explicit retry rather than automatically replaying a mutation

#### Scenario: Unknown or unsafe storage
- **WHEN** the collection has an unsupported version, malformed references, unsafe linked path or a refused lock
- **THEN** the operation preserves existing bytes and gives concise actionable feedback rather than overwriting them with an empty collection

#### Scenario: Privacy and retention
- **WHEN** bookmarks are stored, the plugin is disabled or preferences are exported
- **THEN** URLs and titles remain private GUI-local bookmark data, not portable preferences, public logs or imported real-browser data
- **AND** disabling releases runtime work without deleting bookmarks

### Requirement: Searchable Herdr-style bookmark folders
Bookmarks SHALL use Herdr's shared panel, section-header, row and empty-state style, with search in the Git-tab-strip position. Unfiled bookmarks SHALL precede folders. Folder headers SHALL show name, count and disclosure; rows SHALL show a title and an inexpensive available favicon or standard globe. Search SHALL match title or URL across all folders regardless of disclosure state.

#### Scenario: Browse and fold
- **WHEN** the collection contains unfiled bookmarks and empty or populated folders
- **THEN** unfiled rows appear first and each folder has a Git-style collapsible header with its bookmark count
- **AND** bookmark titles use plain bounded text, the globe requires no external request, and empty folders remain manageable

#### Scenario: Search across folded folders
- **WHEN** the person enters a case-insensitive title-or-URL substring search while some folders are folded
- **THEN** matching bookmarks appear across every folder with matching counts, and nonmatching sections are omitted
- **AND** clearing the search restores the prior folds without changing the saved collection

#### Scenario: Empty or unmatched collection
- **WHEN** the collection is empty or the active search has no matches
- **THEN** the panel uses the standard empty-state presentation with appropriate concise wording
- **AND** header New folder and applicable Browser Add bookmark remain available

### Requirement: Current-page bookmark toggle in Other
Browser's three-dots menu SHALL place Add bookmark or Remove bookmark for the current page in Other, following the shared polished menu structure. The action SHALL operate on the captured supported HTTP(S) URL and confirmed title, with hostname fallback, and reject blank, credential-bearing, unsupported or superseded page targets.

#### Scenario: Add and remove current page
- **WHEN** the person opens Other on an unbookmarked valid current page and chooses Add bookmark
- **THEN** one entry for the canonical URL is saved at top level with the page title or hostname fallback
- **AND** the same URL in any Browser pane shows Remove bookmark and that action removes the matching entry without creating duplicates

#### Scenario: Stale or unsupported page
- **WHEN** a menu callback outlives its captured page, pane or enable generation, or the current address is unsupported
- **THEN** it adds or removes no bookmark and cannot substitute the newer page's URL

### Requirement: Bookmark navigation and context menus
Clicking a bookmark SHALL navigate the current Browser pane. Its shared context menu SHALL offer Open in new tab, Open in split view, Rename, Move to folder and Delete in that order. New-tab and split actions SHALL use normal native mechanisms and independent Browser page ownership; stale, unsupported or uncertain actions SHALL never replay or target another pane.

#### Scenario: Open in current Browser
- **WHEN** the person clicks a bookmark in an active Browser context
- **THEN** the captured current Browser pane navigates once to its saved URL, without creating or changing another tab

#### Scenario: Open in new tab
- **WHEN** the person chooses Open in new tab for a bookmark
- **THEN** a new Browser tab in the captured current space opens its URL while the original page remains intact

#### Scenario: Open in split view
- **WHEN** the person chooses Open in split view for a bookmark
- **THEN** Herdr's normal split creates an independent Browser pane to the right of the captured current Browser pane and loads the bookmark
- **AND** the existing page and neighboring work are preserved without a terminal substitute or manual document editing

#### Scenario: Keyboard, retirement or missing capability
- **WHEN** a menu is operated by keyboard, dismissed, superseded by navigation or used on a host missing the required action
- **THEN** shared focus/dismissal conventions apply, retired callbacks do nothing and unsupported actions report concise refusal
- **AND** no uncertain navigation is retried and no different destination is substituted

### Requirement: Non-destructive folder management
The panel header SHALL offer New folder. Bookmark Rename, Move to folder and Delete SHALL change only the captured entry; Move SHALL offer existing folders, Top level and New folder. Folder context menus SHALL offer Rename and Delete. Deleting a folder SHALL move all its bookmarks to top level, never delete them.

#### Scenario: Create, rename and move
- **WHEN** the person creates or renames a folder or bookmark, or moves a bookmark to an existing folder or Top level
- **THEN** the confirmed change appears in all views without changing unrelated entries
- **AND** cancel, Escape or invalid blank names commit nothing

#### Scenario: Move into a new folder
- **WHEN** New folder is chosen from Move to folder and a valid name is confirmed
- **THEN** the folder and captured bookmark's membership are committed together without a partial move

#### Scenario: Delete a bookmark
- **WHEN** Delete is chosen from a bookmark's context menu
- **THEN** only that bookmark is deleted, and the folder remains with its updated count

#### Scenario: Delete a populated folder
- **WHEN** Delete is chosen from a populated folder's Rename/Delete context menu
- **THEN** the folder disappears and every bookmark it contained appears at top level with its identity, title and URL preserved
- **AND** no bookmark or page is silently deleted or closed
