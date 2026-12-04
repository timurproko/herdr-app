# browser-tabs Specification

## Purpose

Let the person browse pages inside optional central Herdr tabs and judge screencast performance while keeping browser processes, profiles and frame files privately owned by the GUI client.

## Requirements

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
Each Browser tab SHALL offer initially hidden FPS of distinct current frames delivered to the view after coalescing, not publication counts. Rates SHALL decay to zero while idle; only no Browser frame source SHALL show unavailable. The description SHALL warn that on-screen rate may be lower. Capture, publication and acknowledgement work SHALL remain bounded. Reports SHALL distinguish pipeline stages from observed presentation, with uncertainty and host limits.

#### Scenario: Animated and idle pages
- **WHEN** the person enables Show FPS and frames arrive during animation and then stop on a static page
- **THEN** the numeric readout reflects distinct current frames handed to the view after coalescing over elapsed time and decays to zero while idle
- **AND** it does not report the configured maximum, received files, preloads or publication count as view delivery

#### Scenario: Coalesced and retained image snapshots
- **WHEN** several frames arrive or decode before the host requests the next current-image view snapshot
- **THEN** only distinct current images included in returned snapshots count, not overwritten promotions, retained fallback layers, duplicate renders, ACKs or layout callbacks
- **AND** stale viewport/generation work and navigation's retained old image cannot inflate the new source's rate

#### Scenario: Performance handoff
- **WHEN** the implementation is reported
- **THEN** evidence identifies host version, workload, viewport, interval, duration and measured FPS for the baseline and lower-interval trials
- **AND** it distinguishes received, published and actually observed host behavior, reporting any unavailable measurement honestly

#### Scenario: Real-page and Quality comparison
- **WHEN** throughput is profiled before and after the fixes
- **THEN** the report compares the deterministic animation fixture and a real content-heavy page during scrolling and hover, for each Quality at available native scales, with unsupported display/app scales stated explicitly
- **AND** it reports frame sizes and stage timings for CDP arrival, base64/JPEG handling, file/wrapper work, host load/decode, repaint and acknowledgement round trip
- **AND** it explains the dominant costs reduced, sharpness tradeoffs, any unmeasurable stage and the remaining attainable ceiling without promising a minimum site FPS

#### Scenario: Input-to-visible response
- **WHEN** responsiveness is compared between the baseline and candidate capture/input policies
- **THEN** hover and scroll input-to-first-visible-change p50 and p95 are reported separately from input acknowledgements and FPS
- **AND** sampling uncertainty, blank or backwards samples and the image-streaming ceiling are disclosed; a faster incoherent stream is not accepted as an improvement

#### Scenario: Presentation cannot be observed by the mod
- **WHEN** the installed host exposes no supported frame-correlated presentation feedback
- **THEN** Show FPS retains a numeric view-delivery readout with tooltip and accessible wording “Frames delivered to the view; on-screen rate may be lower.”, without claiming compositor presentation
- **AND** only when no Browser frame source exists does the fixed-width slot show `— fps`; an available but idle source shows `0.0 fps`
- **AND** private proof reports still provide independently sampled visible updates and separate publication diagnostics without enabling production screen capture

#### Scenario: Static scroll and video budget
- **WHEN** the pipeline is measured before optimization and compared with the candidate
- **THEN** static text, controlled scrolling and a changing video page are profiled at Low, Medium, High and Max with frame sizes, p50/p95 stage budgets and throughput
- **AND** browser capture/encode, CDP pipe transfer, file write, host reload/decode and paint are identified as directly timed, jointly bounded or unavailable, never invented as separate timings
- **AND** actual 100% and 200% OS scales are measured when available, with emulated density and app zoom reported separately

#### Scenario: Thirty-frame target and supported-host ceiling
- **WHEN** changing content is evaluated at High
- **THEN** the candidate targets sustained 30 coherent displayed updates per second without treating static repeated paints as new displayed frames
- **AND** if supported host images cannot sustain that rate, the delivered best measured improvement includes repeated baseline/candidate trials, the measured limiting budget and the host change needed to lift it
- **AND** 30 fps is not claimed from publication counts, undersampled screen observations or a single peak

### Requirement: Upstream attribution and limited scope
Adapted upstream code SHALL retain its complete MIT license and attribution beside the vendored code and in its shipped package. Browser SHALL omit upstream MCP, agent-driving tools and installer behavior. Documentation SHALL state enable/open instructions and IME, file-picker and download limits without promising unsupported native browser capabilities. Separately enabled integrations SHALL NOT duplicate its service or weaken these boundaries.

