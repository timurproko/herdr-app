# Headed Browser follow-up — implementation and historical evidence

## Current follow-up

The person selected option 1 and approved the `browser-headed` plan (PR 172).
The follow-up integrates a source-built Windows x64 separate-desktop launcher,
private CDP pipe, atomic job membership at process creation, restricted handle
inheritance and parent-death cleanup. Unsupported desktop environments retain
headless fallback, disclosed through existing Requirements feedback only. No
stealth, identity spoofing or challenge solving is introduced. See
[Browser guidance](../BROWSER.md) for current behavior and qualification limits.
Human Google/reCAPTCHA, Cloudflare and DuckDuckGo challenge completion still needs
the person; historical passive visits below do not prove it. The original task
and PR 167 remain historical evidence, not the follow-up's implementation proof.

The remainder of this note is the preserved **pre-follow-up decision record**:
its deferred/unimplemented wording describes PR 167, not the current follow-up.

## Historical status and boundary

Headed launch is **deferred out of PR 167 and the `browser-round-2` OpenSpec change**. The coordinator approved shipping the eight completed capture/input/chrome outcomes independently. Production retains `--headless=new`, its private persistent profile, private CDP pipe and explicit **Open in system browser** action. This note preserves the removed outcome, evidence and integration work; it is not an active implementation change or permission to enable headed launch.

The original outcome was: ordinary headed installed Edge/Chrome in the existing private persistent profile, with contained owned windows, ordinary GPU selection, private CDP pipe and safe multi-page lifecycle. Its hard requirement was **no flashing browser windows, taskbar/Alt-Tab entries or focus stealing**. A requirement change or production implementation still needs the person's decision. No prototype launcher, executable, privileged hook, injection or Herdr/Core patch ships in PR 167.

## The three choices

1. **Approve a separate-owned-desktop implementation.** This is the recommended direction if headed compatibility is wanted without the observed taskbar blip. The Windows prototype is viable, but packaging, security and integrated qualification remain work, not an already shipped feature.
2. **Explicitly accept a brief taskbar blip.** Create-then-style fails the current no-entry requirement. Only the person may revise that requirement; do not silently treat final hidden/tool-window state as pre-exposure containment.
3. **Retain headless plus explicit external-open.** This already ships with the eight completed outcomes. Cookies/login state remain separate from the system browser; sites can still refuse embedded browsing.

No option has been selected on the person's behalf. A future implementation needs its own approved change rather than reopening the completed eight-outcome contract implicitly.

## Separate owned Win32 DESKTOP prototype

An external disposable launcher used this ordering:

1. `CreateDesktop` for a new owned name.
2. Suspended `CreateProcess` with `STARTUPINFO.lpDesktop` set before any browser code runs.
3. Assign the browser tree to a kill-on-close Job Object, then `ResumeThread`.
4. Forward only a restricted inherited-handle list, including private CDP CRT descriptors 3/4.

It never switched the person's input desktop, exposed a debugger port or reused a personal profile. It used the ordinary installed browser and did not suppress automation reporting, patch browser identity, solve challenges or alter native Herdr/Core. The initial prototype had a native-marshalling error and crashed before browser creation; that was corrected, and its desktop was independently confirmed gone. The final normal and forced-launcher-exit cases were repeated for both engines.

### Verified results

| Check | Chrome 158.0.8127.107 | Edge 158.0.4370.45 |
| --- | --- | --- |
| Real rendered fixture pixels; GPU compositing/WebGL enabled | Yes | Yes |
| Two simultaneous raw screencast streams | About 27–29 frames/s each | About 28–29 frames/s each |
| Move/down/up/key delivery | Each delivered | Each delivered |
| Editable input and wheel | Both pages inserted `a`, scrolled 200 CSS pixels | Both pages inserted `a`, scrolled 200 CSS pixels |
| Automation reporting | `navigator.webdriver === true` | `navigator.webdriver === true` |
| Two page windows, popup target and alert acceptance | Exercised | Exercised |
| File chooser | Intercepted, not allowed through to native picker | Intercepted, not allowed through to native picker |
| 401 authentication navigation | Exercised; not exhaustive dialog-presentation proof | Exercised; not exhaustive dialog-presentation proof |
| New browser HWNDs on the person's desktop | None observed | None observed |
| Taskbar UIA before/during/after | Empty | Empty |
| Normal browser exit | No browser processes; desktop object gone | No browser processes; desktop object gone |
| Forced launcher termination | No browser processes; desktop object gone | No browser processes; desktop object gone |

The default-desktop observer watched the browser root **and all newly created Chrome-class top-level HWNDs**, including otherwise untracked child-process windows. It did not merely check final state or inspect the isolated desktop. Maximum default-desktop sampling gaps were 32–37 ms. Actual Alt-Tab UI and every native/broker dialog were not exhaustively exercised. These are prototype results, not a blanket production no-flash certification. Raw capture rates are not Herdr visible FPS.

