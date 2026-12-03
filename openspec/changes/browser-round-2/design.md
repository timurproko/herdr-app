# Design

## Context

See [proposal.md](proposal.md) for the nine separately selectable outcomes and sizes. The planning baseline was merged PR 161 (`3753b6c`), where Git's loading line was still inline. Eight approved outcomes are now implemented independently on headless; the line is shared and the current implementation/evidence is recorded below. Headed launch is not enabled.

Current Browser uses `--headless=new`, a private debugging pipe, its own durable profile, Page screencast images, a 50 ms publication interval and retained immutable images in unwatched app data. It already has separate input and exact-frame ACK lanes. The Windows worker now supplements its startup scale with bounded unambiguous per-window DPI resolution. The public native image API accepts immutable image paths; it exposes no decoded-ready callback, subimage upload, sampling-filter selector or dirty-rectangle image update.

## Outcome 1: historical blocker and current decision

The maintainer approved all nine outcomes and the flagged migrations, with execution order 1, 3, 6, 7, 8, 9, 2, 4, 5. The first implementation attempt stopped at the hard Windows containment gate. The coordinator then authorized the other eight outcomes in order 3, 6, 7, 8, 9, 2, 4, 5; those are now delivered on headless. Production launch remains unchanged and outcome 1 stays unchecked for the person's decision.

New owned-profile probes on Edge 158.0.4370.45 and Chrome 158.0.8127.107 confirmed that off-screen positioning and ordinary background-throttling switches preserve two capture streams at about 28–30 frames/s. However, **post-creation tool-window styling is too late**: Windows taskbar UI Automation actually returned a visible button named `Google Chrome - 1 running window` before the style change, and no such button after it. This is an observed shell entry, not an inference from capture FPS or a claim that the final window state was wrong.

A guard started before target creation removed the entry in one fast polling trial, but a 125 ms scheduling-delay trial observed both page windows visible, uncloaked, ownerless and shell-eligible before the guard reached them. Polling is not atomic with Chromium's window creation/show and cannot certify the hard no-taskbar/no-Alt-Tab-entry requirement. The protocol does not accept a native tool-window/no-activate style at target creation; a helper applying styles later leaves that race. No OS foreground takeover was observed at sampled checkpoints, but full focus and Alt-Tab presentation proof is not claimed.

Two protocol-hidden targets, including focus emulation, avoided visible windows but produced **zero frames in three seconds** and timed out on input. That is not a working alternative. An Edge-owned, uncloaked, visible-style auxiliary HWND also appeared at physical bounds `(0,0)-(1048,728)` despite off-screen page placement; the pixel sample showed only the underlying desktop, so it is **not evidence of an actual painted Edge flash**. This distinction corrects any temptation to equate IsWindowVisible with presented browser pixels.

No profile policies, automation-hiding switches, script patches, native host changes, privileged hooks or challenge solving were used. All disposable browsers, observers and fixture servers were stopped. Private receipts and scripts are retained outside the checkout and indexed by the handoff report.

### Separate owned Win32 desktop: viable prototype, not enabled

An external disposable launcher created a named `DESKTOP` and supplied `STARTUPINFO.lpDesktop` to suspended `CreateProcess` before resuming the stock browser. It never switched the input desktop. A restricted inherited-handle list forwarded the existing private CDP CRT descriptors 3/4; a kill-on-close Job Object owned the browser tree. No debugger port, personal profile, stealth flag, injection, privileged hook or Herdr/Core patch was used.

Chrome 158.0.8127.107 and Edge 158.0.4370.45 both rendered real fixture pixels with GPU compositing/WebGL enabled and two streams at about 27–29 raw frames/s. Both delivered move/down/up/key, inserted `a`, and scrolled 200 CSS pixels. Alert handling, popup targets, two separate page windows, intercepted file choosers and a 401-auth navigation were exercised. New Chrome-class top-level HWNDs on the person's desktop were also watched, not only the browser root PID: none appeared. Taskbar UIA snapshots stayed empty. Sampling gaps reached 32–37 ms; actual Alt-Tab UI and every possible native/broker dialog were not exhaustively exercised.

Normal browser exit and forced launcher termination were tested for both engines. Job cleanup left no browser processes; the owned desktop objects were independently confirmed gone. The initial prototype had a native-marshalling bug and crashed before browser creation; that was corrected, and its desktop was also confirmed gone. This is prototype evidence, not production launcher qualification. Integrated Browser geometry/OOPIF, lifecycle/restart, packaging and cross-platform fallback still need implementation and review after a decision.

Fresh, passive visits loaded both Pravda and DuckDuckGo content in both engines with `navigator.webdriver === true`; no challenge was solved. These sequential trials do not establish causality or future site acceptance.

### Twenty create-then-style starts: actual taskbar exposure

