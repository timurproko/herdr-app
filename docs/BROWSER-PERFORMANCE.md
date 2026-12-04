# Browser frame pipeline performance

This measures the CDP-image customization, not a native webview. High is the
measurement/default assumption; the default preference itself is owned by the
separate Browser menu change. Saved display intent is not changed here.

## Reproduction and interpretation

The opt-in Windows proof extends `tests/features/browser-polish-native.mjs`:

```text
HERDR_APP_BIN=<verified disposable App 0.1.18 executable> node tests/features/browser-polish-native.mjs --run --output <private outside-checkout directory> --pipeline --fast --duration 15000 --rate 90
```

It requires ffmpeg for an owned 1280×720, 30 Hz H.264 test video with an eight-bit
frame marker, 120 seconds long, no audio, fast-start MP4 and an explicit response
length. This is actual HTML video playback, not a CSS animation called video.
Playback time must advance or the trial fails. Static black/blue/red text and a
250-paragraph scrolling fixture complete the matrix; the existing animation and
live-article proof remain available with `--benchmark`.

Four Quality levels are measured explicitly. Changing cells default to three
15-second trials after warm-up; static cells use one. `--workload video` or
`--profile-quality high` selects a subset. Physical OS DPI, app zoom and page Zoom
are separate. The proof never changes the person's OS display setting. It owns
its App/Core home, browser profile and HTTP servers and records shutdown even on
failure. Frame snapshots, source hashes and raw readbacks stay private.

`tests/support/browser-pipeline-summary.mjs` summarizes p50/p95/max intervals,
actual readback gaps, one-second update windows, blank/backwards samples and
stage timing distributions. Sampling requests 90 Hz but the actual cadence is
reported; readback stalls can miss updates. A sampled visible-update rate is a
lower bound, not a frame-correlated native presentation API. Invalid/occluded
samples fail the native trial instead of being called a slow Browser.

## Stage boundaries

- CDP metadata timestamp to complete arrival is an interprocess wall-clock
  residual, including browser work and transport plus clock quantization. It is
  not encode-only, a strict latency bound or independent of pipe time. Signed
  residuals are retained; negative values are not fabricated as zero durations.
  The nonnegative age field is a subset and can be biased toward longer spans.
- Pipe read duration includes buffering; a whole message received in one chunk
  can have almost zero read duration. JSON parse is timed separately.
- Queue age and intentional publication wait overlap: a newer frame can arrive
  during that wait. They must not be added as independent serial costs.
- Base64/header, preparation, hashing, atomic write/rename, ownership manifest and
  protected-file retention have direct local timers. Timings are bounded numeric
  metadata; detailed additions are opt-in through proof configuration.
- UI receipt and exact-path ACK round trip are admission measurements, not decode
  or visibility. They cannot supply displayed FPS.
- Separate host load/decode, GPU upload and physical presentation durations are
  unavailable through App 0.1.18's supported image API. No fabricated zero or
  subtraction of overlapping stages stands in for them.