Fresh passive visits loaded both Pravda and DuckDuckGo content in both engines, still with webdriver true. No challenge was clicked or solved. Trials were sequential and do not establish which site signal caused acceptance or guarantee future acceptance. Backgrounding switches were ordinary scheduling controls, not anti-detection patches.

## Twenty create-then-style starts: actual blip measurements

Twenty fresh Chrome processes each opened a first window, a same-window tab and a second window. Styling was requested immediately after each window's CDP creation response. The observer applied tool-window/no-activate styles to the exact owned PID's HWNDs; it did not hide/minimize the render surface or identify ownership by title alone.

| Observation | Result |
| --- | --- |
| Fresh process starts | 20 |
| Actual visible taskbar peer intervals | 40, one for each new top-level page window |
| UIA-observed duration minimum / maximum | 21.49 / 131.06 ms |
| UIA-observed p50 / p95 | 57.96 / 89.25 ms |
| Native shell-eligible-before-style minimum / maximum | 1.84 / 49.12 ms |
| Native shell-eligible p50 / p95 | 9.85 / 24.88 ms |
| Maximum UIA / native observer gap | 82.38 / 63.56 ms |
| Sampled foreground takeover / on-screen browser HWND | 0 / 0 in this Chrome run |
| Same-window tab | Reused the styled HWND; no new taskbar peer interval |
| Second window | New HWND and a new peer interval |

The actual peer was `Google Chrome - 1 running window`, `ControlType.Button`, class `Taskbar.TaskListButtonAutomationPeer`, `offscreen:false`. These are **UIA/provider intervals with sampling uncertainty**, not exact physical-pixel presentation duration. Explorer can retain its peer after native styling. Actual Alt-Tab presentation was not opened/proven.

Exposure is **per top-level browser window**, not just once per process and not automatically once per same-window tab. The current Browser companion creates a new window for each owned pane (`newWindow:true`), so simply removing headless would expose each such pane. All 20 browsers and the observer exited normally. This approach cannot satisfy the existing zero-entry requirement.

## Earlier containment and compatibility evidence

The first implementation attempt stopped rather than ship a racy containment path. A prestarted polling guard looked successful in one fast trial, but a **125 ms scheduling-delay** trial caught both page windows visible, uncloaked, ownerless and shell-eligible before styling. Styling after creation is not atomic with Chromium window creation/show, and CDP offers no native tool-window/no-activate parameter at target creation.

Protocol `hidden:true` targets, even with focus emulation, produced **zero frames over three seconds** and input timed out. Blanket Win32 hiding or minimization likewise stalled rendering. These are not acceptable fallback implementations. An Edge-owned visible-style/uncloaked auxiliary HWND appeared at physical bounds `(0,0)-(1048,728)` in an older off-screen trial; its capture showed underlying desktop, **not proof of a painted browser flash**. Do not equate window styles with presented pixels.

### Planning capture states

These three-second samples were raw CDP capture with immediate ACK, not Herdr file/UI publication. Input timings were move-plus-wheel ACK, not input-to-visible latency.

| State | Capture | Input/rendering observation |
| --- | --- | --- |
| Headless baseline | 82 frames, 27.3/s | Move delivered, scroll 200; about 51 ms two-command ACK |
| Headed on-screen GPU | 80, 26.7/s | Move/scroll delivered, about 51 ms ACK |
| Headed on-screen software | 82–83, 27.3–27.7/s | Move/scroll delivered, about 37–61 ms ACK; not a GPU gain proof |
| Headed off-screen ordinary defaults | 0 | Hidden visibility, stopped animation, input timeout; reject |
| Off-screen plus ordinary anti-background-throttling switches | 90, 30/s | Visible page, move/scroll delivered, about 55 ms ACK |
| Win32 hidden, same switches | 1 then stalled | Input timeout; reject |
| Minimized, same switches | 1 then stalled | Input timeout; reject |
| No startup window, two off-screen page windows | 85/86 each in about 3 s | Both streams/input progressed; no sampled foreground takeover |
| Same two-page trial with owned tool-window styles | 92/85 each | Capture continued, but later shell measurement proved the creation-time race |

The tested scheduling combination was `--disable-backgrounding-occluded-windows`, `--disable-renderer-backgrounding`, `--disable-background-timer-throttling`; independent necessity of each switch was not established. Initial `Target.createTarget` left/top/size worked, but a future off-screen approach must use the real monitor/work-area union, not assume a magic negative coordinate is off every monitor. Immediate screencast startup was once refused until the page initialized; readiness must be bounded. Shutdown ACK refusal does not authorize replaying user actions.

### Planning site variants and interpretation

