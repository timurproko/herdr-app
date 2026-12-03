# browser-tabs Specification

## Purpose

Let the person browse pages inside optional central Herdr tabs and judge screencast performance while keeping browser processes, profiles and frame files privately owned by the GUI client.

## Requirements

### Requirement: Optional packaged Browser plugin
The customization SHALL ship Browser as an independently switchable, initially disabled plugin through its normal generated plugin and mod packages. Enabling SHALL require no separate installer or agent configuration. Disabling SHALL remove opening entrypoints, stop browser work and release browser resources without deleting the private profile or unrelated preferences.

#### Scenario: Enable and open
- **WHEN** the person enables Browser in Settings → Plugins
- **THEN** Open Browser appears in the command palette and + menu without installing another mod
- **AND** Files, Git and sidebar selection remain unchanged

#### Scenario: Disable with existing tabs
- **WHEN** Browser is disabled while Browser tabs are open or connecting
- **THEN** those tabs stop displaying web content and forwarding input, and release owned browser resources
- **AND** stale callbacks cannot create new browser sessions or restart the service
- **AND** the private profile and other plugins' preferences remain intact

### Requirement: Central browser tabs with URL input
Open Browser SHALL create a new central tab through `tab.new`, not an overlay or sidebar. The tab SHALL contain an address bar and accept an optional `url` prop. Every explicit open SHALL own a separate browser page context; script-created Browser tabs SHALL honor the same plugin enablement gate.

#### Scenario: Open twice and navigate
- **WHEN** the person invokes Open Browser twice in an available space
- **THEN** two independent central tabs open, initially blank with usable address bars
- **AND** typing a URL and submitting navigates only that tab's page

#### Scenario: Script URL and unsupported destination
- **WHEN** a script calls `tab.new` with mod `custom-browser` and props containing a supported URL
- **THEN** that enabled Browser tab opens the requested page
- **AND** malformed or unsupported addresses produce concise feedback without executing shell text

#### Scenario: No usable space
- **WHEN** an opening entrypoint has no valid captured destination space
- **THEN** it refuses without creating a terminal, choosing a different space or starting a browser

### Requirement: Screencast and direct input forwarding
Browser tabs SHALL retain headless Edge/Chrome CDP screencast-to-image rendering and forward pointer, wheel, key and clipboard actions to their owned page. Resizing SHALL preserve correct image-to-page input coordinates. A disconnected or retired page SHALL accept no further input and SHALL expose concise recovery feedback rather than a false working state.

#### Scenario: Resize and interact
- **WHEN** a page is resized, clicked, scrolled and typed into
- **THEN** image sizing and forwarded coordinates target the same page content
- **AND** ordinary editing keys and explicit copy/paste work without terminal-input injection

#### Scenario: Browser exits during input
- **WHEN** the owned browser exits or its connection is lost
- **THEN** pending requests settle within bounded deadlines and the tab stops input forwarding
- **AND** recovery requires an explicit action rather than replaying uncertain navigation or input

### Requirement: GUI-local guarded browser ownership
The browser companion SHALL execute on the GUI client even when a remote space is selected. It SHALL use guarded startup, owner locking and expiring leases, start only for enabled Browser tabs and terminate its owned browser when the last tab closes. Hidden but open tabs SHALL retain ownership. Crash recovery SHALL affect only this plugin's processes and files.

#### Scenario: Remote space selected
- **WHEN** Open Browser is invoked while a connected remote space is active
- **THEN** the browser and its profile still run on the GUI client, with no SSH or remote companion startup
- **AND** localhost URLs refer to that client without implicit preview rerouting

#### Scenario: Last tab closes
- **WHEN** one of several Browser tabs closes
- **THEN** its page and frame files are released while remaining tabs continue
- **WHEN** the last Browser tab closes
- **THEN** the owned browser and companion stop and runtime frame files are removed