Twenty fresh Chrome processes each opened a first window, a same-window tab, and a second window. Styling was requested immediately after each window's CDP creation response. **40 actual UIA taskbar peer intervals** were observed: 21.49–131.06 ms, median 57.96 ms, p95 89.25 ms. The peer was `Google Chrome - 1 running window`, `ControlType.Button`, `Taskbar.TaskListButtonAutomationPeer`, `offscreen:false`. Native shell-eligible-before-styling intervals were 1.84–49.12 ms, median 9.85 ms, p95 24.88 ms.

These are observed UIA/provider intervals, not exact pixel-presentation durations. Maximum UIA gap was 82.38 ms and native-observer gap 63.56 ms. No foreground takeover or on-screen browser HWND was sampled in this Chrome run. Same-window tabs reused the styled HWND and produced no new peer interval; a second window did. Thus exposure is **per top-level browser window**, not merely once per process; the current `newWindow:true` per-pane policy would expose it for each headed pane. All 20 browsers and the observer exited normally.

### Required person decision

1. **Approve a separate-desktop implementation:** viable Windows prototype; retains the hard containment intent but requires an owned launcher/helper and full integration qualification. Recommended direction if headed compatibility is wanted without the observed taskbar blip.
2. **Explicitly accept a brief taskbar blip:** use create-then-style only after revising the current no-entry requirement. It fails that requirement as written; do not silently enable it.
3. **Keep headless plus explicit external-open:** already implemented, preserving the existing containment and private profile, with honest site-refusal limits.

No option has been selected on the person's behalf. No headed launch default or prototype binary is included in production; outcome 1 remains open and the PR remains draft.

## Goals / Non-Goals

**Goals:** ordinary human-driven browsing with truthful site-compatibility limits; no browser chrome appearing on the person's desktop; readable physical-pixel text; faster measured input-to-visible response; shared, quieter UI; safe local display preferences and user names.

**Non-goals:** challenge solving, stealth, anti-detection patches, fingerprint/UA/client-hint spoofing, disabling automation reporting, personal-profile reuse, arbitrary agent/CDP APIs, native App/Core modifications, video transport, downloads/popups/IME parity, or a promised minimum website FPS. Favicon support is not in the default scope.

## Planning evidence: verified versus unknown

Experiments used stock installed **Edge 158.0.4370.45**, Windows system/window DPI **192 (200%)**, NVIDIA RTX 5090 Laptop GPU, disposable profiles and a tiny loopback animation/hover/scroll fixture. Site observations were passive navigation followed by an 8-second wait; no challenge was clicked or solved. Trials are sequential, not randomized population statistics. They cannot prove which of many site signals caused acceptance or predict future acceptance.

| Variant | Pravda | DuckDuckGo ordinary search | Verified interpretation |
| --- | --- | --- | --- |
| Fresh headless, plugin-like pipe/Page/auto-attach | Cloudflare security verification | Duck image challenge | Reproduced the reported failures. |
| Fresh headed, same pipe and domains | News page | Search results | Both loaded in this trial without challenge interaction. |
| Fresh headed plus `--enable-automation` | News page | Search results | No acceptance difference observed; webdriver remained true. |
| Fresh headed plus permanent Runtime/Network enables | News page | Search results | No acceptance difference observed; unnecessary domains still should not be enabled. |
| Headed software rendering (`--disable-gpu`) | News page | Search results | No acceptance difference observed; software rendering is not established as the cause. |
| Fresh headed, random allocated loopback debug port instead of pipe, no automation flag | News page | Search results | webdriver was naturally false, without patching it; no acceptance improvement over headed pipe was observed. This diagnostic port is NOT the proposed production transport. |

**Important corrections to the initial hypothesis:** production does **not** pass `--enable-automation` or `--disable-gpu`. Both headless and headed with the private pipe reported `navigator.webdriver === true`; a pipe itself can cause that standard Chromium behavior. Headless also reported real NVIDIA/D3D11 GPU compositing/rasterization, not SwiftShader. Do not promise that deleting a nonexistent flag, hiding webdriver or adding GPU flags will fix either challenges or host FPS. The observed headed improvement happened despite honest automation reporting. Keep the private pipe and its security benefits.

A restart of the same disposable profile retained an explicitly persistent test cookie. The first successful headed navigation used a fresh profile: persistence was not necessary for that observed acceptance. Site-specific clearance survival across browser restart has **not** been proven; preserve cookies normally, never copy or manufacture a clearance. No normal-person profile was inspected.

### Windows rendering states

Three-second raw CDP animation samples, immediate ACK, no Herdr view/file publication; these are **capture** rates, not visible host rates. Two-command input timings include mouse move plus wheel ACK, not input-to-visible latency.

