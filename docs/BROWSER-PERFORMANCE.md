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

- CDP metadata timestamp to complete arrival includes browser capture/encode and
  transport. It is not encode-only and overlaps first-chunk-to-message pipe time.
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

The initial video fixture omitted fast-start/length handling and did not play;
those blank-video results are invalid workload setup, not a product ceiling.
Its corrected playback and full baseline/candidate measurements are recorded
with implementation evidence before selecting a shipping policy.
