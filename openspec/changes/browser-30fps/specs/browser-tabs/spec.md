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