| State | Capture result | Input/rendering result |
| --- | --- | --- |
| Headless baseline | 82 frames / 3 s, 27.3/s | Move delivered, scroll offset became 200; two-command ACK ~51 ms. |
| Headed on-screen GPU | 80 / 3 s, 26.7/s | Move/scroll delivered, ~51 ms two-command ACK. |
| Headed on-screen software | 82–83 / 3 s, 27.3–27.7/s | Move/scroll delivered, ~37–61 ms ACK; not a GPU speedup proof. |
| Headed off-screen, ordinary defaults | 0 / 3 s | Page visibility hidden, animation stopped; input timed out. Reject. |
| Off-screen plus three ordinary anti-background-throttling switches | 90 / 3 s, 30/s | Page visible, move/scroll delivered, ~55 ms ACK. Candidate. |
| Win32 hidden, same switches | 1 / 3 s, then no progress | Input timed out. Reject blanket SW_HIDE. |
| Minimized, same switches | 1 / 3 s, then no progress | Input timed out. Reject minimization. |
| `--no-startup-window`, two off-screen page windows, same switches | 85/86 frames in ~3 s per page | Both streams and moves progressed; neither browser window was foreground at the sampled checkpoints. |
| Same two-page trial with owned WS_EX_TOOLWINDOW styles | 92/85 frames in ~3 s per page | Capture continued; styles applied to exact owned PID windows. Actual shell taskbar/Alt-Tab enumeration and startup-flash recording remain acceptance gates. |

The candidate switches are `--disable-backgrounding-occluded-windows`, `--disable-renderer-backgrounding`, `--disable-background-timer-throttling`. Their combination worked; each switch's independent necessity was not established. They change ordinary scheduling, not website identity. Separate no-startup-window tests accepted `Target.createTarget` initial left/top/size, avoiding reliance on a later move. One immediate screencast start was refused before the new page initialized; a bounded readiness wait succeeded. An asynchronous frame ACK can be refused during shutdown; no user action is replayed.

**Not verified:** high-cadence no-flash proof; first-run Edge promotional windows on every supported version; focus under full mouse/key sequences; sleep/resume, mixed-DPI multi-monitor moves, connected remote spaces, macOS/Linux background windows, real Herdr latency at new settings. One early fresh-profile launch exposed an additional on-screen Edge window: launch position alone is not sufficient. Fail a release gate rather than call that solved.

### Fidelity findings and limits

- Source confirms the once-per-worker DPI read; the available monitor still reports 200%. The person's screenshots do not prove their OS DPI or the monitor on which Herdr was running. No system scale was changed on this shared desktop. Actual 100/125/150% Windows rendering and per-monitor transitions remain native acceptance work, not claimed tests.
- Parsed JPEG SOF components were Y `0x22`, Cb/Cr `0x11`: **4:2:0**, even at quality 100. PNG avoids this loss. CDP screencast has no JPEG 4:4:4 selector. Re-encoding a 4:2:0 JPEG cannot restore lost colored-text detail; do not propose that as a fix.
- At an 800×500 CSS fixture, uncapped headed screencast stayed **1600×1000** as emulated deviceScaleFactor varied from 0.5 to 4. CaptureScreenshot did follow the requested factor (for example 1000×625 at 1.25, 2000×1250 at 2.5). Thus emulated scale alone does NOT prove that a higher tier has more screencast pixels. Existing maxWidth/maxHeight are upper bounds, not an upscaler.
- Source-image crops were made for emulated 100/125/150/200%, comparing low-resolution JPEG60, native-target JPEG100, PNG and 2x PNG downsampled with an explicitly chosen bicubic filter. They show compression/resampling candidates, **not** actual Herdr output or the real browser window's displayed pixels. The Max candidate is not yet a proven visual winner. Native screenshot crops at matched zoom are still required.
- On this sparse fixture, fixed-1600×1000 screencast was ~29–30/s for all codec trials: JPEG60 ~27.5 KB, JPEG100 ~76 KB, PNG ~62 KB. Because raster dimensions did not change, this is a codec-only comparison, NOT a valid Low/Medium/High/Max performance ranking. At emulated 125%, single screenshot requests were ~118/134/125/164 ms and ~5/43/14/50 KB respectively for Low/Medium/High/2x Max. Across all scales, PNG screenshot requests were ~119–220 ms. Those are single request latencies, not streamed FPS or host input latency; photographs may reverse PNG's byte advantage.
- The SDK provides no selectable nearest/linear filter. Nearest would not generally improve small antialiased text; first remove unintended non-integer resampling and align the physical image rectangle. Host filtering must be measured, not invented. A native browser may use different font rasterization from an image capture even after PNG.

Local evidence and exact scripts remain in the coordinator's private task output, outside the checkout; no personal screenshots, profile files, cookies or machine paths enter this PR. The handoff report indexes those files. `chrome-devtools-axi` was attempted after reading its help, but failed in its Windows ESM loader before launch; the controlled domain/window comparisons therefore used the repository's raw CDP transport against owned disposable processes. All recorded browser processes and fixture servers were stopped.

## Decisions

### 1. Headed browser, private pipe, off-screen rather than hidden/minimized

