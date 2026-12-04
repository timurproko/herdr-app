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
inflate an awaited stage without proving the disk itself is slow. The current
pipe repeatedly concatenates/scans a growing multi-megabyte JSON message; this
is a specific measured-path optimization candidate, unlike assuming all file
work is dominant from old small-frame trials. Native High source transport age
was 187/208 ms (including browser work and wall-clock quantization), not a direct
encode timer. Separate encode and host decode/upload/presentation remain unavailable.

There were zero video blanks, but Medium had 8/5/3 backwards transitions across
its three trials. Actual GDI sampler gaps were around 33 ms despite a 90 Hz
request (High second-trial p95/max 37/45 ms). Thus this sampler cannot certify
steady 30 displayed fps; its rates remain lower bounds and its uncertainty is
retained in every report. Capture/transfer/queue/file figures are direct or
explicitly combined measurements, not manufactured isolated paint timings.
