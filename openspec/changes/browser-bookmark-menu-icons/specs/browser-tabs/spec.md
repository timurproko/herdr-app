# Browser bookmark polish

## MODIFIED Requirements

### Requirement: Per-tab Browser display controls
Browser SHALL reuse Spaces' shared menu rows, divider and stable content-fit width, with the bookmark action first, then Zoom, Quality and Other. Quality SHALL show only Low, Medium, High or Max with a reserved check; unavailable choices SHALL disable without hints. Zoom SHALL affect only the page and Quality only capture, not layout/input. Choices SHALL persist locally without portable browsing data.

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
- **AND** the first row is Add bookmark or Remove bookmark with an outline or filled shared star, followed by the Spaces divider, Zoom, Quality, and Other containing Show FPS then Open in system browser, retaining their current enablement and actions

### Requirement: Current-page bookmark toggle in Other
Browser's three-dots menu SHALL place Add bookmark or Remove bookmark for the current page as its first row, with the shared outline/filled star icon and Spaces divider below it. The action SHALL operate on the captured supported HTTP(S) URL and confirmed title, with hostname fallback, and reject blank, credential-bearing, unsupported or superseded page targets.

#### Scenario: Add and remove current page
- **WHEN** the person opens Browser options on an unbookmarked valid current page and chooses Add bookmark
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
- **AND** an empty or nonready live Browser uses its normal address-navigation startup route, without a duplicate sidebar readiness notice; genuine launch errors remain in the Browser pane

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

#### Scenario: Consistent leading action icons
- **WHEN** a bookmark context menu opens at 100% or 130% app zoom
- **THEN** its rows use shared leading slots with tab-plus, exact terminal split-right, pencil, folder and trash glyphs, with standard neutral shared-menu Delete styling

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

#### Scenario: Folder action icons
- **WHEN** folder actions or the panel options menu opens
- **THEN** Rename and Delete use the same pencil/trash glyphs as bookmark actions and New folder uses the existing folder-plus glyph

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

#### Scenario: Aligned search and panel options
- **WHEN** the Bookmarks panel is shown at 100% or 130% zoom
- **THEN** search text and caret share Git Open label's left edge and the shared strip height and bottom divider
- **AND** the options trigger sits at Git's strip trailing axis, search takes the remaining width, and the header retains Refresh and Close
- **AND** the panel title and picker use the shared outline star while bookmark site fallback icons remain globes

### Requirement: Safe automatic Browser tab titles
Unnamed, unambiguous Browser tabs SHALL display the loaded main document's title, updating on title changes. Empty tabs SHALL display Browser; loading navigations SHALL retain the established title until a new title arrives or a committed untitled page supplies its hostname. Explicit native names SHALL win, including legacy Browser names. Page text SHALL be bounded, sanitized plain text using existing ellipsis; automatic labels SHALL not rename Core tabs or steal focus.

#### Scenario: Navigation and changing page title
- **WHEN** an unnamed Browser tab loads, changes main-frame document.title or navigates to a blank/untitled page
- **THEN** its label follows the current session/navigation state with title, Browser or hostname as appropriate, including its drag preview
- **AND** control/bidi format characters are stripped, length is bounded to 256 Unicode characters and no markup executes; the pane header stays Browser

#### Scenario: User name and legacy restoration
- **WHEN** F2, Rename tab or another client sets an explicit name, or a legacy named Browser tab is restored
- **THEN** that name is preserved without inferring who originally set Browser; clearing the explicit name restores automatic titles
- **AND** new/restored unnamed tabs use GUI-local session metadata even in remote spaces, without tab selection, remote browser startup or Core name mutation

#### Scenario: Navigation title continuity
- **WHEN** bookmark, address, link, Back/Forward or reload navigation starts on a titled page
- **THEN** the old title remains through loading, the confirmed new title or committed untitled-page hostname replaces it, and Browser never flashes between loaded pages
- **AND** a superseded title read cannot overwrite the current navigation

## ADDED Requirements

### Requirement: Separate local Browser Requirements
Browser Requirements SHALL show one local-computer note and separate Node.js and Edge or Chrome status rows with standard name/description styling. Node SHALL reuse Crew's shared Node.js20+ requirement contract on the GUI-local route. Edge or Chrome SHALL require a found executable and positive launch evidence from the shared disposable-profile probe. Absent or unknown launch evidence SHALL remain Not checked. All ready SHALL require both rows ready.

#### Scenario: Explicitly local independent checks
- **WHEN** Requirements is checked while any local or remote Settings machine is selected
- **THEN** both checks target this computer, Node.js uses the shared minimum-version logic and Edge or Chrome consumes the shared probe without a second launch
- **AND** one short location note precedes the two name/description rows

#### Scenario: Executable present but launch unavailable or unknown
- **WHEN** a browser executable exists but verified launch evidence is unavailable or absent
- **THEN** its row says Unavailable or Not checked and the summary never says All ready
- **AND** the existing profile-retention result remains available independently of launch readiness