Remove headless mode, retain the normal installed browser build, sandbox, own existing profile and private pipe. Do not add automation-suppression flags, UA overrides, force-GPU/ignore-blocklist flags or Runtime/Network enable calls. Let Chromium select hardware normally; record and disclose software fallback. Page is the only permanently enabled CDP domain today; root target discovery and per-page auto-attach are needed for owned target/popup/OOPIF lifecycle. Input/Emulation commands do not require permanently enabling Runtime, Network, DOM, Debugger or Log. Fixed clipboard/cursor Runtime.evaluate calls do not require Runtime.enable. Keep that small surface. New title/load behavior reuses Target and Page events.

Use no-startup-window plus initial target placement outside the **union of all current work areas**, not a magic negative coordinate which might be another monitor. Own one background page window per Herdr Browser pane, retaining the eight-page bound, since collapsing all into background tabs in one ordinary window risks throttling the inactive pages. Close unused startup targets; enumerate and style only windows with the exact guarded browser PID/session. Apply ordinary tool-window/non-activating chrome to suppress taskbar/Alt-Tab entries without hiding or minimizing the render surface. Do not operate on windows by title or executable name alone.

A packaged, nonresident Windows helper owns only these external browser HWND operations and DPI reads. It changes no host binary, desktop settings, browser policy, global hook or process privilege. Creation position, first-run windows, focus protection and taskbar/Alt-Tab behavior must pass a native recording before this becomes the default. Review `Page.bringToFront` on every press: use page focus without OS activation where supported; never focus the user's desktop browser window or restore focus to a stale pane. If these guarantees cannot be met through ordinary APIs, stop this outcome and report the blocker; do not silently ship flashing windows, an unsafe debugger port, stealth or a visible/headless fallback.

Preserve owner locks, session identities, 45-second app lease, exact child shutdown, last-tab exit, crash cleanup, durable profile and no uncertain action replay. Test that closing one of two pages leaves the other streaming. Remote spaces remain GUI-local, including local localhost and external-browser opening. Windows is the measured initial target; other OSs require the same proof or an explicit unsupported-embedded-mode error with the external option, not an invisible claim of support. No silent behavior regression is considered accepted until that platform policy is reviewed.

### 2. Honest external-browser escape hatch

Offer **Open in system browser** in the existing menu and alongside genuine browser/site failure feedback where applicable. Use the supported `cx.open_url` path, revalidating the current owned page's HTTP(S) URL and excluding credentials/unsupported schemes. This is an explicit click; no automatic opening or navigation replay. Cookies/login state remain separate. If a site still refuses, report that, and suggest ordinary system-browser use, site support, or retrying a network later if its reputation is the problem. Never diagnose a guaranteed bypass.

### 3. Remove startup text entirely

The later loading-line request supersedes the earlier optional 1.5-second text threshold. **No Starting the local browser dot/text at any duration**, and no replacement generic body Loading text. Empty content stays blank until a frame or navigation; retain any good frame while a real page reloads. Actionable errors remain. Outcome 8 provides the start/navigation line, not a delayed text notice. Startup retains a bounded 20-second overall deadline followed by the real reconnect/requirements error, not an endless animation.

### 4. Physical-pixel-aware tiers and real higher fidelity

Geometry remains distinct: builder units × app zoom = host logical/window units; physical target pixels additionally include the **current Herdr monitor's** effective DPI. Page Zoom changes CSS viewport/input mapping; capture Quality does not change layout. Carry actual encoded dimensions, CSS viewport, source scale and viewport generation end to end. Avoid a 1:1 capture being displayed at a fractional size without realizing it.

The public native `window.bounds()` supplies the host rectangle, but no scale/monitor handle is exposed. Plan a narrow Windows monitor query from that captured rectangle, with logical-to-physical coordinate semantics checked against an owned native fixture. Prefer an unambiguously matched GUI HWND's GetDpiForWindow; otherwise use validated bounds-to-monitor mapping. No foreground-window guess or system-DPI value may be called per-monitor proof. Cache by monitor/rect; recheck changes through existing visible-pane lifecycle/size callbacks, coalesce reads, and update viewport generation on monitor moves. Test two Herdr windows on different monitors. If mapping is ambiguous, preserve a conservative known scale, disclose that limit and do not claim exact physical capture.

| New tier | Settled image contract | Motion behavior / expected cost |
| --- | --- | --- |
| Low | 0.5x current physical target, JPEG60 | Cheapest tier; same inexpensive old Low intent. |
| Medium, new default | 1x physical target, JPEG100 | Old Max capture/compression contract, not a renamed old Medium. |
| High | Exact native-target lossless PNG | Better colored text than JPEG 4:2:0; full-frame PNG cost is content dependent. |
| Max | High during movement, plus a bounded 2x-physical PNG idle refinement | Up to 4x pixels in the refined image; compare 1.5x as an engineering alternative, but do not change the agreed 2x contract without updating the plan if it cannot pass. |

All retain the existing 4096-axis and 8 MiB base64 bounds initially; report saturation rather than falsely label capped output 2x. Bound decoded pixels/memory too. Large panes may reach High's cap before Max can provide extra pixels; disclose the effective multiplier. Max is optional to select, not the new default.