#### Scenario: Package and documentation inspection
- **WHEN** Browser is built and its documentation is read
- **THEN** attribution identifies the upstream repository and pinned revision with its original license
- **AND** no MCP server, agent automation tools, Claude configuration edit or native Herdr change is installed
- **AND** Browser alone installs no Lavish reroute or sidebar contribution beyond optional Browser bookmarks; separately enabled plugins may contribute through shared integration contracts
- **AND** the person can find Settings → Plugins → Browser and Open Browser instructions plus the script URL-prop example and known input/download limits

### Requirement: Consistent Browser chrome
Browser SHALL display its globe icon and the name Browser in pane headers and its globe icon in tabs using existing header/tab geometry. Open Browser SHALL occupy a separate final group below both worktree actions in the + menu. Blank Browser pages SHALL omit redundant address instructions. FPS SHALL occupy no Browser toolbar space, whether Show FPS is enabled or hidden.

#### Scenario: Open and inspect Browser
- **WHEN** the person opens + and then a blank Browser tab
- **THEN** Open Browser follows New worktree and Open worktree after a separator, the pane header reads Browser with its globe, and the tab has the same globe
- **AND** the page has no duplicate Type a URL instruction and FPS toggles or changing digits cannot move the address field or menu button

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

### Requirement: Scale-correct page geometry and sharp capture
Browser SHALL size the page viewport to the visible pane and map input through the actual frame rectangle into CSS pixels. App/display scale, page zoom and capture scale SHALL remain distinct. Capture SHALL account for the current host monitor and actual encoded pixels, avoiding unintended upscaling or cropping. Unknown monitor mappings and capped output SHALL be disclosed rather than called exact physical capture. Quality SHALL preserve layout and input targets.

#### Scenario: Corners and centre across scales
- **WHEN** native clicks target the four corners and centre of a local grid at available native host scales (at least 100% and 130% app zoom with OS DPI recorded), at several page zooms and at every Quality level
- **THEN** the grid reports the intended cell and a received-coordinate crosshair under the pointer within native pixel-rounding tolerance
- **AND** the rightmost and bottommost page content remain visible, including after resize or a Quality change

#### Scenario: Letterboxing or pending resize
- **WHEN** the displayed frame is letterboxed or a replacement for a changed viewport is not ready
- **THEN** clicks and hover use the displayed frame's own geometry and generation, never a mismatched new viewport
- **AND** pointer events outside its content rectangle do not start a page gesture; an already-admitted held gesture continues through window-delivered moves using its original coordinate mapping until release or explicit cleanup

#### Scenario: Monitor move and fractional scale
- **WHEN** the host window moves between available monitors with different effective DPI or uses a fractional scale
- **THEN** capture updates to the current monitor without using a stale startup system-DPI value as exact evidence
- **AND** native text crops compare each tier with a real browser at matched zoom, recording physical pixels, actual OS scales, caps and any unavailable monitor/filter proof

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
- **THEN** documentation states the observed refusal plainly and offers the system-browser alternative without guaranteeing site acceptance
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

### Requirement: Explicit system-browser alternative
Browser SHALL offer one-click Open in system browser for the current supported HTTP(S) page through the host's normal external-open action. It SHALL not transfer cookies, open automatically or forward unsupported/credential-bearing URLs.

#### Scenario: Embedded page refused or ordinary explicit open
- **WHEN** the person chooses Open in system browser for a valid current page, including a site that still refuses the embedded browser
- **THEN** the GUI client's system browser receives that URL without remote browser startup, automatic retry or a claimed shared login/clearance

### Requirement: Quiet Browser startup
Browser SHALL omit startup text and redundant body Loading placeholders. Empty content SHALL remain blank until a frame arrives, without false frame-failure notices. Startup SHALL attempt bounded safe recovery before showing one cause-specific failure with Retry. A retained good frame SHALL remain visible during recovery. Missing dependencies SHALL be distinguished from ownership, launch, restore and companion-update failures.

#### Scenario: Fast or slow start
- **WHEN** an enabled Browser tab starts quickly or remains connecting
- **THEN** no Starting the local browser message or delayed replacement text appears; the loading line provides progress instead
- **AND** recovery exhaustion provides one plain actual-cause message and a working Retry action, not generic Check Requirements text when dependencies are available

