# Browser plugin

Browser is optional and **off by default**. Install this customization normally, then enable **Settings → Plugins → Browser**. Node.js 20+ and a local Edge or Chrome are required; Requirements Check always checks the GUI computer, not the Settings machine selection. No browser is installed automatically.

This adapts [noxire-dev/herdr-browser](https://github.com/noxire-dev/herdr-browser) at `2d7e2471f9c23985c097078543b9f5510addcc76`, Copyright (c) 2026 Sina Dilek, MIT. The original license and attribution ship beside the adapted code in `custom-browser`. It retains CDP screencast image rendering, not a native webview. No upstream installer, MCP/agent tools or Claude configuration changes are included.

## Isolated launcher security and packaging

The Windows x64 launcher is compiled from `src/services/browser/desktop-launcher.cs`
by the normal customization build using the in-box .NET Framework compiler. CI's
existing Windows build tests the packaged executable; Ubuntu/other architectures
need no Windows compiler. The owned runtime contains the executable and a
source/recipe/binary hash receipt. It is built as a GUI-subsystem executable, so
it does not allocate a console window; configuration/status still use private pipes.
No experimental binary, first-use compilation,
separate installer, elevation or Herdr/Core patch is involved.

The helper has a fixed bounded launch protocol, not a shell or CDP API. It creates
an unpredictable desktop with a protected DACL for the current logon SID and
SYSTEM (read/create/enumerate/write objects, not desktop switching/hooks). It
never changes the input desktop or weakens Chromium's sandbox. A fresh five-slot
CRT table and restricted OS handle list pass only NUL standard handles and CDP
3/4; parent-liveness/status/job/desktop handles are excluded. Atomic process-creation
job membership closes the prototype's create-then-assign crash gap. The sole,
non-inheritable kill-on-close job handle contains descendants with no breakaway;
parent pipe EOF kills abandoned work even if JavaScript cleanup cannot run.
Normal cleanup gives Browser.close/process exit a bounded grace period for profile
flushes, then ends remaining owned work, waits for the job to empty and closes the desktop. Independent
native regressions check desktop/process disappearance at each launch phase.
The same OS account remains trusted; a separate desktop is not an account sandbox.
Elevated launch tokens are refused before desktop/browser creation: Chromium can
otherwise de-elevate through Explorer outside the owned job/desktop. Run the GUI
and its local execution context as the normal user; no sandbox/de-elevation bypass
or permission change is applied automatically.

## Headed launch status

Windows x64 uses installed **headed** Edge/Chrome on a separate owned Windows
desktop, selected before browser execution. Its normal windows are not placed on
the person's input desktop. Streaming, input, Quality/Zoom, eight-page ownership,
hidden-tab lifetime and the 45-second app lease remain unchanged. Other platforms
retain the private **headless** companion. Neither mode hides automation reporting;
CDP stays a private pipe and ordinary GPU selection remains unchanged. The headed
launcher uses ordinary anti-background-throttling scheduling switches so the
separate-desktop pages continue rendering; no fingerprint or renderer spoofing.

Worker protocol 3 distinguishes helper and browser process identities. A worker
crash closes the helper's private parent channel; helper crash closes its sole
kill-on-close job. Normal last-tab/disable shutdown attempts Browser.close, then
bounded owned-job cleanup. Unknown/live/PID-reused owners remain a refusal, never
a kill-by-name operation or profile reset. Startup persists the suspended child's
identity before resume. Replacement also requires the recorded desktop gone.

The [headed Browser follow-up](planning/browser-headed-follow-up.md) preserves
historical prototype evidence. Production uses a separately reviewed source-built
helper, not that prototype binary or its non-atomic create-then-assign ordering.
Prototype success is not human challenge-completion or universal containment proof;
create-then-style still fails the no-blip requirement. Qualification limits and
human site checks are reported separately below.

If Windows refuses replacement of an in-use launcher during an update, explicitly
close Browser tabs and retry deployment. Deployment never kills live browsers or
restarts the desktop to replace a binary.

## Platform fallback and human site checks

Where a separate desktop is unavailable (non-Windows, non-x64, or an explicit
pre-creation desktop/job capability refusal), Browser keeps headless operation.
The existing Browser Requirements detail says **Headless fallback; some sites may
refuse Browser.** Check reads the active owned worker's effective mode when one
exists; a readiness check alone does not certify desktop containment. A missing
or changed packaged helper requires rebuild/deploy, not a silent downgrade.
Ambiguous owners, uncertain cleanup and failures after navigation require explicit
recovery; no input or navigation is automatically replayed. No new menu entry,
empty-tab message, badge or banner is added.

Headed mode is a compatibility attempt, **not a promise that CAPTCHA is fixed**.
The private pipe honestly retains `navigator.webdriver`; there are no UA/client-hint
changes, fingerprint patches, automation-hiding scripts or challenge answers.
Only the person solves checks through the streamed tab. Qualification uses benign
Google and DuckDuckGo searches plus result navigation, and a currently
Cloudflare-protected page plus protected content/link/reload, separately for both
engines and fresh/reused private profiles. No challenge means content success,
not proof of challenge completion. A refusal stays a refusal. Ordinary saved
cookies may persist; clearance is neither manufactured nor copied from another
profile. Human challenge-solving proof remains pending until a person performs
that session; automated local fixture success cannot replace it.

## Current qualification and remaining limits

Normal-user Windows x64 checks used App 0.1.18, OS DPI 2, Edge
158.0.4370.45 and Chrome 158.0.8127.108. Packaged-helper crash/parent-loss stages,
two-page service/input, ordinary site-set cookie restart persistence, and saturated
and old-frame-resize down/up pairing passed. All four engine/app-zoom combinations
(100/130%) completed 16 Quality/page-Zoom cases each: 320 matrix grid clicks and
64 cross-origin iframe toggles, worst coordinate error about 0.334 CSS pixels.

No visible/foreground browser window or new browser taskbar peer was observed on
the input desktop in those trials. Real taskbar/Alt-Tab pictures are private proof,
not a universal no-flash guarantee. The final independent HWND sampler had 32–34 ms
maximum gaps; slower taskbar UIA sampling had gaps up to about one second. Earlier
single-threaded observer trials had gaps up to about two seconds and are not
represented as continuous exposure proof. Hidden message HWNDs from other browser
work were recorded, not called visible flashes.

Animation/menu samples had no blanks, but the strict 130% menu samples each saw
one backwards image-counter update. Native tab return sampled 1–7 blank images
and occasional rewinds. These remain image-stream limitations, not a headed FPS
improvement or a reason to weaken the checks; the publication interval is unchanged.
Physical sleep/resume, physical 125/150% and mixed-DPI monitors, all first-run/
promotion/OS/broker dialogs and human Google/reCAPTCHA, Cloudflare and DuckDuckGo
challenge completion remain unverified. Local dialogs and 401 attempts do not
certify every native flow or future browser version.

## Open a tab

With a space open, choose **Open Browser** in the command palette or the **+** menu. Each invocation opens a new central tab. Type an HTTP(S) URL, a bare domain, a search, or a localhost port such as `3000` into the address bar and press Enter. Back, Forward and Reload affect only that tab. Browsing is always on the GUI client: a remote space does not turn localhost into the remote machine, and no existing preview/Lavish route is changed.

A mod script can open a URL with the supported host command (import `run` from its packaged `./host.js`):

```js
run('tab.new', {
  space, mod: 'custom-browser',
  props: { url: 'https://example.com' }
});
```

A script-created or restored Browser tab still requires the plugin to be enabled. HTTP and HTTPS are supported; file/data/javascript URLs and embedded credentials are refused. Disconnected actions are never automatically replayed. Submit an address to explicitly reconnect after failure.

## Default search engine

In **Settings → Plugins → Browser**, expand **Settings** and choose **Default search
engine**. The standard dropdown offers **Google** (default), **DuckDuckGo**, **Bing**,
**Brave** and **Startpage**. The choice is saved with Browser's plugin preferences,
survives app restart and plugin disable/re-enable, and is independent of the Settings
machine picker. Previously, Browser always searched DuckDuckGo; choose it explicitly
to keep that behavior.

Every already-open Browser tab uses the latest choice for its **next search**;
changing it does not navigate or reload existing pages. Only text that is not already
recognized as a URL, domain or localhost port becomes a search. URL/port detection
and unsupported-address refusals are unchanged. The complete trimmed query is encoded
for the chosen engine; missing or unrecognized saved engine values fall back to Google.

## Open a refused page externally

Choose **Open in system browser** after Show FPS in the three-dots menu. Genuine
browser errors also offer that button. It works even when the companion is not
connected, provided the current address is a valid credential-free HTTP(S) URL.
This explicit click uses the GUI client's normal external-open action; a remote
space does not launch a browser remotely. It never opens automatically, transfers
cookies/clearances or retries uncertain navigation. File/data/javascript URLs,
embedded credentials, stale menu URLs and retired tab callbacks are refused.
A site can still refuse either headed or headless streaming; this is an honest alternative, not a
challenge bypass or a promise of shared login state.

## Startup feedback

An empty tab does not start CDP screencast capture: acquisition and empty-pane
resizes only prepare its viewport. The first requested page starts capture with
that viewport's current Quality. Previously acquisition unconditionally captured
`about:blank`, allowing an irrelevant initial frame to enter the validating/writing
pipeline and report a frame failure with no requested page. Late blank frames are
acknowledged without publication. Root and page use the same live theme
`background` pane/content token from first paint through connection and ready-empty
state, in light and dark themes. No captured blank raster can replace it with a
near-black/white fill; loaded pages still paint their own content. Real requested-page
frame errors and recovery are unchanged; this is producer lifecycle gating, not
hidden error text.

Opening Browser leaves the page area blank until content arrives: there is no blue
Starting the local browser dot/text or redundant body Loading placeholder, even on
a slow start. A good frame stays visible during navigation. A 20-second overall
startup deadline retires stale connection attempts and offers Requirements/retry
feedback; old attempts cannot replace a newer explicit retry. Genuine errors stay
visible. Startup, navigation and reload use Git's exact shared 1-unit accent
breathing line under the toolbar (2400 ms cadence, static with reduced motion).
It overlays the page edge without changing geometry. Main-frame loader-bound Page
load events stop it. Hash/anchor and same-document Back/Forward correlate their
completion with the active main-frame target; script hash and SPA pushState/replaceState
also terminate their provisional load. SPA URL changes during a full document load
update the address without ending that loader's load. Subframes, stale completion
and long-lived network connections cannot end or prolong a newer navigation. A 30-second load deadline ends an abandoned
navigation with actionable Reload/Open in system browser feedback. No Network
domain, network-idle watcher or idle animation poll is enabled.

### Companion update recovery

The view checks companion protocol compatibility both at guarded startup and in
the authenticated reply, before acquiring a page or declaring readiness. An old or
unknown worker is not reused with new resize, title, display or Quality semantics.
If **Browser companion update required** appears, close **all Browser tabs in this
app**, wait up to **45 seconds** for the owned old companion's lease to end, then
reopen Browser. No desktop restart is required. The private profile is retained;
current page memory is not promised across closing tabs. No live process is killed,
profile deleted, foreign worker adopted or uncertain input automatically replayed.

## Browser chrome

Open Browser is grouped below both worktree actions in the + menu. Browser tabs
and pane headers use the same globe glyph and native icon slot as other programs;
the pane title is Browser, not its internal mod ID. Blank pages leave navigation
instructions in the address placeholder only. **Show FPS**, under Other in the
menu, is off by default, including on upgrade. When on, the active Browser's
published-frame rate appears in the bottom status bar **immediately after the
machine item**, with a small outline activity icon and the bar's normal muted
metadata styling. The numeric/suffix slot is fixed at 64 units; numeric ticks do
not reset status reveal animations or move neighboring items. Switching Browser
tabs selects that tab's rate; non-Browser tabs, off and disabled Browser reclaim
the entire status item/gap. The toolbar never reserves FPS space.

The boolean remains client-local, shared across Browser tabs and remembered across
restart; it is not portable. A bounded `custom.browser.fps` presentation projection
contains only pane/tab/instance/generation, rate and freshness, never browsing data.
A new status instance rejects pre-mount facts until a live Browser renews them.
The existing 500 ms Browser safety callback handles changed values/idle decay and
one-second lease renewal; there is no per-frame cross-mod write or new repeating
FPS timer. One replaceable status expiry wake removes an abandoned fact after
2.5 seconds. Hidden FPS does no rate-refresh work; cheap frame accounting and the
existing disable/focus safety callback remain. If the throughput policy supplies
`displayText()` / `displayLabel()`, the status binding prefers that bounded visible
presentation and accessibility meaning, including an unavailable `— fps`, without
substituting private publication diagnostics. Otherwise it retains this release's
published-rate fallback.

Disabled plugin cards show the shared muted Disabled badge in their Requirements
status column (or beside the switch when a plugin has no Requirements).

## Page titles and names

New unnamed Browser tabs show the main page's title after loading; blank/loading
pages show Browser, and an untitled loaded page falls back to its hostname. Title
changes update without selecting or renaming a tab. Existing ellipsis and drag
preview geometry are unchanged; the pane header stays Browser with its globe.

F2/Rename tab names always win, including a literal Browser name. Older Browser
tabs were created with an explicit name: they keep it until reopened or until you
clear that name through Rename tab. Script callers can supply `name` to opt out.
Mixed-pane tabs do not borrow one Browser pane's title. Remote spaces use the same
GUI-local projection without changing a remote Core tab name.

Only sanitized plain text (controls/bidi format marks stripped, 256 Unicode
characters maximum) enters `custom.browser.titles`, a separate bounded client-local
shared projection. It contains tab/pane identity, title/hostname, instance token and
a 45-second lease, never page bodies, cookies or URLs. A live pane renews that lease
through its existing safety callback, and closing removes only its own instance.
SDK shared backing can retain private title bytes on disk until cleanup; expired
facts and facts older than the current tab-strip instance never supply a restored
title. The key is not a portable preference. Target title events invalidate a fixed
read of `document.title`; headless target metadata sometimes retains a URL instead
of the real title, so the existing safety callback also checks at most once per
second. One bounded read-only control flight is separate from input/ACK, has a
200 ms browser execution budget, and never enables the Runtime domain permanently.
No favicon fetching or native background tab.rename is installed.

## Page Zoom and capture Quality

The three-dots button uses Spaces' shared menu trigger, surface, content-fit width,
section-heading insets, rows, gaps and padding. Zoom, Quality and Other share that
heading style; Other contains Show FPS then Open in system browser. Quality's
muted DPI/cap detail follows its label, with a reserved check column at the right
edge. An invisible shaped longest-detail reservation keeps the intrinsic width
stable while Zoom/DPI/cap values change; there is no Browser-specific fixed width. Below it, left-aligned standard 24-unit icon buttons
surround a fixed 44-unit percentage slot: no magnifier, circular fill or moving plus.
They reuse `iconButton`, `insetActionChrome` and `subtleActionFill` from `src/ui/ui.js`.
Zoom spans 50–200% in 25-point steps; Tab/Enter and Left/Right also operate it,
Home/End select the first/last Quality row and Enter chooses it. Zoom changes the
owned page's CSS viewport and pixel scale, not app zoom. Quality never changes
that CSS layout or pointer mapping. Native tests cover 75/100/125/150% page zoom,
all four qualities and cross-site iframe clicks at 100%/130% app zoom, OS DPI 2.

| Quality | Physical target | Encoding |
| --- | --- | --- |
| Low | 0.5x | JPEG60 |
| Medium | 1x, the old Max contract | JPEG100, still 4:2:0 |
| High (unchosen default) | Native physical pixels | Lossless PNG |
| Max | High-size stream; up to 2x after 150 ms quiet | Lossless PNG |

Windows matches the captured GUI `window.bounds()` to an unambiguous `herdr-app`
HWND using DWM visible bounds and GetDpiForWindow. The existing safety callback
coalesces reads when that rectangle changes; another window's DPI cannot overwrite
this tab. Ambiguous/refused queries retain the last known or startup scale and the
menu says **DPI unverified**. Other platforms retain the conservative startup 2x.
Native mixed-DPI moves and physical 125/150% monitors were unavailable on the test
machine and remain unverified, not silently equated with emulation.

DSF alone does not resize Chromium's screencast. The service uses a supported
emulated view transform and separately sized surface, then maps CSS pointer
coordinates into that widget; cursor queries stay in CSS coordinates. Actual
encoded dimensions and physical display rectangles travel with every frame.
A native PNG is not fitted to a fractional-size pane a second time; spare
subpixel edges remain margins. No native renderer/filter changes are required.

Max keeps its bounded larger rendering surface stable even while publishing
ordinary-size frames. Quiet refinement only changes screencast capture caps;
it never calls screenshot readback or changes hit-test geometry during input.
New input/content restores the ordinary caps, with one control flight and one
latest desired mode. Static pages have no repeating refinement loop. The larger
rendering surface is a real GPU cost even before an idle refinement is published.

Capture axes are capped at 4096 and base64 at 8 MiB (decoded raster at most
4096×4096, 64 MiB RGBA); existing file/layer bounds remain. The Max menu reports
its effective cap, e.g. **1.60x cap** for a 2560-pixel-wide physical pane.
At full 2x, native fine-line coverage improved in the owned fixture; this is not
a promise that supersampling makes hinted small text sharper. High matched the
ordinary headed browser's black/colored text exactly in aligned lossless crops.
At a fractional 1.6x cap, Max's fine-line error was slightly worse than High;
choose High for native text and avoid assuming that the Max label wins every
image. Original quarter-intrinsic SVG rasterization remains removed.

Per-tab choices and the last explicitly selected Quality are stored under
`custom.browser.display`, version 2, in the Browser mod's localStorage
(`<appHome>/data/custom-browser/store.json` or a native props-hashed
`store-<hash>.json`). The canonical bounded revisioned client-local record in
`shared('custom.browser.display')` carries choices across those per-props Storage
namespaces and older context snapshots. Both contain only a
maximum of 256 pane IDs, Zoom/Quality and the remembered Quality default, never
URLs/history/tokens; neither key is a portable preference. Restored tabs retain
their own choices; new tabs start at 100% page Zoom with the remembered Quality.
The authoritative local/live revision is chosen before one-time migration: old
Low stays Low; old Medium, High and Max become Medium, preserving page Zoom and
an explicitly selected Show FPS. Thus old Max does not opt into supersampling.
New installs and supported records without a Quality use High, with FPS hidden.
Every valid saved Quality, including Medium, stays unchanged. An older persisted
Medium cannot reliably reveal whether it was explicitly chosen, so it is preserved
rather than guessed away. Missing legacy Quality is absence and falls back to High;
the explicit legacy choices above retain their existing compatibility mapping. Old Medium increases from 0.75x/JPEG80;
old High changes JPEG90 to 100. Unknown versions/fields are refused, not overwritten.

## Page geometry

The page region is measured independently from the toolbar. Host event/layout
measurements are window units; explicit builder dimensions divide by app zoom
once. Pointer coordinates map the fitted content rectangle to the frame's CSS
viewport, reject letterbox margins and wait for the matching resize generation.
A native grid proves corner/centre delivery at 100% and 130% app zoom on the
available Windows display (OS DPI scale 2). Other physical display scales are
not established by those trials. The 130% right/bottom crop and growing pointer
scale error are corrected; page capture fidelity is a separate concern.

## Frame rate and measured performance

The small `fps` label is **published distinct frames per elapsed second**, over a two-second window; it decays to zero on static pages. It is not compositor FPS and does not prove that the image was decoded or visible. The readout does not prove decode or presentation. Routine blanking was caused by writing frames into the watched mod tree; that cause is fixed by the private data cache described below. A native tab-restoration frame can still be blank, and a popup can hold the last image while publication continues.

One `FRAME_INTERVAL_MS` constant in `src/services/browser/config.cjs` started at upstream's 250 ms. The shipped value is **50 ms**: an unpaced priority-ACK stream outran native image loading, whereas paced publication preserved coherent animation. Consumer acknowledgements and one latest pending frame still bound work. Each connection owns one page and accepts no unbounded frame/event backlog. The original release used three image layers and quarter-size intrinsic SVGs; that intrinsic downsampling is no longer used. The following table describes that prior release, not the new capture tiers.

### Browser round 2 quality baseline (before responsiveness work)

Windows 200%, 130% app zoom, 100% page Zoom, Edge 158, unchanged 50 ms pacing:
Low/Medium/High/Max showed about **15.8/15.7/15.6/15.6 coherent updates/s** on the
animation counter, all zero blank/backward samples. Median frame bytes were
37.5/285.3/160.1/210.6 KB. The native source rates were about 30/s; those are not
visible FPS. A loaded Wikipedia JavaScript article with matched hover/wheel
cadence showed 5.4/3.8/3.8/3.8 pixel changes/s and 6.6/4.8/6.2/6.1 publications/s.
UI mouse RPC p50/p95 were 78/156, 63/141, 63/126 and 63/140 ms respectively;
these are acknowledgements, **not input-to-visible latency**. PNG can be smaller
than JPEG100 on text but is not guaranteed cheaper on photographs.

Native 100/130% app-zoom matrices each passed 16 Quality/page-Zoom combinations,
80 grid clicks and 16 cross-site iframe toggles; the 130% worst coordinate error
was 0.334 CSS pixels. Lossless host crops used only the foreground owned window;
ordinary headed reference browsers had new disposable profiles and were stopped.
A 1600-pixel physical pane produced 3200-pixel Max frames. Against 32×32-sampled
ideal coverage for the fixture's half-CSS-pixel diagonal lines, full 2x reduced
absolute coverage error from 206.77 to 65.19; a 2560-pixel pane's capped 1.6x
instead scored 215.66. Black/colored text at High was pixel-identical to the
matched ordinary browser crop. Max changes hinting/coverage and is not universally
sharper. Only actual Windows 200% was available; physical 125/150% and mixed-DPI
moves are not established by these trials.

### Round 2 responsiveness results

Cursor lookup now has its own one-flight/latest-point trailing slot, at most
5 Hz with a 100 ms execution budget. A held query cannot hold the mouse RPC or
reserved release/ACK lanes. Navigation and viewport epochs reject old cursor
results. Wheel bursts sum one bounded pending value behind an active gesture,
flush after an 8 ms turn, and seal before direction/modifier/position changes,
presses, keys or navigation. Generation replacement/disconnect discard pending
old gestures; saturation never displaces a reserved release or final barrier slot.

Wheel/drag temporarily capture Medium/High/Max at 0.75x/JPEG80, restoring the
chosen tier 150 ms after the last input, even during continuous animation. CSS
layout, emulated view geometry, pointer mapping and saved Quality do not change.
Low remains Low. Native saturation/resize pairing still delivered one down/up and
no stuck drag; full Quality/OOPIF matrices still passed.

The shipped publication interval stays **50 ms**. Matched Medium trials at
50/33/25 ms sampled about 15.5/20.5/25.8 forward animation updates/s. The 33 ms
trial had 4/24 backward hover-marker transitions; 25 ms had 6/24 and one animation
rewind. Neither faster value ships. The retained-50 ms trial had zero animation
blanks/rewinds and zero backward transitions in 24 hover plus 24 scroll markers.
The old-50 ms baseline also showed an occasional marker rewind, an existing
image-streaming limitation rather than proof of perfect baseline coherence.

On the matched loaded article at Medium, transient capture reduced median bytes
from 887.9 to 241.5 KB (~73%); native sampled changes rose from 4.6 to 8.2/s and
publications to 9.5/s in the single-tier trial. Mouse RPC p50/p95 changed from
64–78/156–158 to 48/126 ms; the later all-tier pass measured Medium 62/126 ms.
These are variable per-trial acknowledgements, not physical latency guarantees.

A separate native OS-message/marker probe measured first changed host pixels.
Observed upper-end p50/p95 at retained 50 ms were **200/233 ms hover** and
**302/367 ms scroll**, versus baseline trials of 200–267/236–301 ms hover and
300/336 ms scroll. Thus there is **no demonstrated physical-latency win**, and
the exploratory 60/110 ms hover and 70/130 ms scroll goals were **not met**.
The GDI sampler requested 8 ms spacing but actual readback gaps reached 59–64 ms;
those sample uncertainty bounds and one marker-animation tick must accompany
these numbers. Host decode/upload is not individually exposed by the SDK.
Full-frame image streaming is not native-browser 60/120 Hz scrolling. Tiles,
video transport and native decode/sampling changes remain outside this change.

### Historical pre-polish measurements

Measured in a disposable Windows **App 0.1.18**, SHA-256 `cfea987a8ccffa77fa4e4d463f9a9f13354510eb4e907ca818b5886613e1406c`, **Edge 158.0.4370.45**, 100% app zoom, 1280×758 logical Browser area / 1280×724 page viewport, deterministic CSS animation and input fixture:

| Interval | Published frames / duration | Published FPS | CDP received FPS | Blank sentinel samples |
|---|---:|---:|---:|---:|
| 250 ms | 46 / 12.131 s | 3.79 | 29.84 | 1 / 4 |
| 125 ms | 90 / 12.102 s | 7.44 | 29.66 | 1 / 4 |
| 62 ms | 139 / 12.115 s | 11.47 | 29.80 | 0 / 4 |
| **0 ms** | **148 / 12.095 s** | **12.24** | **29.93** | **1 / 4** |

These are final consumer-backpressure trials, not upstream benchmark claims. Four periodic screenshots sampled a fixed white input pixel; this is sparse blanking evidence, not continuous compositor measurement. An earlier additional screenshot in a 0 ms run **also caught a blank page**; the shipping-repeat trial above caught one of its four sentinel samples blank. No interval eliminated that host limitation. A prior 31 ms trial published 12.39 FPS but used the earlier half-size SVG; it is not directly comparable. Input/resize remained responsive in the completed final trials, with no native render errors. There is no promised minimum FPS on other machines/sites.

The opt-in proof command is `HERDR_APP_BIN=<verified-0.1.18-exe> node tests/features/browser-native.mjs --run --output <outside-checkout> --interval 0`. Its isolated app/Core home, local HTTP fixture, browser/profile and screenshots never use the person's running sessions or credentials. A bounded disposable Node terminal seeds the native space; the runner kills that exact terminal, stops App/Core, browser and HTTP server, and records shutdown receipts.

Native proof covered the actual palette Open Browser entry and native `tab.new`, blank-tab/address submit through a real native Enter event, URL-prop tabs, CDP pipe, page-key/mouse/wheel handlers through deterministic native command dispatch, resize via app zoom, two independent tabs, hidden-tab survival, last-tab shutdown and plugin disablement. Pointer hit-testing, full clipboard/IME integration, connected-remote behavior, crash/PID and hostile-transport cases remain unit/model evidence rather than real-remote or exhaustive OS-interaction proof. The + menu contribution is covered by targeted tests, not a new native pointer proof.

### Browser-polish measurements

All rows below use disposable App 0.1.18, Windows OS DPI **2**, a 1280-window-unit
pane, and five-second native samples at ~30 Hz. App zoom is independent of page
Zoom and capture DPI. Animation includes an eight-bit visual frame counter;
forward counter changes are a sampled visible-update measure, **not** a decode
callback or a compositor FPS API. Article patch changes are only a lower bound.
The real workload is live Wikipedia **JavaScript**, 24,906 CSS pixels tall, with
continuous hover and ~2.2 wheel inputs/s; CDP scroll offsets reached 720 pixels.

| Workload / app zoom | Before published | Final Low | Medium | High | Max |
| --- | ---: | ---: | ---: | ---: | ---: |
| Animation / 100% | 11.8 | 16.1 | 16.4 | 16.2 | 16.5 |
| Animation / 130% | 11.8 | 16.2 | 16.0 | 16.3 | 16.0 |
| Article scroll + hover / 100% | 5.6 | 8.0 | 6.9 | 7.2 | 7.2 |
| Article scroll + hover / 130% | 4.6 | 7.4 | 5.0 | 6.4 | 5.8 |

Before animation sampled 3.8/4.6 forward visual updates/s at 100%/130%; final
High sampled 16.0/16.3, with zero backwards transitions. Each final Quality
sampled zero blank animation/article samples. Sparse/event-driven article
painting is not a continuous-render ceiling: its visible patch changes measured
4.0–6.2/s, and rates vary with content, hover target and scroll position. Those patch-change rates are not uniformly higher than before; the clear real-page wins are zero sampled blanks and faster acknowledgement, not a proven universal compositor-FPS increase.

Median UI frame-ack round trip fell from 78 ms to 16 ms. Frame ACK has one bounded
authenticated control lane independent of the 32-input FIFO; stale/duplicate ACK,
retry, teardown and ownership checks remain. CDP ACK medians were ~0.2 ms,
JSON parsing ~0.03–0.14 ms, base64/header work ~0.2–1.2 ms, and preparation plus
owned hash/atomic-write/manifest work ~3–6 ms. These measurements do not support
claiming disk/base64 work was the main bottleneck. Native loading/decode/paint
cannot be individually timed through the installed SDK.

An unpaced priority-ACK trial published 27–29 fps, but sampled 14–19 backwards
counter transitions and 1–3 blank samples per five seconds. The selected 50 ms
pace and aged fallback instead produced coherent ~16 fps without those regressions.
At 130%, plain PNG was similar to JPEG (~16.5 vs ~16.3 visible updates/s). Full-size
SVG still showed 37–54 backwards transitions across Quality trials despite ~16
published fps; it also wraps capture bytes in base64/XML. JPEG keeps the explicit
Quality compression/size contract without that wrapper. Changing image IDs was
similar to stable IDs (~16.2/s); overwriting one immutable resource key froze the
native image and is rejected. No path is claimed faster universally.

## Frame retention and asset-cache invalidation

Frames now live at `<appHome>/data/browser/frames/<random-owner>/`, not under
`mods/`. In App 0.1.18, mod-directory events expand to their contained assets;
`invalidate_asset` drops decoded GPU images and removes cached image loaders.
Writing every frame and its manifest into that watched tree could therefore evict
all three still-visible buffers together. `data/` is explicitly excluded by the
host watcher. No native binary or watcher was changed.

The view uses three retained image entities: latest candidate, immediate previous
image, and a 500 ms fallback replaced only with a frame already aged at least 250 ms. Only changed image props are updated. Previous
layers remain mounted under a loading candidate, including over menus and tab
switches; warnings no longer replace a good image. Files have unique immutable
resource paths (overwriting a fixed path froze the native image in the experiment).
Plain JPEG avoids the SVG wrapper's extra rasterization/base64 parsing; PNG and
SVG were compared separately. There is no invented decode-ready callback.

At OS DPI 2, the final buffered JPEG trials sampled **0/150 animation blanks and
0/150 blanks under the + menu** at both 100% and 130% app zoom, using 30 Hz native
screen samples validated against the disposable PID. Tab return sampled 1/150
blank at each scale, during native pane restoration. This is sampled evidence,
not an absolute guarantee for every compositor frame. The pre-fix watched-root
trial sampled about 45–49/150 blanks; moving the same JPEG writer to private data
removed that routine eviction. Popup bounds are explicitly kept outside the sampled page region. Background publication is never presented as proof of decode or presentation.

Read-only source provenance: App `v0.1.18` [watch filtering](https://github.com/herdrdev/herdr-app/blob/v0.1.18/src/files.rs#L122-L142),
[asset invalidation](https://github.com/herdrdev/herdr-app/blob/v0.1.18/src/window.rs#L5776-L5820).

## Input/backpressure regression coverage

Unpressed movement keeps one latest pending position behind the active move,
including the final hover destination. Leaving the page coalesces one off-content move to clear CSS hover without accepting outside clicks. Pointer/cursor checks are bounded to 5 Hz with one latest trailing query;
standard pointer/text/crosshair/grab cursor feedback follows the page. Presses
focus the owned page; button masks and double-click counts survive release,
including a release elsewhere in the window or focus loss. The same geometry
maps hover, wheel and clicks. Native 100%/130% trials toggled a local cross-site
checkbox with an independently attached out-of-process iframe target. Chromium's
root input hit testing delivered it: no duplicate child-session dispatch is used.
Iframe attachment evidence is retired on detach and grants no arbitrary CDP API.
Cloudflare may still refuse an honest automated browser despite correct input.
No fingerprint/user-agent/client-hint spoofing or automation hiding is added.
Windows headed operation uses the isolated desktop above; the existing explicit
external-browser action remains an alternative, not a challenge bypass.

Every admitted press has a single-use release reservation. Releases stay in the
input FIFO behind their press even at saturation; rapid successive gestures keep
separate reservations. Ordinary input admission remains capped at 32, with bounded
cleanup/ACK headroom. Resize waits for an off-content release before advancing
viewport generation, so an old displayed frame cannot lose the button pair.
Uncertain actions are never retried. Trailing cursor updates are guarded by tab,
session, socket, navigation epoch and viewport generation, and cancelled on resize
or retirement.

Frame acknowledgements have one reserved, coalesced slot beyond the 32-operation input bound. A rejected or timed-out acknowledgement is retained and safely retried for its exact frame and live connection/generation; user navigation/input actions are never automatically replayed. Disconnect cancels the acknowledgement retry. This prevents a saturated input queue from permanently stopping frame publication.

Cut requires nonempty copied text and successful native clipboard handling first. Its narrow worker operation rechecks the currently selected text and removes only a matching nonempty range in one browser task; it never sends an unconditional Delete key. A collapsed/changed selection or failed clipboard write leaves the page unchanged.

`tests/browser-review.test.mjs` couples the real packaged view and service to cover saturation, failed-ack recovery, continued publications, stale/duplicate acknowledgements, disconnect and Ctrl/Cmd+X guards. The opt-in `tests/features/browser-review-native.mjs --run --output <outside>` additionally proved in Edge 158.0.4370.45 that caret-only Cut keeps `abcd`, selecting `bc` produces `ad` and copies `bc`, and clipboard failure or a selection collapsed after copying leaves `abcd`. Its Herdr clipboard sink is in memory; this is real browser/CDP editing proof, not a new GPUI/OS-clipboard or macOS proof. The all-Quality FPS table above predates the final pairing/cursor review corrections; the selected 50 ms interval is unchanged. The post-review 130% native grid/hover proof observed ~16.3 forward animation updates/s, zero animation/menu blanks and 1/150 native tab-return blanks. It additionally verified page hover leaving into the toolbar, a final text cursor and the OOPIF checkbox. `browser-input-cleanup.test.mjs` and `browser-cursor.test.mjs` cover saturation, resize, leave and trailing-query races; opt-in `tests/features/browser-input-native.mjs` confirms actual Edge down/up pairing and no stuck drag under saturation and old-frame resize.

## Limits

JavaScript alert/confirm/prompt dialogs are dismissed, with existing notice
feedback rather than an invisible modal holding the page. Print-preview targets
are closed when exposed by CDP; printing is not supported. Native Windows print
can block page JavaScript without exposing a CDP print target. Use the existing
explicit **Reload** action to recover, or close the tab/open externally; no reload
or navigation replay is performed automatically. A local fixture verified Reload
restores page input in both engines. An attempted 401 flow is not exhaustive
proof of every browser/broker/OS authentication dialog. Unsupported native flows
must remain contained or be refused; use explicit system-browser open when needed.

This is a CDP screencast, not a native webview. Standard pointer/wheel, ordinary key editing and explicit clipboard shortcuts are forwarded. IME composition is not equivalent to a native browser input and is not guaranteed. File-picker/uploads and browser popups are unsupported; popup targets are closed and downloads are blocked. There is no download manager, browser extension integration or access to the person's normal browser logins. The dedicated profile can retain logins made inside Browser.

## Ownership and security

The GUI-local Node worker launches a separate owned browser with a private CDP pipe: there is no DevTools TCP port or wildcard origin flag. The UI bridge binds an OS-assigned `127.0.0.1` port, rejects web Origins and authenticates a random capability from private app-home state before accepting bounded, page-scoped operations. It is not a general CDP or evaluation endpoint. The same OS account is trusted; this does not defend against a compromised login account.

Profile and service ownership records live in `<appHome>/data/browser/`. Frame JPEGs live in `<appHome>/data/browser/frames/<random-session>/`, not the source checkout, Browser mod or any watched asset folder. Legacy `mods/custom-browser-frames` cleanup is limited to unchanged manifest-proven files of dead owners. At most 40 recent files, three protected image layers and one in-progress write per tab are retained, with an 8 MiB base64 payload limit. An additional small ownership manifest records frame hashes for conservative crash recovery: only unchanged recorded files of a dead worker are removed at a later start. Unknown/modified files, interrupted unrecorded writes, reused-live-PID records and symlinked directories are preserved or refused, never recursively deleted. Cookies/history persist in the private profile; frames are transient.

The mounted workspace chrome renews the exact native Browser pane list every two seconds, including hidden tabs. Closing a tab releases its page; closing the last one stops the owned browser and bridge. Disabling closes only Browser tabs/panes (preserving neighboring work), revokes old enable-generation callbacks and stops the companion. A crash or abandoned lifecycle expires after 45 seconds, followed by bounded owned-child cleanup. Locks and exact session identities guard replacement; uncertain live ownership refuses another browser rather than killing a process by name. Re-enabling permits a fresh explicit open; no uncertain input is replayed. A normal app deployment does not restart the desktop or existing terminals.