Implementation evidence changed the capture mechanism, not the approved tiers: DSF-only stayed undersized, a separately sized view without a view transform cropped content, and concurrent `captureScreenshot` experiments broke native root/OOPIF input. None of those experiments ships. Use supported `Emulation.scale` plus a separately sized visible surface and actual encoded-dimension checks. The service converts CSS pointer coordinates to emulated widget coordinates; wheel distance and cursor queries stay CSS-based. The current GUI monitor is uniquely matched using DWM bounds/GetDpiForWindow; ambiguous matches disclose an unverified scale.

Max keeps a bounded larger view transform/surface stable for its whole selected viewport generation. This has a real GPU rendering cost. Its initial/moving screencast publishes High-size PNG; after 150 ms quiet, change only screencast caps to the bounded up-to-2x PNG output. No screenshot readback and no hit-test-geometry change occurs during input. Serialize one capture-control flight plus one latest desired mode; clear quiet work on loading/resize/input, reject late enlarged frames after renewed input, and discard obsolete surface generations. Static pages have no repeating capture-control loop. Continuous animation stays ordinary-size; Max is not promised 30/s at 4x pixels.

A native High-versus-Max crop comparison at the same physical output and page Zoom is a **delivery gate**. It passed narrowly and specifically for full-2x fine geometry: on a 1600-pixel physical pane, a 3200-pixel Max source reduced absolute half-CSS-pixel diagonal coverage error versus 32×32-sampled ideal coverage from 206.77 to 65.19. Matched High black/colored text was pixel-identical to an ordinary headed Edge reference. Supersampled font hinting differs and is not universally sharper; at a wider pane's fractional 1.6x cap the line error instead rose to 215.66. Document that limitation, expose the cap, and recommend High for native text rather than claiming Max wins every image. If the host's supported image filtering makes 2x look no better/worse, report it and seek a plan adjustment rather than invent a sharper Max label. JPEG4:4:4 was considered but rejected as unavailable in CDP; native PNG avoids an unnecessary encoder dependency. Host image partial uploads and sampling filters are unavailable, so no native patch is authorized to add them.

### 5. Responsiveness work, in a safe order

| Measure | Expected benefit, explicitly unverified until native proof |
| --- | --- |
| Keep renderable off-screen headed pages | Necessary for compatibility; capture ~30/s is available. Headless already had hardware GPU and ~30/s, so budget **0 guaranteed host FPS gain** from headed/GPU alone. |
| Bound cursor-query work separately from input | Today mouseMoved may await Runtime.evaluate before its input reply. Dispatch input promptly, query at the existing maximum 5 Hz in one trailing slot, return cursor asynchronously with session/navigation/viewport guards. Target ~5–15 ms median improvement in a busy hover path, not a blanket claim. |
| Keep input independent of capture/encoding/file work | Preserve existing separate ACK lane and input FIFO, single-use release reservations and resize cleanup. Let input reach CDP without awaiting an idle screenshot or frame encoding; yield heavy JS preparation or isolate it only if profiles show blocking. Expected ~0–10 ms typical gain; ~3–6 ms frame preparation was not the old dominant cost. |
| Wheel coalescing | One active wheel and one summed bounded pending delta per same gesture/modifier/generation; flush at most once per 8–16 ms turn. Never sum opposite generations or cross a press/key/navigation barrier. Target ~5–20 ms burst-queue reduction. |
| Motion-adaptive capture | For Medium/High/Max, transiently use cheaper JPEG80 at 0.75x physical during wheel/drag, returning to chosen settled tier after 150 ms quiet. Ordinary unpressed hover keeps fidelity unless measured backlog demands a bounded downgrade. This intent is not saved as the person's Quality. Expect ~25–50% smaller scrolling frames on articles, not a guarantee of higher compositor FPS. |
| Coherent cadence | Compare 50, 33 and 25 ms publication pacing, measuring visible forward changes, blanks and backwards frames. Select 33 ms only if coherence gates pass; expected mean scheduling saving ~8.5 ms versus 50, 25 ms saves ~12.5 ms. Retain the proven 50 ms path if no lower value is coherent; do not ship the previously rejected unpaced 27–29/s number. |
| Optimistic cursor | Use the latest confirmed cursor immediately at the host; do not guess a new clickable target or synthesize hover/scroll pixels. The page must still confirm a changed cursor. No claimed page-latency win. |
| Dirty-region/tiled delivery | **Not selected for default implementation.** CDP screencast sends whole frames, and image(path) has no partial GPU upload. Stacking cropped image tiles is technically possible through supported views, but requires full-frame decode/crop, immutable file keys, per-tile retention and coherent generation commits. It might reduce host image churn for small changes, but increases decode/CPU/files and full-page scrolling dirties most tiles. Estimate 3–5 additional days/high risk for a separately approved prototype; no bandwidth or speed saving is assumed here. |