#### Scenario: Copy startup diagnostics
- **WHEN** a cold blank tab or explicit reconnect fails before acquiring a page
- **THEN** the pane offers Copy diagnostic for a short allowlisted reason-code and step line, alongside working Retry
- **AND** that line contains no personal paths, transport credentials, cookie contents or browsing history

#### Scenario: New view encounters an old companion
- **WHEN** startup metadata or the authenticated worker reply has a missing or incompatible protocol or source revision
- **THEN** the view acquires no page and declares no readiness until safe retirement and replacement of the proven owned companion complete
- **AND** it preserves the private profile without killing a foreign or unproven worker, restarting the desktop or replaying input
- **AND** a compatible recovered worker accepts fractional viewports and the physical Quality/display/title contract before input readiness
- **AND** uncertain ownership produces one specific refusal with Retry rather than an unsafe process action
- **AND** a replacement that cannot safely load compatible code explicitly asks to restart Herdr, preserving bookmarks and the saved profile

#### Scenario: Empty-tab frame lifecycle
- **WHEN** a new tab has no requested page and its initial capture or viewport setup runs
- **THEN** it remains a usable blank page without A browser frame could not be displayed
- **AND** subsequently submitting an address can publish frames and forward input normally

#### Scenario: Consistent themed empty content
- **WHEN** a Browser tab first paints, connects and becomes ready without a requested page in a light or dark theme
- **THEN** the page area keeps the theme's standard pane/content background throughout, without a grey-to-black or hard-coded-colour transition
- **AND** a loaded page can paint its own content normally

#### Scenario: Genuine page failure
- **WHEN** an explicitly requested page has a real navigation, transport or frame failure
- **THEN** its existing error/recovery presentation remains available rather than being hidden by an empty-tab exception
- **AND** a retained good frame is preserved under existing rules

### Requirement: Higher fidelity tiers and schema migration
Quality SHALL offer inexpensive Low, old-Max-equivalent Medium, lossless physical-resolution High and bounded 2x-physical idle-refined Max, without changing layout. Effective caps SHALL be disclosed. The client-local schema SHALL map old Max to Medium for per-tab and remembered choices, preserve Zoom and unknown schemas, and use High when no saved Quality exists without replacing an explicit saved choice.

#### Scenario: Choose each tier
- **WHEN** the person chooses a tier on an uncapped supported display
- **THEN** Low uses 0.5x/JPEG60, Medium uses 1x/JPEG100, High uses lossless native-target PNG, and Max adds a 2x-physical lossless idle refinement over its native-resolution motion image
- **AND** extra source pixels and visible fidelity are checked rather than inferred from requested device scale alone

#### Scenario: Old choices and newer snapshots
- **WHEN** a version-1 display record is first read
- **THEN** Low maps to Low and Medium, High and Max map to Medium in both saved tabs and remembered Quality, with the old Medium/High cost changes documented
- **AND** Zoom remains, unsupported versions are preserved, stale contexts cannot overwrite newer migrated intent, and no display record stores URLs, titles, cookies or history

#### Scenario: Bounded refinement and motion
- **WHEN** renewed input, navigation or viewport replacement makes a pending Max refinement obsolete
- **THEN** it cannot replace the current generation or block input, and capture/file/decoded-pixel work stays bounded
- **AND** no idle screenshot loop runs on a static page and no capped image is falsely reported as 2x

#### Scenario: Unsaved default and explicit preservation
- **WHEN** no saved Quality exists, including a supported record containing only Show FPS or Zoom intent
- **THEN** the unchosen Quality fallback is High
- **AND** any explicit supported Low, Medium, High or Max choice and existing per-tab choice survives restart and unrelated FPS/Zoom changes

### Requirement: Motion-adaptive bounded input and capture
Browser SHALL keep input and exact-frame acknowledgements progressing independently of frame preparation and idle refinement. It SHALL coalesce wheel bursts within gesture/generation barriers and restore chosen settled fidelity after transient input or content motion without saving the transient tier. Lower pacing and cheaper handoff SHALL preserve coherent replacement, bounded work and current-viewport geometry.

#### Scenario: Scroll burst and stop
- **WHEN** wheel input bursts while capture is busy and then becomes quiet
- **THEN** one active and one bounded summed pending wheel preserve gesture/modifier/generation order and press/key/navigation barriers
- **AND** a cheaper motion capture returns to the selected fidelity after quiet without losing release cleanup, starving ACKs or creating a stale refined image