#### Scenario: App termination and reload
- **WHEN** an app crash or abandoned tab prevents normal release
- **THEN** lease expiry terminates abandoned owned work without killing a user's other browser
- **AND** mod reload or multiple mounts cannot create duplicate uncontrolled owners

### Requirement: Plugin-private browser transport and profile
CDP SHALL use a private pipe or an unpredictable loopback endpoint restricted to this plugin, never a fixed unauthenticated debugging port or wildcard remote origins. The browser SHALL use a separate private profile under the resolved Herdr app home. Transport credentials and profile data SHALL NOT enter portable preferences, public logs, source files or Claude configuration.

#### Scenario: Browser startup
- **WHEN** Browser starts Edge or Chrome
- **THEN** it does not reuse the person's normal browser profile or attach to an arbitrary existing debugger
- **AND** no fixed debugging port or `--remote-allow-origins=*` flag is used

#### Scenario: Untrusted connection
- **WHEN** a web page or unauthenticated client attempts the plugin's transport
- **THEN** it cannot issue browser operations or receive frames
- **AND** ownership validation refuses stale or other-tab target identifiers

### Requirement: Bounded private frame storage
Frames SHALL be written only beneath the resolved Herdr app home, never the source checkout. File count, individual size and pending frame work SHALL be bounded per tab, including on reload and interrupted writes. Cleanup SHALL remove only proven owned frames, protect still-displayed frames until replacement and preserve unknown files.

#### Scenario: Long animation and reload
- **WHEN** a page continuously animates and its Browser mod reloads
- **THEN** frame files and queued work stay within documented bounds without growing indefinitely
- **AND** a partially written or removed image does not replace a confirmed frame

#### Scenario: Ownership conflict
- **WHEN** startup or cleanup encounters an unknown file or conflicting service owner
- **THEN** it refuses unsafe adoption or deletion and reports concise failure

### Requirement: Measured frame throughput
Each Browser tab SHALL show unobtrusive measured published frames per second in a fixed slot, not a configured target or proof of presentation. Capture and publication work SHALL stay bounded without dropped acknowledgements. Default capture and pacing SHALL follow measured sharpness and interactive throughput; documentation SHALL distinguish capture, publication, decode and observed presentation and explain the remaining host ceiling.

#### Scenario: Animated and idle pages
- **WHEN** frames arrive during animation and then stop on a static page
- **THEN** the readout reflects accepted distinct frames over elapsed time and decays to zero while idle
- **AND** it does not report the configured maximum as measured throughput

#### Scenario: Performance handoff
- **WHEN** the implementation is reported
- **THEN** evidence identifies host version, workload, viewport, interval, duration and measured FPS for the baseline and lower-interval trials
- **AND** it distinguishes received, published and actually observed host behavior, reporting any unavailable measurement honestly

#### Scenario: Real-page and Quality comparison
- **WHEN** throughput is profiled before and after the fixes
- **THEN** the report compares the deterministic animation fixture and a real content-heavy page during scrolling and hover, for each Quality at available native scales, with unsupported display/app scales stated explicitly
- **AND** it reports frame sizes and stage timings for CDP arrival, base64/JPEG handling, file/wrapper work, host load/decode, repaint and acknowledgement round trip
- **AND** it explains the dominant costs reduced, sharpness tradeoffs, any unmeasurable stage and the remaining attainable ceiling without promising a minimum site FPS

### Requirement: Upstream attribution and limited scope
Adapted upstream code SHALL retain its complete MIT license and attribution beside the vendored code and in its shipped package. Browser SHALL omit upstream MCP, agent-driving tools and installer behavior. Documentation SHALL state enable/open instructions and IME, file-picker and download limits without promising unsupported native browser capabilities.

#### Scenario: Package and documentation inspection
- **WHEN** Browser is built and its documentation is read
- **THEN** attribution identifies the upstream repository and pinned revision with its original license
- **AND** no MCP server, agent automation tools, Claude configuration edit, Lavish reroute, sidebar contribution or native Herdr change is installed
- **AND** the person can find Settings → Plugins → Browser and Open Browser instructions plus the script URL-prop example and known input/download limits

