# Browser tabs delta

## MODIFIED Requirements

### Requirement: Measured frame throughput
Each Browser tab SHALL offer an initially hidden measured published-fps readout in a fixed bottom-status-bar slot when active and enabled, not a configured target or proof of presentation. Capture and publication work SHALL stay bounded without dropped acknowledgements. Capture and pacing SHALL follow measured fidelity and interactive throughput; documentation SHALL distinguish capture, publication, decode and observed presentation and explain the host ceiling.

#### Scenario: Animated and idle pages
- **WHEN** the person enables Show FPS and frames arrive during animation and then stop on a static page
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

#### Scenario: Input-to-visible response
- **WHEN** responsiveness is compared between the baseline and candidate capture/input policies
- **THEN** hover and scroll input-to-first-visible-change p50 and p95 are reported separately from input acknowledgements and FPS
- **AND** sampling uncertainty, blank or backwards samples and the image-streaming ceiling are disclosed; a faster incoherent stream is not accepted as an improvement

### Requirement: Consistent Browser chrome
Browser SHALL display its globe icon and the name Browser in pane headers and its globe icon in tabs using existing header/tab geometry. Open Browser SHALL occupy a separate final group below both worktree actions in the + menu. Blank Browser pages SHALL omit redundant address instructions. FPS SHALL occupy no Browser toolbar space, whether Show FPS is enabled or hidden.

#### Scenario: Open and inspect Browser
- **WHEN** the person opens + and then a blank Browser tab
- **THEN** Open Browser follows New worktree and Open worktree after a separator, the pane header reads Browser with its globe, and the tab has the same globe
- **AND** the page has no duplicate Type a URL instruction and FPS toggles or changing digits cannot move the address field or menu button

### Requirement: Per-tab Browser display controls
Browser SHALL reuse Spaces' trigger and shared menu surface, headings, rows, gaps and padding. Content-fit width SHALL stay stable while open. Zoom controls SHALL precede four Quality choices, then Other above Show FPS and Open in system browser. Quality hints SHALL follow labels before a reserved right-edge check column. Zoom SHALL affect only the page; Quality SHALL affect capture, not layout/input. Choices SHALL persist locally without portable browsing data.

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
- **WHEN** Quality has DPI unverified or an effective cap hint, including on the selected row
- **THEN** the label and muted hint form the left-side content run, followed by flexible space and a single reserved trailing check column at the shared right inset
- **AND** unchecked rows retain that check slot, no hint follows the check, and there is no invented separator glyph

#### Scenario: Shared compact sections and stable width
- **WHEN** Browser options opens at 100% or 130% app zoom and live DPI/cap values, selected Quality or Zoom change
- **THEN** Zoom, Quality and Other use Spaces' shared section-header geometry, with identical row/surface padding and inter-row gaps
- **AND** the menu fits its labels and bounded hint content within shared menu limits, without a fixed oversized Browser width or width changes during that opening
- **AND** Other contains Show FPS followed by Open in system browser, retaining their current enablement and actions

### Requirement: Quiet Browser startup
Browser SHALL omit the blue startup dot/text and redundant body Loading placeholder at all startup durations. Empty content SHALL remain blank until a frame is available, without a false frame-failure notice on a new tab. Real failures SHALL remain actionable, and a retained good frame SHALL not be removed merely to show progress.

#### Scenario: Fast or slow start
- **WHEN** an enabled Browser tab starts quickly or remains connecting
- **THEN** no Starting the local browser message or delayed replacement text appears; the loading line provides progress instead
- **AND** a real bounded startup failure provides concise requirements/reconnect feedback

#### Scenario: New view encounters an old companion
- **WHEN** startup metadata or the authenticated worker reply has a missing or incompatible protocol
- **THEN** the view refuses page acquisition and readiness with explicit close-all-Browser-tabs, wait-up-to-45-seconds and reopen recovery
- **AND** it preserves the private profile without killing/adopting a live worker, restarting the desktop or replaying input
- **AND** a compatible recovered worker accepts fractional viewports and the new physical Quality/display/title contract before input readiness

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
- **AND** the measured value decays to zero, retaining the meaning published distinct frames per second rather than compositor FPS