Measurement uses the same deterministic fixture and a real article (matched viewport, scroll cadence, page/app zoom, Quality, monitor DPI and network state), plus hover and scroll inside a disposable real Herdr window. Record OS event dispatch timestamp, CDP input ACK, first frame with the changed counter/scroll offset, publication/UI receipt, and **first sampled physical host pixels showing that change**. Use a high-cadence native pixel sampler validated against owned bounds; state its temporal uncertainty. Report p50/p95 input-to-visible for hover and scroll separately, frame bytes and capture/published/coherent-visible rates. OS screenshot request time and command ACK are not substituted for visible response. Host decode/upload is still individually unmeasurable through the SDK; report that.

Baseline is PR161: ~16 coherent visible animation updates/s, article 5–8 published/s, ~78 ms total input-response median, 50 ms pacing; it did **not** establish p95 or separately calibrated input-to-visible latency. New exploratory goals at Medium: **20–25 coherent visible animation updates/s, hover p50 <=60 ms/p95 <=110 ms, scroll p50 <=70 ms/p95 <=130 ms**, with no new backwards/blank samples or stuck gestures. Compare against freshly measured visible baseline, not just 78 ms ACK. These are engineering targets, not already measured results or requirements for every website. Full-frame image loading, host redraw/decode and CDP's observed ~30/s arrival impose a practical ~20–30/s ceiling here; native-browser 60/120 Hz scrolling and touch/IME behavior are not promised.

#### Implemented responsiveness decision

Retain 50 ms: Medium achieved ~15.5/20.5/25.8 forward animation updates/s at 50/33/25 ms, but native hover markers rewound 4/24 at 33 and 6/24 at 25 (25 also rewound an animation sample). Retained 50 had zero marker rewinds in 24 hover and 24 scroll trials. The baseline occasionally rewound markers too. Cursor replies no longer await the bounded 5 Hz Runtime query; one 8 ms wheel coalescer seals across ordering barriers. Wheel/drag capture is transient JPEG80 at 0.75x; a separate 150 ms input-quiet timer restores the chosen tier even during continuing animation. Rendering/input geometry remains stable.

Matched article Median bytes fell 887.9→241.5 KB and sampled changes rose 4.6→8.2/s in the single-tier comparison. RPC p50/p95 improved from 64–78/156–158 to 48/126 ms (later all-tier Medium: 62/126). Native OS-event→first-marker observations did not establish a physical-latency win: retained 50 measured hover 200/233 and scroll 302/367 ms p50/p95; baseline hover varied 200–267/236–301, scroll 300/336. The GDI sampler's actual maximum gaps were 59–64 ms despite an 8 ms request, plus a marker animation tick. Report that uncertainty, do not call RPC timing visible latency, and explicitly mark the exploratory physical targets unmet. Native decode/upload and 60/120 Hz remain unavailable/out of scope.

### 6. Standard Zoom section

Use `menuHeading(t,'Zoom')`, matching Quality, followed by a left-aligned controls row at the Quality options' **text** edge (not their heading edge). Replace the magnifier and permanently filled circular buttons. Rework the existing `src/ui/zoom-row.js` to compose `src/ui/ui.js::iconButton`, using its `U.insetControl` 24-unit hit box, `U.smallIcon` glyph, `U.insetRadius`, `insetActionChrome` and `subtleActionFill`. Use the shared plus asset and a matching minus glyph, no new private hover color. Keep the 44-unit percent slot wide enough for 50%–200%, so plus stays fixed. Preserve Tab/accessibility focus, arrow/plus/minus stepping, limits, Escape/outside dismissal and repeated zoom while the Popover stays open.

Menu schematic (not a delivered screenshot):

```text
Zoom                         muted section label, like Quality
−   100%   +                  left-aligned shared icon buttons
Quality
Low
Medium                    ✓
High
Max
Show FPS                     standard checked option, after Quality
Open in system browser       explicit action
```

### 7. Show FPS is global to this GUI client, initially off

Add the standard checked menu row **after Quality** with the existing check glyph/keyboard conventions. Off means no fps element, no fixed empty width or spacer; the address field flexes into that space and three-dots remains right-anchored. On restores the 64-unit slot from PR161 without toolbar movement as digits change.

Store one revisioned client-local boolean in the new display record, not per page and not portable; reconcile across existing tabs. Absence, including version-1 records, means false. Continue cheap per-arrival counting if needed for diagnostics/adaptation, but create no FPS-only repeating task while hidden. Separate the existing 500 ms safety/focus/disable checks from FPS refresh; retain only timers still needed for those duties. If enabled while static, refresh/decay finitely, cancel when zero/hidden. Settings changes cannot overwrite another tab's newer Quality choice.

### 8. Reuse Git's actual loading line, not a lookalike

Extract the current Git warm-line renderer/state controller and motion-preference read into shared `src/ui/` exports, then use them in Git and Browser through normal package mappings. Keep the current **1 logical-unit** absolute track, mirrored accent gradients, 2400 ms opacity breathing loop, existing arm/reveal/fade timings and static reduced-motion appearance. No copied Browser-specific gradients or JS animation loop. Git's cold-dot behavior and warm line must remain unchanged. The new Browser usage opts into the line during its own startup as well as navigation.

