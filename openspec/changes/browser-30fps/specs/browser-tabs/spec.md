# Browser frame pipeline delta

## MODIFIED Requirements

### Requirement: Measured frame throughput
Each Browser tab SHALL offer initially hidden displayed-frame FPS, counting only distinct frames confirmed presented by the host. Unavailable presentation feedback SHALL produce an explicit unavailable state, never publication FPS disguised as display FPS. Capture, publication and acknowledgement work SHALL remain bounded. Performance reports SHALL distinguish capture, transfer, storage and observed presentation, including uncertainty and host limits.

#### Scenario: Animated and idle pages
- **WHEN** the person enables Show FPS and frames arrive during animation and then stop on a static page
- **THEN** a supported readout reflects distinct confirmed displayed frames over elapsed time and decays to zero while idle
- **AND** it does not report the configured maximum or accepted publication count as displayed throughput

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
- **THEN** the optional readout shows an unavailable state rather than a numeric displayed FPS inferred from receipt, render invocation, ACK or a timer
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

### Requirement: Per-tab Browser display controls
Browser SHALL place a three-dots button after the address and optional fps with the Spaces header's glyph, size, hover and dismissal behavior. Its menu SHALL offer a muted Zoom section label above left-aligned standard minus/percentage/plus controls, and four Quality choices. Zoom SHALL affect only the current page; Quality SHALL affect capture fidelity, not layout or input coordinates. Choices SHALL persist locally per tab without portable browsing data.

#### Scenario: Change controls and reopen
- **WHEN** the person changes Zoom and Quality, dismisses the menu, and recreates the same Browser tab view or restarts the app with that tab restored
- **THEN** the choices remain applied to that tab, other tabs and app zoom remain unchanged, and the documented local store contains only bounded display choices and tab identity
- **AND** the Zoom label matches Quality's heading style, controls align to the Quality options' text edge, and standard icon buttons replace the circles and magnifier
- **AND** the percentage slot keeps plus stationary and repeated pointer or keyboard zoom leaves the menu open

#### Scenario: Remembered Quality for new tabs
- **WHEN** the person chooses a Quality level and opens another Browser tab
- **THEN** the new tab starts at that last explicitly chosen Quality and 100% page Zoom
- **AND** existing tabs keep their own choices; High is used only before any remembered Quality exists in the new schema

#### Scenario: Menu dismissal and retired page
- **WHEN** the person clicks the menu trigger again, clicks outside, presses Escape, or activates a callback after its tab is retired
- **THEN** the menu follows shared dismissal/focus conventions and a retired callback changes no page or saved choice

### Requirement: Higher fidelity tiers and schema migration
Quality SHALL offer inexpensive Low, old-Max-equivalent Medium, settled lossless physical-resolution High and bounded 2x-physical idle-refined Max, without changing layout. Effective caps SHALL be disclosed. The client-local schema SHALL map old Max to Medium, preserve Zoom and unknown schemas, and retain explicit saved Quality. Fresh installs without a saved choice SHALL default to High; cheaper transient capture SHALL NOT change that choice.

#### Scenario: Choose each tier
- **WHEN** the person chooses a tier on an uncapped supported display
- **THEN** settled Low uses 0.5x/JPEG60, Medium uses 1x/JPEG100, High uses lossless native-target PNG, and Max adds a 2x-physical lossless idle refinement over its native-resolution motion image
- **AND** extra source pixels and visible fidelity are checked rather than inferred from requested device scale alone

#### Scenario: Old choices and newer snapshots
- **WHEN** a version-1 display record is first read
- **THEN** Low maps to Low and Medium, High and Max map to Medium in both saved tabs and remembered Quality, with the old Medium/High cost changes documented
- **AND** Zoom remains, unsupported versions are preserved, stale contexts cannot overwrite newer migrated intent, and no display record stores URLs, titles, cookies or history

#### Scenario: Bounded refinement and motion
- **WHEN** renewed input, navigation or viewport replacement makes a pending Max refinement obsolete
- **THEN** it cannot replace the current generation or block input, and capture/file/decoded-pixel work stays bounded
- **AND** no idle screenshot loop runs on a static page and no capped image is falsely reported as 2x

#### Scenario: Fresh fallback and remembered intent
- **WHEN** a new tab has no valid saved or remembered Quality choice
- **THEN** it starts at High and 100% page Zoom
- **AND** existing explicit choices, including Medium and migrated legacy choices, are not overwritten by the new fallback

#### Scenario: Sharp settled text after cheaper motion
- **WHEN** changing content or scrolling stops after transient cheaper capture at High
- **THEN** a bounded settle restores the current viewport's native-resolution lossless text without further user input or an endless refinement loop
- **AND** aligned settled text crops show no visible quality loss against the lossless High baseline, including colored text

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