#### Scenario: Hover and lower pacing
- **WHEN** cursor queries or a lower publication interval are active
- **THEN** input does not wait behind unrelated cursor/frame work and final cursor identity guards remain effective
- **AND** any selected lower pacing has measured coherent-visible results without introducing backwards or blank-frame regressions

#### Scenario: Autonomous content motion
- **WHEN** a video or animated page changes continuously without wheel or drag input
- **THEN** the measured adaptive policy can reduce capture cost without changing CSS layout, pointer mapping, saved Quality or browser identity
- **AND** motion detection and settling remain bounded and do not repeatedly restart capture on unchanged static content

#### Scenario: Replacement races and slow host images
- **WHEN** capture mode, viewport, navigation or tab generation changes while a file write or host image load is outstanding
- **THEN** stale work cannot replace a newer generation, unlock another frame's acknowledgement or remove the only retained image
- **AND** slower image preparation retains bounded latest demand and owned-file protection rather than queuing an unbounded stream

### Requirement: Client-wide optional FPS presentation
Show FPS SHALL be a standard checked option under Other, initially off including after upgrade, remembered client-wide and excluded from portable preferences. When on and a Browser tab is active, its measured value SHALL appear only in a fixed-width bottom-status-bar item immediately after machine, with a small fitting icon and ordinary status-item styling. Hidden or non-Browser contexts SHALL reserve no FPS space or FPS-only repeating timer. The Browser toolbar SHALL contain no FPS readout.

#### Scenario: Toggle across tabs and restart
- **WHEN** the person toggles Show FPS, visits another Browser tab and restarts the app
- **THEN** the client-wide choice remains, off removes the status item and its gap, and the three-dots button stays at the toolbar's right edge
- **AND** enabling shows the active Browser's fixed status slot while hidden readout work cannot keep an otherwise unnecessary timer alive

#### Scenario: Switch between Browser and another program
- **WHEN** Show FPS is enabled and the person switches between Browser tabs with different frame rates, then to a non-Browser tab
- **THEN** the item uses only the active Browser's current measured rate, immediately following machine, and disappears on the non-Browser tab
- **AND** closing/disabling Browser or retiring its instance cannot leave a stale value or substitute another tab's rate

#### Scenario: Stable status geometry and idle value
- **WHEN** the active Browser's value changes between zero, one-digit and multiple-digit rates or becomes idle
- **THEN** the icon/value slot keeps a fixed width and neighboring status items do not jitter or repeatedly hide/reveal on numeric updates
- **AND** the measured value decays to `0.0 fps` while its frame source exists, retaining the meaning distinct current frames delivered to the view after coalescing rather than compositor FPS

### Requirement: Shared bounded Browser loading line
Browser SHALL reuse Git's shared thin under-header breathing-line visuals and reduced-motion behavior for start and main-frame navigation/reload. The line SHALL overlay the toolbar/page boundary without layout shift and stop on completion, failure, retirement or a bounded loading deadline. Network idle SHALL NOT be required for completion.

#### Scenario: Start and page load lifecycle
- **WHEN** connection startup or a main-frame navigation/reload is active
- **THEN** the shared one-unit accent line uses the same 2400 ms breathing cadence and static reduced-motion appearance as Git without body loading text
- **AND** current-loader load/stop, failure or disconnect ends it; old navigation events cannot clear a newer load

#### Scenario: Long-lived page or abandoned load
- **WHEN** a loaded page retains WebSockets, analytics or long polling, or a navigation never completes
- **THEN** network activity alone does not keep the line alive after load, and a 30-second navigation deadline stops abandoned loading with actionable recovery feedback
- **AND** there is no idle loading animation/timer or toolbar/page displacement, and Git's original cold/warm feedback remains unchanged

#### Scenario: Same-document and SPA navigation completes
- **WHEN** the current main-frame hash, anchor, Back/Forward, pushState or replaceState emits its complete same-document event sequence
- **THEN** the matching same/provisional load ends without a false timeout and automatic titles are no longer suppressed
- **AND** target/type/frame/epoch guards keep old events from settling a newer full or different same-document navigation
- **AND** a committed SPA changing URL during a full document load retains that loader's completion; unqualified stops require current complete-document verification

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