Anchor it at the **bottom edge of the Browser navigation toolbar**, overlaying the page's top edge exactly as Git overlays below its header; no inserted row or layout-height change. Start means an owned connection/acquire/initial viewport is pending. Page loading means main-frame navigation/reload is active: use Page's existing start/stop plus loader-bound lifecycle `load` events (enable only Page lifecycle events, not Network). A main-frame load/stop, failed navigation or disconnect clears it. Same-document URL/title changes and subframe-only loads do not start an endless full-page line. Do not wait for network idle; WebSockets, analytics and long polling must not keep it alive.

Guard by tab/session, main-frame ID, loader/navigation epoch and viewport generation as relevant. A 30-second no-completion navigation deadline retires the line with an actionable reload/external-open timeout message while retaining the last image. Hidden/retired views release their animation; there is no idle loading poll or network timer. Native fade-out is bounded, not continued loading after a terminal event. Test old load events during a newer navigation, redirects, failures, streamed/never-idle pages and disable/re-enable.

### 9. Page titles as automatic display labels; explicit names win

`tab.new {name:'Browser'}` currently sets `TabInfo.named=true`; **tab.rename also sets it**, with no public origin/user-renamed flag. A mod can call `run('tab.rename',{id,name})`, but that would manufacture explicit names, mutate the machine's shared Core tab name, and confuse manual rename detection. Do not do that in the background. `Target.targetInfoChanged` already follows root target discovery; planning observed dynamic document.title changes in those events, so no injected title observer or permanent Runtime/DOM enable is needed. Native headless implementation proof additionally found stale URL-like target titles until detach: Target events therefore invalidate a fixed document.title read rather than supply the authoritative label. One bounded read-only control lane (200 ms execution budget), also serviced at most once per second through the existing safety callback, supplies loader/session-guarded actual titles without blocking input/ACK. Tab-strip instance birth time rejects persisted pre-restart title facts until a current publisher refreshes them.

Publish only bounded sanitized display facts for the owned main target into a separate client-local shared projection, stamped with session/generation and an expiring lease. The SDK backs shared values durably: this is runtime-valid metadata, not a promise that title bytes never reach disk. Purge on retirement/restart and exclude this key from portable exports; the private host can briefly retain sanitized titles, never page bodies or tokens. Project them in the Custom tabs renderer and drag label alongside the existing Browser program-icon branch. New opens omit explicit `name`; unnamed Browser tabs render Browser while blank/starting/loading, then main document.title, with hostname fallback for an empty/whitespace title. Keep the existing 170-unit ellipsis geometry. Sanitize controls/bidi format characters, collapse whitespace and cap at 256 Unicode characters before rendering or publishing. Treat everything as plain text; no markup or paths. No URL/history export or title-driven navigation. Expired/session-mismatched facts show Browser, not a stale prior document's title.

Use `TabInfo.named===true` as the authoritative manual-name boundary. F2, Rename tab and another client's native rename win immediately; a cleared name restores automatic behavior. Browser split/mixed tabs must not replace another program's chosen identity; default title projection applies only to one unambiguous Browser-owned tab. Pane header **stays Browser next to the globe**: stable pane identity avoids a duplicate long title above the URL and respects existing pane.rename.

**Legacy migration decision requiring attention:** existing tabs created by PR159/161 are named Browser, indistinguishable from someone manually naming a tab Browser. Preserve those explicit names, including custom/script names, even on restore. To opt such a tab into page titles, clear its name through Rename tab or reopen it. Do not silently classify every string Browser as plugin-owned. New/restored unnamed tabs work automatically; root discovery reacquires their current page title without focus changes. GUI-local projection works in remote spaces using the fully qualified tab/pane identity without renaming a remote Core document. It is intentionally not synced to other GUI clients. A production native rename/focus test is not claimed during planning.

**Optional favicon follow-up, excluded:** the Custom tabs renderer already supplies a synthetic Browser `Program` to `programIcon`, which supports `image` when tint is false, so an owned local favicon file can fit the same tab/drag geometry without a native binary change. It is not a public per-mod native tab-icon setter. Rough size **1–2 days, medium risk**: choose main-frame icon metadata, validate protocols/redirects/size/type, sanitize/re-encode hostile SVG/ICO or reject it, privately cache bounded immutable raster files, avoid credential forwarding or arbitrary worker fetch/SSRF, expire on navigation, preserve globe fallback and title-independent user names. Native/other layouts would still show their normal icon. Request separate approval before adding fetch/cache behavior.

## Risks / Trade-offs