Read-only provenance: the pinned host's
[`image(path)` declaration](https://github.com/herdrdev/herdr-app/tree/v0.1.18/vendor/gpui-kit),
[image materializer](https://github.com/herdrdev/herdr-app/blob/v0.1.18/vendor/gpui-kit/crates/shell/src/materialize.rs),
[native image layout/paint](https://github.com/herdrdev/herdr-app/blob/v0.1.18/vendor/gpui-pre/src/elements/img.rs)
and [asynchronous asset cache](https://github.com/herdrdev/herdr-app/blob/v0.1.18/vendor/gpui-pre/src/asset_cache.rs).
The SDK exposes size observation, not an image-specific presented callback. A
positive intrinsic layout can be investigated as decode readiness, but is not
proof of compositor presentation and cannot be relabelled display FPS.

## Baseline

The current baseline uses disposable App 0.1.18 (executable SHA-256
`cfea987a8ccffa77fa4e4d463f9a9f13354510eb4e907ca818b5886613e1406c`),
Edge 158, 100% app/page zoom, a 1280×660 window-unit page and actual Windows DPI
**2**. Only one physical display was available. Physical Windows 100% remains
unverified; emulated capture density is not substituted for it.

Before optimization, static Low/Medium/High/Max all settled to zero distinct
visible updates. Three 15-second scrolling trials per tier measured:

| Quality | Sampled forward updates/s | Source frames/s | Median file bytes | Median file pipeline |
| --- | ---: | ---: | ---: | ---: |
| Low | 12.40–12.80 | 13.20–13.40 | 134.8 KB | 4.4–4.8 ms |
| Medium | 14.57–14.80 | 25.93–26.41 | 336.0–336.4 KB | 5.3–5.8 ms |
| High | 14.60–14.94 | 26.14–26.47 | 335.9–336.4 KB | 5.2–5.9 ms |
| Max | 14.60–14.77 | 25.93–26.33 | 312.8–313.3 KB | 5.6–6.2 ms |

Non-Low scrolling already uses transient 0.75x/JPEG80, so High and Medium have
similar motion cost in that workload. Across these valid scroll samples there were no blanks and two backwards
counter transitions (one each in a Medium and High trial); no incoherent peak
is accepted as a win.

A separate headless-only source/file probe (`browser-source-profile.mjs`) now
confirms advancing real Edge 158.0.4370.45 video. With immediate in-process ACK
and no native host, Low/Medium/High/Max sourced about 30 fps but published only
16.3/15.7/14.6/15.9 fps at 50 ms pacing. Median actual intentional waits were
42.1/47.1/40.4/37.7 ms and total file pipelines 3.9/8.0/10.2/8.0 ms. Trace spans
exposed GPU CopyOutput work but no isolated screencast image-encode duration;
MediaFoundation encoder capability discovery is not image encoding. This proves
that substantial baseline throttling exists before native image presentation,
not that the host displays 30 fps. It is a short source-stage diagnostic, not
the sustained visible-rate matrix.

The initial video fixture omitted fast-start/length handling and did not play;
those results are invalid workload setup, not a product ceiling. The corrected
native video baseline uses an 80-second 1280×720/30 H.264 clip with temporal noise
8 (seed 30), deliberately stressing lossless compression, streamed with bounded
range support. All twelve 15-second trials passed playback and foreground checks
and stopped their exact App/Core/browser/server. Representative second-trial
p50/p95 values follow; timings overlap and are not additive:

| Video tier | Sampled updates/s range | Source/s range | Bytes p50 | Parse ms | Pipe ms | Base64/header ms | File total ms | UI receipt ms | ACK ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | 15.81–16.06 | 29.99–30.08 | 27.3 KB | .03/.04 | .01/.02 | .20/.46 | 3.4/5.0 | 12/14 | 16/63 |
| Medium | 13.17–13.47 | 30.02–30.08 | 1.27 MB | .96/1.49 | 8.9/13.2 | 7.8/9.8 | 13.0/28.9 | 7/15 | 16/62 |
| High | 2.73–3.01 | 13.74–14.00 | 2.87 MB | 2.2/3.4 | 51.6/59.6 | 17.9/21.2 | 37.4/433.7 | 8/15 | 15/19 |
| Max | 2.81–3.13 | 13.74–14.60 | 2.87 MB | 2.2/3.4 | 50.6/58.3 | 17.9/21.2 | 233.0/392.5 | 9/259 | 16/156 |

Low/Medium/High/Max actual wait p50/p95 was 42/47, 40/56, 60/269 and 47/240 ms.
High's write itself was 1.5/26.3 ms, manifest 1.0/1.5 ms, while preparation's
async directory checks resumed after 1.4/405.6 ms: event-loop/pipe contention can
inflate an awaited stage without proving the disk itself is slow. The baseline
pipe repeatedly concatenated/scanned a growing multi-megabyte JSON message; this
was a specific measured-path optimization candidate, unlike assuming all file
work is dominant from old small-frame trials. Native High source transport age
was 187/208 ms (including browser work and wall-clock quantization), not a direct
encode timer. Separate encode and host decode/upload/presentation remain unavailable.

There were zero video blanks, but Medium had 8/5/3 backwards transitions across
its three trials. Actual GDI sampler gaps were around 33 ms despite a 90 Hz
request (High second-trial p95/max 37/45 ms). Thus this sampler cannot certify
steady 30 displayed fps; its rates remain lower bounds and its uncertainty is
retained in every report. Capture/transfer/queue/file figures are direct or
explicitly combined measurements, not manufactured isolated paint timings.

## Selected pipeline and rejected alternatives

The selected implementation uses linear bounded pipe framing, autonomous-motion
capture, protected immutable files and a pixel-budgeted ordered handoff:

- Pipe chunks form bounded 64 KiB blocks, with one full join per message and the
  existing 12 MiB limit. UTF-8 and null-delimited messages survive arbitrary chunk
  boundaries. A synthetic 4.19 MB message in 8 KiB chunks measured about
  **441 ms before versus 18 ms after**, seven runs; this is a parser benchmark,
  not a displayed-FPS claim.
- Medium/High/Max changing content uses **0.75x of the capped base raster,
  JPEG80**. Three changed samples within 500 ms over at least 40 ms establish
  autonomous motion; 250 ms quiet restores the chosen settled encoding. Low
  remains its inexpensive 0.5x/JPEG60. Input demand remains independent, and Max
  retains its existing quiet refinement. Capture timestamps, viewport/navigation
  epochs, format/dimension checks and dispatched-write fences reject obsolete work.
- One parent snapshot contains a decoded current and up to three cheaper
  preloads. Positive intrinsic **Div** geometry admits decoded data; Image itself
  silently ignores size observers in this host. A 33 ms delay merely subscribes
  to observation after an initial loading opportunity; it never declares an image ready.
  Prepared frames wait for the current snapshot's native layout admission before
  promotion, preventing multiple ready callbacks from collapsing into one paint.
  This is layout backpressure, **not presentation feedback**; a bounded watchdog
  prevents a lost callback from freezing the view.
- Four cheap images are permitted only within **three nominal raster pixel
  budgets**, at most 192 MiB decoded RGBA per tab. Full-size images still fit only
  three. File retention stays at **43 live owned files / 44 including an admitted
  write**, trimming recent history when four older images are pinned. One latest
  metadata slot, one write, bounded candidates/timers and one exact-path ACK lane
  remain; stale callbacks and old acquire snapshots cannot rewind the current.
- Optional metadata/ACK capabilities preserve protocol 2 compatibility. Consumers
  without successful layout readiness retain conservative 50 ms pacing; the new
  coherent renderer can use 0 ms intentional publication wait. A live legacy
  stack is not guessed to be decoded during an upgrade; reopen uses the new path.
  Ordinary disconnect retains its good current; privacy retirement must clear
  both the frame and the handoff (the privacy change uses the optional clear hook).

Rejected native candidates are important evidence, not shipping policies:

| Candidate, High | Short video observations | Decision |
| --- | --- | --- |
| Unpaced retained children | 9.67 forward/s, 23 rewinds / 5 s | Rejected |
| Unordered inline, 0/25/33 ms | 8.21/12.20/15.61 forward/s, 27/30/23 rewinds | Rejected |
| One ordered retained preload, native JPEG90 | 9.40 coherent/s; 100/134 ms UI-to-ready | Too slow |
| Atomic two-preload parent | 24.22 coherent/s with DXGI | Improved, insufficient margin |
| Four cheaper images, ungated ready callbacks | 21.80–22.96 coherent/s | Ready bursts still collapse |
| Delayed observation plus layout-admission gate | 27.60 coherent/s in selection trial | Selected for sustained trials |
| Eager ACK before native description work | 20.56–20.73 coherent/s in 15 s trials | Rejected; preserve measured faster ordering |

No unsupported native callback, mutable image alias, permanent lower Quality,
page identity change, display-default edit or launch flag was introduced.

## Sustained final matrix and remaining limits

Same App/Edge, page size and actual DPI2 as above; primary display independently
reported **3840×2160 at 30 Hz**. App/page zoom are 100%. The final native sampler
uses DXGI desktop-duplication metadata and copies only the foreground-owned marker
row to CPU. It rejects foreign/occluded regions and reports accumulated missed
updates, rather than pretending a requested GDI rate is actual capture cadence.
Use `--present-sampler --source-markers` with the reproduction command. Every
changing cell below is three warmed 15-second trials; static cells are 15 seconds.

| Quality | Final video visible updates/s | Final scroll visible updates/s | Video source/s | Video published/s | Video bytes p50 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low | 26.33–27.40 | 12.73–13.07 | 30.00–30.01 | 29.46–29.54 | 27.6 KB |
| Medium | 26.74–28.20 | 13.13–13.20 | 30.00 | 28.67–28.80 | 93.8 KB |
| High | **26.20–27.55** | **12.94–13.20** | 29.95–30.07 | 27.34–28.94 | 93.8 KB |
| Max | 27.21–28.21 | 12.89–13.07 | 30.01 | 28.47–29.21 | 90.6 KB |

All qualities settled to **zero** static source/publication/visible updates.
Across the final 24 changing trials: **zero blanks and zero backwards markers**.
DXGI reported zero missed desktop updates in all High trials and all scroll
trials; one Medium video trial missed one desktop update and remains a lower
bound. This measures OS-composed marker changes, not physical-photon latency.

**Thirty sustained displayed fps was not reached.** High noisy-video median
visible throughput rose from 2.80 to 27.14 updates/s (about **9.7x**), with no
new incoherence. This is an owned synthetic-video result, not a Prime/DRM-site
benchmark or universal hardware ceiling. The 30 Hz display is an upper bound,
not an explanation that 30 itself is impossible.

The scroll trade-off is disclosed: a freshly matched High baseline measured
14.73/15.00/14.86 versus final 13.14/13.20/12.94 updates/s. Its 150 ms wheel cadence
collides with the old 150 ms input-quiet timer: **98/98/105 stop/start pairs per
15 s** inflated source arrivals to about 26/s. Autonomous motion removes that
churn (zero restarts), but stable document capture supplies only about 13/s in
this fixture. Source/publication/visible rates then nearly agree: the final
renderer is not hiding a 30 fps scroll source. This modest scrolling-throughput
regression is an explicit coherence/capture-churn trade-off, not a claimed win.
The scroll marker was also strengthened to advance on every animation callback,
avoiding a wall-clock-floor alias at the monitor's 30 Hz boundary.

Final video stage p50/p95 milliseconds, aggregated over all three trials:

| Quality | Parse | Pipe | Base64/header | File total | UI receipt | ACK round trip | Intrinsic-ready after UI receipt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Low | .03/.05 | .00/.01 | .20/.35 | 3.99/11.33 | 7/16 | 15/22 | 66/71 |
| Medium | .06/.09 | .13/.20 | .61/1.08 | 3.82/8.83 | 4/17 | 15/64 | 66/80 |
| High | .06/.12 | .10/.19 | .71/1.40 | 4.86/11.56 | 10/17 | 15/62 | 65/81 |
| Max | .07/.10 | .13/.19 | .79/1.10 | 5.23/7.69 | 10/16 | 15/26 | 64/81 |

High hash/write/rename/manifest/retention p50/p95 were .06/.11, .81/1.72,
.63/1.46, 1.32/4.32 and .34/.84 ms. Queue age was 0/15 ms and
arrival-to-publication 6/25 ms. A **363 ms manifest tail** produced a 368 ms file
pipeline outlier: it is not honest to attribute every missed deadline to GPU
speed. Signed capture-clock residual was -6.23/7.54 ms, showing why it cannot be
reported as isolated encode duration. Do not sum overlapping stages.

Offline `browser-visible-stages.mjs <closed receipt directory>` decodes only the
last 40 copied owned source images per cell, after shutdown, and correlates their
eight-bit markers with DXGI observations. It reports all matching-source bounds
and ±16 ms wall-clock uncertainty, never guesses a frame ID from render intent.
For High video, source-tail distinct rates were 28.60/29.30/26.76 per second;
joint file-ready-to-first-visible p50 bounds were approximately **147–179,
123–155 and 131–163 ms**, with p95 upper bounds **192/191/188 ms**. Two
associations in the third tail were ambiguous and remain ranges. Separate browser
encode, host reload/decode, GPU upload and paint timings remain unavailable;
these joint observations do not fabricate them.

The remaining supported-image path has filesystem tails, 15/62 ms ACK admission,
65/81 ms UI-to-intrinsic readiness and additional queued native snapshot/OS
composition. It has no assured 33.33 ms presentation deadline. The measured
ceiling is the repeated result **under these tested policies**, not a proof that
all possible JavaScript policies are exhausted. The specific host facility to
lift this mechanism's cost is a **bounded encoded-frame/decoded-image surface
with immutable frame IDs, native atomic promotion on the render cadence and
frame-correlated visibility/presentation timestamps**. That would remove repeated
file reload/ownership-ledger and layout/JS roundtrips without weakening ownership
or guessing display FPS. Stable document-capture cadence also needs browser-side
capture support; no launch/stealth/page-repaint workaround is shipped here.

## Settled fidelity and native input latency

Aligned **2400×320 physical-pixel** High crops, including black, blue and red
text/fine strokes, matched the baseline in **all 768,000 pixels**: zero changed
pixels and zero channel error. This follows cheaper motion with a lossless settle,
not a permanent JPEG downgrade. Saved Quality, Zoom, migration and the default
owned by PR 171 remain unchanged.

High native-window input trials used 24 hover and 24 scroll events per policy.
The observer now requires a **forward** marker before calling it a response and
separately records backwards samples; a rewind cannot appear as a fast reaction.
GDI readback is intrusive/coarse here (worst sample gaps about 63–67 ms), so these
are observed bounds, not exact event-to-photon timings or RPC latency:

| Policy | Hover p50/p95 | Scroll p50/p95 | Backwards samples |
| --- | ---: | ---: | ---: |
| Baseline | 233/303 ms | 333/433 ms | 0 hover, 3 scroll; unsafe |
| Candidate | 267/335 ms | 398/403 ms | 0/0; 48/48 forward responses |

Ordered presentation trades some median latency for coherence; do not claim a
hover-latency win. An earlier baseline run stopped at the strict rewind guard;
it was retained as rejected evidence, not a ceiling or successful candidate.
Physical 100% OS scale remains unavailable; no global DPI or display setting was
changed, and app zoom is not mislabeled as physical OS scale. A separate explicit
High run at **130% app zoom / 100% page Zoom / OS DPI2** passed all five native
corner/centre grid targets and the cross-origin checkbox, with pointer restoration
and complete App/Core/browser/server cleanup. An earlier 130% fixture defaulted
to Medium; it is not mislabeled as High.

## FPS semantics and integration

The approved review revision retains a **numeric view-delivery FPS** when Show
FPS is enabled. `FrameRate.value()`/`total` remain private distinct-publication
diagnostics. A separate bounded window counts only distinct current images in
returned Herdr view snapshots after coalescing. Receipts, decode-ready preloads,
overwritten promotions, retained fallback images, repeated renders, ACKs and
layout callbacks do not add samples. Navigation retains an exclusion for the old
image; stale viewport/generation work cannot inflate the new window.

`displayText()` returns a numeric value such as **`11.3 fps`**, decaying to
**`0.0 fps`** while idle with a source. **`— fps`** / `rate:null` is reserved for
no Browser frame source. The tooltip/accessibility wording is **“Frames delivered
to the view; on-screen rate may be lower.”** Numeric `rate` in the status projection
now means view delivery, never actual presentation. The fixed 64-unit slot,
placement and default-off preference are unchanged. Hidden FPS still creates no
repeating timer or rate-refresh work; enabled output uses the existing
safety/lease callback. No new native trial was run for this semantic revision:
the original independent visible-rate matrix above remains the performance proof.
Exact compositor FPS still requires host presentation feedback.

Actual main conflicts were resolved with the merged menu/status/default, search
and drag changes preserved. A fresh disposable native run after integration
showed the **earlier, now superseded unavailable policy** in the actual status
strip (`— fps`, missing-presentation explanation and null rate) while 13
publications had already arrived. It does not validate the revised numeric UI. Its short High animation
observed 28.70 OS-composed forward updates/s, zero blanks/rewinds/missed desktop
updates, and complete shutdown. It is an integration smoke result, not a
replacement for the sustained video matrix. Two earlier attempts were rejected
(foreground screenshot correctly refused before fixture focus; then an obsolete
fixture mouse-bounds selector timed out). Both fully cleaned up; neither was
counted as a performance ceiling or accepted candidate.