### Requirement: Persistent default Browser search engine
Browser SHALL offer a collapsible Settings section in its Plugins card with one standard right-aligned dropdown labelled Default search engine. Choices SHALL be Google, DuckDuckGo, Bing, Brave and Startpage, initially Google. The choice SHALL persist as a plugin preference across app restarts and plugin disable/re-enable, apply across Browser tabs and remain independent of the selected Settings machine.

#### Scenario: Default and standard Settings control
- **WHEN** the person expands Settings in the Browser plugin card without a saved engine choice
- **THEN** Default search engine displays Google in the shared standard dropdown aligned to the normal right-hand control column
- **AND** opening the dropdown offers Google, DuckDuckGo, Bing, Brave and Startpage

#### Scenario: Save and restore
- **WHEN** the person selects Bing, closes and reopens Settings, restarts the app, or disables and re-enables Browser
- **THEN** Bing remains the saved default search engine
- **AND** changing the Settings machine does not select a different engine

### Requirement: Address searches use the current engine without changing URL classification
Browser SHALL convert non-URL, non-localhost-port address text into an HTTPS query for the current default engine, encoding the complete trimmed query as data. Existing URL/domain/localhost-port detection, blank handling and unsupported-address refusals SHALL remain unchanged. Missing, malformed or unrecognized engine settings SHALL use Google without rewriting unrelated preferences.

#### Scenario: Every engine receives encoded text
- **WHEN** the person submits non-URL text containing spaces, Unicode or query delimiters with each supported engine selected
- **THEN** Browser navigates to that engine's fixed HTTPS search endpoint with the complete encoded trimmed query
- **AND** query delimiters do not become independent URL parameters or executable code

#### Scenario: Already-open tabs use the next choice
- **WHEN** two Browser tabs are already open and the person changes Default search engine in Settings
- **THEN** each tab's next submitted search uses the new engine without reopening tabs or restarting Browser
- **AND** the setting change alone does not navigate, reload or discard either existing page

#### Scenario: Direct navigation stays direct
- **WHEN** the person submits an explicit HTTP(S) URL, a recognized bare domain, localhost address, supported loopback address, valid numeric port or about:blank under any engine
- **THEN** Browser produces the same direct navigation destination as before this change rather than a search
- **AND** empty text, invalid numeric ports and previously refused schemes retain their existing handling

#### Scenario: Missing or invalid preference
- **WHEN** no engine was saved or the saved value is malformed or unrecognized
- **THEN** the next address search uses Google and does not change unrelated plugin or display preferences
- **AND** an installation that previously used the hard-coded DuckDuckGo fallback gets Google until a different engine is explicitly selected

### Requirement: Window-observed Browser drag continuity
An admitted page press SHALL retain its gesture across image exit and re-entry until matching release or explicit cleanup. Window-delivered held movement and physical release SHALL use gesture-scoped CSS coordinates clamped independently at each page edge, not hover-leave sentinels. Matching release SHALL remain single-use and ordered after the press and final retained move. Outside presses SHALL NOT start page gestures.

#### Scenario: Scrollbar or selection leaves the image
- **WHEN** a person presses a scrollbar thumb, slider or selection inside the page and drags outside the image while the host delivers window movement
- **THEN** each retained movement continues the same held gesture through the original page coordinate mapping, including repeated outside positions and re-entry, with each axis clamped independently to the interior page edge
- **AND** image exit alone does not release the button, jump to a synthetic hover-leave point or stop forwarding movement

#### Scenario: Release over another element
- **WHEN** the admitted gesture is released over another Herdr element and the host delivers that window release
- **THEN** the owned page receives exactly one matching release after its retained movement, and no later held movement for that gesture
- **AND** saturated ordinary input cannot consume the reserved release, while focus loss, resize and retirement retain safe cleanup without replay

#### Scenario: Release outside available window delivery
- **WHEN** the host does not deliver an outside-window release but later reports no held button on re-entry, or reports window focus loss
- **THEN** the owned page receives bounded single-use release cleanup instead of resuming a released gesture
- **AND** an outside press or a different button cannot create a replacement page gesture

### Requirement: Ordered bounded held movement
Held pointer movement SHALL preserve arrival order with one active move and one latest pending point per gesture. Monotonic pointer movement SHALL NOT generate backwards or stale page coordinates, duplicate wheel scrolling or an accumulating move backlog. Frame publication and cursor lookup SHALL NOT become prerequisites for dispatching held input.