Stock Edge 158.0.4370.45, Windows 192 DPI/200%, NVIDIA RTX 5090 Laptop GPU and fresh owned profiles were used. Passive waits were eight seconds in initial trials; no challenge interaction. Headless reproduced Cloudflare verification on Pravda and an image challenge on DuckDuckGo; fresh headed pipe trials loaded news/search. Adding `--enable-automation`, permanently enabling Runtime/Network, or forcing software rendering did not change observed headed acceptance. A diagnostic random loopback debugger port naturally reported webdriver false but did not improve acceptance beyond the honest private-pipe trial. That diagnostic port is not a proposed production transport.

Production already lacked `--enable-automation` and `--disable-gpu`. Both headless and headed pipe reported webdriver true and headless already used real NVIDIA/D3D11 acceleration, not SwiftShader. Removing nonexistent flags, hiding webdriver or adding GPU flags is not a justified fix or promised FPS gain. Retain the private pipe.

A persistent test cookie survived a restart of the same disposable profile, but the first accepted headed navigation used a fresh profile. Site-clearance survival across restart remains unproven; preserve ordinary cookies, never manufacture or transfer clearance. No personal profile was inspected.

## What production integration still needs

The removed production tasks are preserved here as future work, not completed tasks of `browser-round-2`:

- Select the person's option and obtain an approved follow-up plan, including Windows-only helper packaging and other-platform behavior. The original 3–5 engineering-day estimate was preliminary, not a commitment or a claim that prototype success finishes integration.
- If separate desktop is selected, package/review the owned launcher and restricted pipe inheritance, Job Object lifecycle, desktop ownership/DACL/resource cleanup, errors and crash recovery. Do not ship the experimental binary directly.
- Preserve the existing persistent private profile, exact owner locks/session identities, eight-page bound, 45-second app lease, last-tab shutdown and conservative frame/profile recovery. Never kill by executable name or delete/reuse uncertain profiles.
- Requalify the real Browser view, not only raw CDP: all Quality/page/app zoom combinations, actual monitor mapping, corner/centre coordinates, OOPIFs, hover, editing, wheel/drag, reserved releases/ACKs and measured coherent-visible frame replacement. DSF alone did not prove extra screencast resolution; retain actual-raster checks.
- Prove two independent Browser panes, switching/hidden Herdr tabs, reload/restart, last-tab exit, abandoned service, browser/launcher crash, sleep/resume and first-run/promotion windows. Include native startup/new-window and full-input recordings, shell/Alt-Tab/focus checks and applicable broker/dialog behavior before claiming the hard containment gate.
- Keep native file chooser/download restrictions unless separately approved. The intercepted file chooser and attempted 401 flow do not establish every native picker/auth/print/OS dialog case.
- Revisit `Page.bringToFront` and page focus without activating a browser on the person's desktop or restoring focus to a stale pane. Never switch the input desktop or add privileged hooks, injection or anti-detection patches.
- Keep browsing GUI-local for remote spaces and localhost. Preserve the explicit system-browser alternative, separate cookies and no automatic launch/navigation replay. No arbitrary agent/CDP/eval endpoint.
- Enable only necessary Page/Target behavior; fixed clipboard/cursor/title reads do not need permanent Runtime/Network/DOM/Debugger/Log enables. Record hardware/software fallback rather than force GPU/blocklist bypasses.
- Document supported platforms and fail behavior explicitly. macOS/Linux background-window containment, real mixed-DPI moves and physical 125/150% monitors remain unverified. A future unsupported-platform policy needs approval; do not silently pretend a tested Windows mechanism applies everywhere.
- Report site acceptance/refusal honestly with matched fresh/reused owned profiles. No site minimum FPS, challenge bypass, identity spoofing, personal-profile reuse, cookie transfer or favicon work is implied.

## Evidence location and retention

Private scripts, profiles, screenshots and receipts remain in the coordinator's task evidence, not this repository. The evidence index is the task report and the following filenames:

- `desktop-summary.json`; final Chrome normal/crash and Edge normal/crash receipt directories, each with `receipt.json`, `cleanup.json`, owned-window samples and rendered fixture pixels.
- `desktop-launcher.cs`, `desktop-probe.cjs`, `desktop-observer.ps1`, `desktop-cleanup.ps1`; prototype sources/binaries remain unshipped.
- `blip-summary.json`; the 20-start run's `receipt.json` and full `observation.json`, with both native and UIA timings.
- Earlier corrected `chrome-postguard-2` receipt (authoritative over the first taskbar-reader variable-collision attempt), delayed pre-guard race and `hidden-focus` receipts.

All owned browsers, observers, app/Core fixtures and servers were stopped; named desktop objects, including failed early prototypes, were independently confirmed gone. Only task/harness ancestors remained in the final process inventory. No personal screenshots, profile files, cookies, credentials or absolute private machine paths are embedded in this note.