### Requirement: Consistent Browser chrome
Browser SHALL display its globe icon and the name Browser in pane headers and its globe icon in tabs using existing header/tab geometry. Open Browser SHALL occupy a separate final group below both worktree actions in the + menu. Blank Browser pages SHALL omit redundant address instructions. The fps slot SHALL have fixed width so changing digits cannot shift neighboring controls.

#### Scenario: Open and inspect Browser
- **WHEN** the person opens + and then a blank Browser tab
- **THEN** Open Browser follows New worktree and Open worktree after a separator, the pane header reads Browser with its globe, and the tab has the same globe
- **AND** the page has no duplicate Type a URL instruction and fps changes do not move the address field or menu button

### Requirement: Per-tab Browser display controls
Browser SHALL place a three-dots button after fps with the Spaces header's glyph, size, hover and menu dismissal behavior. Its menu SHALL offer a Zoom icon/label with minus, percentage and plus controls, and Low, Medium, High and Max Quality choices. Zoom SHALL affect only the current page; Quality SHALL affect capture fidelity, not layout or input coordinates. Choices SHALL persist locally per tab without storing browsing data in portable preferences.

#### Scenario: Change controls and reopen
- **WHEN** the person changes Zoom and Quality, dismisses the menu, and recreates the same Browser tab view or restarts the app with that tab restored
- **THEN** the choices remain applied to that tab, other tabs and app zoom remain unchanged, and the documented local store contains only bounded display choices and tab identity
- **AND** the Zoom row matches the supplied reference layout, with circular minus/plus targets and a stable percentage slot

#### Scenario: Remembered Quality for new tabs
- **WHEN** the person chooses a Quality level and opens another Browser tab
- **THEN** the new tab starts at that last explicitly chosen Quality and 100% page Zoom
- **AND** existing tabs keep their own choices; High is used only before any remembered Quality exists

#### Scenario: Menu dismissal and retired page
- **WHEN** the person clicks the menu trigger again, clicks outside, presses Escape, or activates a callback after its tab is retired
- **THEN** the menu follows shared dismissal/focus conventions and a retired callback changes no page or saved choice

### Requirement: Scale-correct page geometry and sharp capture
Browser SHALL size the page viewport to the visible pane and map pointer coordinates through the actual rendered frame rectangle into viewport CSS pixels. App/display scale, page zoom and capture scale SHALL remain distinct. The default capture SHALL retain sharp text at scaled-display resolution without unintended upscaling or right-edge cropping. Quality changes SHALL preserve page layout and the pointer's target.

#### Scenario: Corners and centre across scales
- **WHEN** native clicks target the four corners and centre of a local grid at available native host scales (at least 100% and 130% app zoom with OS DPI recorded), at several page zooms and at every Quality level
- **THEN** the grid reports the intended cell and a received-coordinate crosshair under the pointer within native pixel-rounding tolerance
- **AND** the rightmost and bottommost page content remain visible, including after resize or a Quality change

#### Scenario: Letterboxing or pending resize
- **WHEN** the displayed frame is letterboxed or a replacement for a changed viewport is not ready
- **THEN** clicks and hover use the displayed frame's own geometry and generation, never a mismatched new viewport
- **AND** pointer events outside its content rectangle do not target the page

### Requirement: Reliable hover and iframe pointer input
Browser SHALL forward unpressed pointer movement for page hover, tooltips, menus and supported cursor feedback using the same geometry as clicks. Movement SHALL be coalesced without an unbounded queue or starving frame acknowledgements. Press/release pairing, focus, button state and click count SHALL remain correct, including cross-origin out-of-process iframe targets.

#### Scenario: Hover and input saturation
- **WHEN** the pointer moves rapidly without a pressed button over a hover-responsive page while frames and other input are active
- **THEN** the latest hover target is delivered with bounded work, tooltips and hover menus respond, and frame acknowledgements continue
- **AND** motion coalescing never reorders or loses a required press/release pair