#### Scenario: Slow dispatch and final position
- **WHEN** an active held move is slow while later monotonic positions arrive, stop and release
- **THEN** intermediate pending positions may coalesce but delivered positions remain monotonic, the final retained point precedes release, and no old held move follows release
- **AND** another gesture, frame replacement or viewport cleanup cannot publish a stale pending point through new geometry

#### Scenario: Ordinary scrollbar tracking
- **WHEN** the person drags a local page scrollbar thumb monotonically within the image and stops without releasing
- **THEN** the forwarded coordinates and observed page scroll follow that direction and settle at the latest retained point without queued continuing movement
- **AND** actual native samples distinguish input-order correctness from any remaining screencast presentation reordering

### Requirement: Honest host pointer-capture limits
Browser SHALL use supported window movement and release delivery without claiming exclusive capture that the host does not expose. Documentation SHALL state whether unrelated Herdr hover/click handling and outside-window delivery can be suppressed or guaranteed. Native binaries, global mouse hooks and modal overlays SHALL NOT be introduced as an implicit workaround.

#### Scenario: Passive observer host
- **WHEN** the supported host exposes passive window mouse observers but no exclusive pointer-capture API
- **THEN** Browser continues window-delivered drags and release cleanup, and documents that other Herdr elements can still react and OS-global delivery is not guaranteed
- **AND** the implementation does not claim full native-browser capture or promise suppression it cannot enforce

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

#### Scenario: Aligned search and panel options
- **WHEN** the Bookmarks panel is shown at 100% or 130% zoom
- **THEN** search text and caret share Git Open label's left edge and the shared strip height and bottom divider
- **AND** the options trigger sits at Git's strip trailing axis, search takes the remaining width, and the header retains Refresh and Close
- **AND** the panel title and picker use the shared outline star while bookmark site fallback icons remain globes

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

### Requirement: Ordinary retained Browser sessions
Browser SHALL retain the existing GUI-local private profile by default and use normal browser session restore so persistent cookies, unexpired session cookies and site storage survive clean last-tab/companion restart. It SHALL preserve bounded last-tab shutdown and cache budgets rather than keep an idle browser alive. No profile migration, personal-cookie import or browsing-data transfer to remote spaces SHALL occur.

#### Scenario: Tabs and clean restarts
- **WHEN** a loopback site sets persistent and session cookies and localStorage in A, then B opens, all Browser tabs close and a new companion starts with the same app home
- **THEN** all three values remain available after the clean restart without cookie injection
- **AND** the old companion/browser really exit, startup-restored pages are discarded before page acquisition, and user input is not replayed

#### Scenario: Updates and display changes
- **WHEN** customization revision changes or Browser Quality/page zoom changes without explicit data clear
- **THEN** the same private profile remains in place and cookie/site data is not deleted or recreated as a display/deployment artifact
- **AND** browser cache budgets are distinguished from potentially growing durable site storage

#### Scenario: Verification repeats
- **WHEN** a site still challenges despite retained cookie/site data
- **THEN** documentation states ordinary persistence does not guarantee acceptance and session-cookie evidence does not establish Google's cookie type or its decision signals
- **AND** no site challenge automation, UA/client-hint/fingerprint changes, automation-hiding scripts or cookie transfer are introduced

### Requirement: Local Browser retention control
Browser Settings SHALL offer default-on Keep cookies and site data beside Default search engine. The acknowledged local policy SHALL apply to all Browser pages independently of Settings machine selection. A confirmed change SHALL retire owned Browser work before commit; cancellation SHALL change nothing. Off SHALL use a separate disposable session-shared profile, removed only after proven shutdown, without opening the saved persistent profile.

#### Scenario: Off and next session
- **WHEN** off is confirmed and the person explicitly opens Browser
- **THEN** tabs share cookies/site data within that companion session, but after all tabs close the next session starts without either cookie kind or localStorage
- **AND** off does not read or modify the dormant saved profile

#### Scenario: Return on and local routing
- **WHEN** on is confirmed after off browsing without an explicit clear, including with a remote machine selected in Settings
- **THEN** the next Browser open uses its unchanged saved GUI-local data and no remote worker/profile is accessed
- **AND** the control explanation says off does not erase previously saved data and names Clear browsing data

#### Scenario: Cancel or uncertain update
- **WHEN** mode confirmation is cancelled or a stale/uncertain policy write cannot be acknowledged
- **THEN** cancellation preserves browsing and policy while uncertainty is not displayed as committed
- **AND** stale callbacks or new acquisitions cannot race into the retiring profile or replay an uncertain write