- [Headed launch can flash or steal focus] → initial placement/no-startup-window, exact owner styles and native startup/input recording are release gates; reject the path on failure.
- [Site reputation, profile history or later site policy still refuses] → report observed results only; one-click system browser; no evasion escalation.
- [Off-screen power/GPU work increases] → only enabled open pages, bounded capture/backlog, stop last page, do not disable OS/browser security to sustain FPS.
- [Lossless or supersampled output can be larger/slower] → Medium default, cheap motion tier, one idle refinement, explicit pixel/byte caps and accurate effective scale.
- [No public host sampling/decode/partial-image API] → measure visible pixels, preserve immutable buffers and state limits; no native patch workaround.
- [Shared Git-line extraction changes another panel] → exact before/after Git-line and reduced-motion regressions, narrow packaging changes.
- [Legacy explicit Browser title cannot be distinguished from manual] → preserve named tabs; explicit reset, clearly documented rather than overwrite.
- [Old Medium gets more expensive] → migration table is explicit; maintainer can drop/change this outcome before implementation.

## Migration Plan

1. After approval, implement only selected outcomes in their declared order; keep the draft open while they are unfinished. No live desktop restart or production profile experiment.
2. Add display version 2 with schema-aware reads of both localStorage and canonical client-local shared records. Map v1 Low→Low, Medium→Medium, High→Medium, **Max→Medium**, for every bounded saved tab and last-explicit default; preserve Zoom. Missing FPS→false. New-install default Medium. Choose the authoritative revision **before** migration, migrate once, and do not let an older context remigrate a newer record.
3. Explicit migration costs: old Medium rises from 0.75x/JPEG80 to 1x/JPEG100; old High keeps 1x but JPEG90→100. Old Max keeps its resolution/compression and gets a new name. Geometry corrections can improve actual monitor mapping; migration must not turn old Max into new supersampled Max. Unknown versions/fields are preserved or safely refused, not overwritten.
4. Keep durable browser profile in place. Process ownership/version mismatch needs a graceful owned stop/reconnect, never kill-by-name, profile deletion or input replay. Display migration stores no URLs, titles, cookies or history in the display record.
5. Automatic titles use expiring session-stamped client-local metadata, not durable machine tab names; SDK shared backing may retain private title bytes until cleanup, and existing named tabs are preserved. Missing/expired metadata falls back to Browser. Rollback keeps version-2 preferences intact; the old reader already refuses unknown versions. Do not silently downgrade new choices to v1 or clear names/profile to make rollback work.

## Proof and targeted validation after approval

Planning capture-only pictures are not future native after-proof. Keep all pictures, raw metrics, profiles and personal screenshots outside source control. The required proof list is:

- Before/after **menu** against the supplied current menu and Spaces icon buttons: Zoom heading/left controls at 50/100/125/200%, plus stays fixed; Quality tick, Show FPS tick/off, shared hover/focus, Escape and repeated zoom without closing. Include actual native after-captures, not just the schematic.
- Before/after **start** against the supplied blue-dot screenshot, and before/during/after a **navigation/reload**: exact shared line under the toolbar, no startup text, no height shifts, no animation when idle; reduced motion, timeout and error images. Matched Git warm-line captures prove extraction preservation.
- Both requested sites headed versus baseline, fresh and reused owned profiles, same ordinary manual-input path; record if challenged/refused. No challenge-solving proof is required or permitted.
- High-cadence first launch/first-run/new-page recording, taskbar/Alt-Tab/focus checks, all external window rects outside the real monitor union; hidden/minimized rejected modes not shipped. Two Browser tabs, hidden Herdr tab, last-tab shutdown, crash/recovery and selected remote space without remote browser startup.
- Native small-black/colored-text **crops at every tier against an ordinary real browser at matched Zoom**. Actual 100/125/150/200% OS scales only in a safely isolated display/session; otherwise enumerate available scales and label all others unverified. Include 100/130% app zoom, physical pixel dimensions, 125/150% monitors where available, mixed-DPI move, 4096/8 MiB saturation and host filtering observations. No passing claim based solely on emulated DSF crops.
- Fresh input-to-visible **scroll and hover** p50/p95 before/after at each tier, both synthetic animation and real article: capture/published/coherent-visible rates, blank/backwards samples, byte counts, queue/stage timestamps, effective scale and unmeasurable decode limitation. Preserve the prior 0/150 animation/menu blank baseline and disclose residual tab-return blanks.
- FPS off/on in two existing tabs, new tab and restart; address expansion/right-anchored more button; hidden-FPS timer absence; old Max per-tab/remembered→Medium and all other version/revision cases.
- Automatic title, dynamic title, blank/no-title/loading fallback, malicious controls/length, F2/manual rename (including literal Browser), unnamed restore, legacy named restore, remote-qualified identity, mixed pane and drag preview. Confirm no tab selection/focus or Core rename during automatic updates.
- Run only affected Browser capture/input/cleanup/ACK/preference/chrome/title tests, shared-line/Git-loading regression tests, relevant tab-label/rename tests, customization build/package checks and pinned OpenSpec validation. No full local suite. Report exact commands and actual outcomes; failed experiments are retained, not averaged into passing runs.
