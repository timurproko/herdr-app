# Browser frame pipeline delta

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Sharp settled High capture
High SHALL restore native-resolution lossless capture after transient cheaper input or content motion without changing display defaults, saved Quality, Zoom, geometry or migration. Settling SHALL remain bounded and reject obsolete viewport or navigation work.

#### Scenario: Sharp settled text after cheaper motion
- **WHEN** changing content or scrolling stops after transient cheaper capture at High
- **THEN** a bounded settle restores the current viewport's native-resolution lossless text without further user input or an endless refinement loop
- **AND** aligned settled text crops show no visible quality loss against the lossless High baseline, including colored text