### Requirement: Confirmed local Browser clear
Browser Settings SHALL offer Clear browsing data with confirmation explaining sign-out and interruption of Browser pages across this app home. Accepted clear SHALL stop proven-owned browser use before deleting the dedicated persistent and disposable browsing data. It SHALL preserve mode, search/display preferences, plugin enablement, personal-browser data and unrelated files. No browser SHALL start merely to clear or read policy.

#### Scenario: Cancel and accept
- **WHEN** the person cancels Clear browsing data
- **THEN** cookies, storage and pages remain unchanged
- **WHEN** clear is confirmed and succeeds
- **THEN** the next explicit Browser open has neither previous cookie kind nor localStorage, while mode/search/display preferences remain unchanged

#### Scenario: Race and unsafe ownership
- **WHEN** clear overlaps a new acquisition or encounters stale revision, uncertain live ownership, an unsafe redirected path or failed deletion
- **THEN** new profile use is blocked during maintenance and uncertain/failed clear is not reported as success or automatically replayed
- **AND** only this app home's dedicated browsing data is eligible for deletion, never personal-browser or unrelated app files

### Requirement: Sharp settled High capture
High SHALL restore native-resolution lossless capture after transient cheaper input or content motion without changing display defaults, saved Quality, Zoom, geometry or migration. Settling SHALL remain bounded and reject obsolete viewport or navigation work.

#### Scenario: Sharp settled text after cheaper motion
- **WHEN** changing content or scrolling stops after transient cheaper capture at High
- **THEN** a bounded settle restores the current viewport's native-resolution lossless text without further user input or an endless refinement loop
- **AND** aligned settled text crops show no visible quality loss against the lossless High baseline, including colored text

### Requirement: Safe automatic Browser startup recovery
Browser SHALL automatically recover recognized stale Herdr-owned startup state within a bounded startup attempt. Recovery SHALL preserve the saved profile and bookmarks, use positive ownership evidence for process termination or lock removal, and refuse ambiguous or foreign state. Recovery SHALL NOT touch personal browser profiles/processes, weaken browsing-data clear safeguards or replay uncertain navigation/input.

#### Scenario: Legacy private profile
- **WHEN** a pre-update private Herdr profile has verifiable Herdr ownership but lacks newer metadata
- **THEN** startup adopts its ownership metadata in place without deleting cookies, site data or bookmarks
- **AND** unknown or redirected profiles remain untouched and produce a specific ownership refusal

#### Scenario: Stale startup or profile lock
- **WHEN** a recognized startup-control or Chromium lock belongs to a process proven gone and its identity remains unchanged
- **THEN** startup safely retires only that stale lock and retries without requiring manual file deletion
- **AND** live, inaccessible, malformed or changed owners and interrupted privacy transactions are preserved

#### Scenario: Orphaned companion
- **WHEN** the worker is gone but its browser remains and executable, private profile and launch identity prove Herdr started that exact process
- **THEN** startup terminates only that proven orphan, waits for confirmed exit and retries with the same profile
- **AND** a reused PID, personal browser or incomplete evidence never authorizes termination

#### Scenario: Transient launch and concurrent tabs
- **WHEN** a recognized transient startup failure or another Browser startup holds serialization
- **THEN** bounded backoff allows one owned companion to become ready without duplicate uncontrolled browsers
- **AND** permanent failures, disabled plugins, retired panes and expired attempts stop follow-up work

#### Scenario: Session restore prevents readiness
- **WHEN** session restore blocks startup and the attempted child is proven stopped
- **THEN** Browser retries one normal start with the same profile, retaining persistent cookies, site data and bookmarks
- **AND** it does not promise retention of session-only cookies after that fallback or run two browsers against the profile

#### Scenario: Exhausted recovery and Retry
- **WHEN** all applicable safe recovery steps fail
- **THEN** one plain message names the actual sanitized cause and Retry starts a fresh bounded attempt for that current pane
- **AND** no transport capability, raw process error, browsing history or cookie contents enter public feedback or logs

#### Scenario: Dependency availability is not launch readiness
- **WHEN** Node and Edge or Chrome are found but no matching successful launch has been verified
- **THEN** launch status remains unknown or reports its actual failure rather than claiming successful readiness from executable presence alone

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