#### Scenario: Reserved acknowledgement progress
- **WHEN** an authenticated connection has one slow input operation and a full bounded input queue
- **THEN** one exact-frame acknowledgement can progress independently without admitting parallel input or losing ownership checks
- **AND** resize may cancel a paced pending frame safely, and rejected messages cannot unlock a lane owned by another request

#### Scenario: Accepted press reaches release under saturation
- **WHEN** an accepted press is awaiting its response and the ordinary input queue fills before mouse-up
- **THEN** a bounded single-use release reservation admits exactly one matching up in FIFO order after its down
- **AND** rapid successive gestures retain separate reservations without replaying uncertain actions

#### Scenario: Resize before replacement frame
- **WHEN** a viewport resize begins during an accepted press and mouse-up occurs before the replacement frame arrives
- **THEN** off-content release cleanup completes before the viewport generation advances, with no stuck button or outside click

#### Scenario: Leave hover and stop on a new cursor
- **WHEN** the pointer leaves a hovered page for Browser chrome, or stops on a new cursor target within the cursor-query throttle
- **THEN** one latest off-content move clears hover without outside-click admission, and one trailing query delivers the final cursor
- **AND** cursor work from retired tabs, replaced sockets/sessions, navigation epochs or older viewport generations cannot update the view

#### Scenario: Cross-origin iframe checkbox
- **WHEN** native clicks target a local cross-origin iframe checkbox, including an independently verified out-of-process iframe, at supported scales and page zooms
- **THEN** the intended checkbox toggles once with correct received coordinates, focus and down/up pairing
- **AND** retiring or navigating that iframe invalidates stale target/session routing

#### Scenario: Automated browser refused by a site
- **WHEN** a site still refuses the headless/automated browser after correct input is demonstrated
- **THEN** documentation states that limit plainly and describes honest alternatives such as an external browser or separately evaluated headed off-screen operation
- **AND** no user-agent/fingerprint spoofing, hidden automation flags or challenge-solving bypass is added

### Requirement: Flicker-free frame replacement
Browser SHALL minimize visible blanking with bounded stacked image buffers, keeping previous frames mounted beneath replacements during loading and across tab switches or menus. It SHALL never deliberately unmount the only retained image during replacement. Native cache blanking that cannot be prevented through supported APIs SHALL be measured and disclosed rather than claimed absent.

#### Scenario: Continuous animation and delayed decode
- **WHEN** animation replaces frames while a next image load is delayed or fails
- **THEN** previous image layers remain mounted underneath the candidate and rotate only after a bounded overlap or a newer frame arrives
- **AND** the failure does not leak files or block all subsequent replacement attempts
- **AND** observed native-cache blank samples are counted separately from deliberate image unmounts

#### Scenario: Native presentation proof
- **WHEN** frame replacement is evaluated in a disposable host
- **THEN** continuous or high-cadence timestamped presentation samples report blank intervals and actual visible updates separately from publication counts
- **AND** unavailable decode callbacks are not a completion gate: the implementation uses supported stacked buffers, and reports residual blanking and the conditions that cause it

### Requirement: Unwatched private frame cache
Transient frame files SHALL live under private app data, outside watched mod/asset directories, so frame writes do not evict still-visible image resources. Crash recovery SHALL remove only manifest/hash-proven owned files, including compatible stale legacy frame caches, and preserve unknown or modified data.

#### Scenario: Publish without asset invalidation
- **WHEN** Browser repeatedly writes replacement frames and opens a menu over the page
- **THEN** the writes do not enter the host's watched mod tree or invalidate retained frame images as edited assets

#### Scenario: Legacy cache recovery
- **WHEN** startup encounters frame caches from the previous watched-mod location
- **THEN** only unchanged manifest-recorded files of a proven dead owner are retired and unknown, modified or live-owner files remain untouched
