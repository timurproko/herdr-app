# Browser tabs specification delta

## Purpose

Let the person browse pages inside optional central Herdr tabs and judge screencast performance while keeping browser processes, profiles and frame files privately owned by the GUI client.

## ADDED Requirements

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
Each Browser tab SHALL show an unobtrusive measured frames-per-second readout, not a configured target. Frame throttling SHALL use one interval constant, initially upstream's 250 ms, with lower intervals evaluated in a real or disposable host. The shipped interval and measurement method SHALL be documented without claiming compositor presentation evidence from tests or render callbacks alone.

#### Scenario: Animated and idle pages
- **WHEN** frames arrive during animation and then stop on a static page
- **THEN** the readout reflects accepted distinct frames over elapsed time and decays to zero while idle
- **AND** it does not report the configured maximum as measured throughput

#### Scenario: Performance handoff
- **WHEN** the implementation is reported
- **THEN** evidence identifies host version, workload, viewport, interval, duration and measured FPS for the baseline and lower-interval trials
- **AND** it distinguishes received, published and actually observed host behavior, reporting any unavailable measurement honestly

### Requirement: Upstream attribution and limited scope
Adapted upstream code SHALL retain its complete MIT license and attribution beside the vendored code and in its shipped package. Browser SHALL omit upstream MCP, agent-driving tools and installer behavior. Documentation SHALL state enable/open instructions and IME, file-picker and download limits without promising unsupported native browser capabilities.

#### Scenario: Package and documentation inspection
- **WHEN** Browser is built and its documentation is read
- **THEN** attribution identifies the upstream repository and pinned revision with its original license
- **AND** no MCP server, agent automation tools, Claude configuration edit, Lavish reroute, sidebar contribution or native Herdr change is installed
- **AND** the person can find Settings → Plugins → Browser and Open Browser instructions plus the script URL-prop example and known input/download limits
