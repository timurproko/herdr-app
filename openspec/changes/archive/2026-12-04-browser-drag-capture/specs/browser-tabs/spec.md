## MODIFIED Requirements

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

## ADDED Requirements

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
