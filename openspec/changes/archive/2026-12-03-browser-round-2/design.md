# Design

## Context and scope

See [proposal.md](proposal.md) for the eight delivered outcomes. The original nine-outcome plan was explicitly rescoped: headed launch is deferred, not unfinished work in this change. Its prototype findings, historical probes, three choices and production qualification checklist are preserved in [the headed Browser follow-up](/docs/planning/browser-headed-follow-up.md). Production retains `--headless=new`, private CDP pipe/profile, GUI-local ownership and explicit Open in system browser.

The planning baseline was PR 161 (`3753b6c`). The eight outcomes were implemented in original order 3, 6, 7, 8, 9, 2, 4, 5; the current proposal/tasks number those remaining outcomes 1–8. This final rescope changes documentation/planning only. No source, tests, tooling or package configuration changes accompany it.

The native image API accepts immutable paths, with no decoded-ready callback, subimage upload or selectable sampling filter. Capture, publication, input ACK and observed presentation therefore remain distinct measurements. A narrow read-only current-window DPI resolver supplements the startup scale; it is not a headed-window containment helper.

## Goals / Non-Goals

**Goals:** readable physical-pixel capture; bounded input/cursor/wheel scheduling; coherent measured replacement; shared quieter progress/controls; safe local preferences and title presentation; an honest explicit external-browser alternative.

**Non-goals:** changing the headless launch policy, shipping a separate-desktop/style helper, asserting zero-entry headed containment, challenge solving, stealth/fingerprint/UA spoofing, personal-profile reuse, general CDP APIs, native App/Core modifications, video/tiles, full native-browser IME/download/popup parity, favicon fetch/cache or guaranteed site FPS/latency.

## Decisions

### 1. Explicit system-browser alternative

The existing menu and genuine-error feedback offer **Open in system browser** through `cx.open_url`. Revalidate the captured current owned page, pane and generation; accept credential-free supported HTTP(S) only, rejecting unsafe schemes, controls, backslashes, invalid ports and stale callbacks. Opening is an explicit GUI-local action, including in remote spaces, never an automatic retry or remote browser launch. Cookies/login/clearance are not transferred and sites can still refuse embedded browsing.

This action is the shipped compatibility escape hatch while production stays headless. A future headed decision cannot silently alter this contract.

### 2. Quiet startup, with genuine recovery

Remove the blue startup dot/text and generic body Loading prose at every duration; no delayed 1.5-second prose replacement. Empty content stays blank until a frame is available, and reload retains the last confirmed frame. Shared progress is provided by outcome 7. A 20-second overall startup deadline, connecting-socket cleanup and generation guards give concise requirements/reconnect feedback instead of endless loading. Do not replay uncertain user actions.

The view requires companion protocol 2 in both guarded startup metadata and the authenticated reply before page acquisition/readiness. Missing/unknown protocols return explicit update recovery, not an endpoint for silent reuse: close all Browser tabs, wait up to the 45-second owned lease, then reopen. Keep the durable private profile and do not kill/adopt a live worker, restart the desktop or replay uncertain input. Protocol 2 binds fractional resize, physical Quality, display/title operations and navigation events; future incompatible contracts must bump both peers. Positive upgrade regression proves fractional resize, High PNG, Medium JPEG100 and matching viewport input readiness after recovery.

### 3. Physical-pixel Quality and versioned intent

Keep builder units, app/window units, physical pixels, page Zoom and capture scale distinct. The actual frame rectangle and its viewport generation map input to CSS coordinates. Read the captured GUI `window.bounds()` and uniquely match a `herdr-app` HWND using DWM visible bounds and GetDpiForWindow. Do not use foreground-window guessing or call startup system DPI per-monitor proof. Coalesce rectangle changes through the existing safety lifecycle; each tab/window retains its own scale. Ambiguous/refused queries retain known/startup scale and disclose **DPI unverified**.

| Tier | Settled output | Trade-off |
| --- | --- | --- |
| Low | 0.5x physical target, JPEG60 | Cheapest tier |
| Medium, new default | 1x/JPEG100, the old Max contract | JPEG remains 4:2:0 |
| High | Native physical lossless PNG | Better colored text; content-dependent encode cost |
| Max | High-size stream plus up-to-2x physical idle PNG | More GPU/rendering work; not universally sharper text |

Planning showed that screencast raster size could remain fixed at 1600×1000 while requested DSF varied from 0.5 to 4. JPEG100 still used 4:2:0, and a JPEG re-encode could not restore chroma detail. The SDK offers no filter selector. Those capture-only crops were not treated as actual Herdr proof.

Implementation uses supported `Emulation.scale` and a separately sized visible surface, with actual encoded-dimension checks. DSF-only stayed undersized; a separately sized view without its transform cropped content; concurrent screenshot experiments broke root/OOPIF input. None of those rejected paths ships. CSS pointer coordinates are explicitly translated to widget coordinates; wheel distance and cursor queries stay CSS-based. Native PNG is not fitted to a fractional pane a second time; spare edges remain margins.

Max keeps its bounded larger view/surface stable for the viewport generation, even while publishing ordinary-size frames. This is a real GPU cost. After 150 ms quiet, change only screencast caps, not CSS layout/hit-test geometry and not screenshot readback. Serialize one control flight plus one latest desired mode; clear quiet work on loading/resize/input, reject late enlarged frames after renewed input and discard obsolete surface generations. Static pages have no repeating refinement loop.

Axes are capped at 4096 and base64 at 8 MiB; decoded raster is at most 4096×4096 (64 MiB RGBA), with existing bounded files/layers and one write/latest frame. The Max menu discloses effective scale, e.g. **1.60x cap**; capped output is not falsely called full 2x.

Native Windows 200%, 100/130% app zoom matrices each passed 16 Quality/page-Zoom combinations, 80 grid clicks and 16 OOPIF toggles. The 130% worst error was 0.334 CSS pixels. Wide-pane Low/Medium/High/Max encoded widths were 1280/2560/2560/4096, with Max 1.6x. A 1600-physical-pixel pane produced true 3200-pixel 2x Max.

Aligned lossless High black/colored text was pixel-identical to an ordinary headed Edge reference using an owned fresh profile. Full-2x Max reduced absolute half-CSS-pixel diagonal coverage error against 32×32-sampled ideal coverage from **206.77 to 65.19**. Supersampled hinting differs and can look softer; fractional capped 1.6x instead scored **215.66**. Recommend High for native text rather than promise Max wins every image. Physical 125/150% monitors and real mixed-DPI moves were unavailable and remain unverified; model/isolation/ambiguity tests do not replace that native evidence.

Choose the authoritative local/live revision before one-time v1→v2 migration. Low stays Low; old Medium/High/Max become Medium in every bounded saved tab and remembered default, retaining Zoom and an explicitly selected Show FPS. Missing FPS is false; fresh default is Medium. Old Medium rises from 0.75x/JPEG80 to 1x/JPEG100; old High changes JPEG90 to 100. Unknown versions/fields are refused, not overwritten. Store at most 256 pane IDs and display intent, no URLs/titles/history/cookies/tokens or portable browsing data.

### 4. Bounded responsiveness and conservative pacing

Mouse replies do not await cursor Runtime evaluation. One latest-point trailing query runs at the existing maximum 5 Hz, with a 100 ms execution budget and socket/session/navigation/viewport guards. Fixed cursor/title/clipboard reads do not need permanent Runtime/Network enables. The authenticated input FIFO, separate exact-frame ACK lane and single-use reserved releases remain bounded and independently owned.

Wheel bursts sum one bounded pending value behind active work, flushed on an 8 ms turn. Direction/modifier/position/generation changes seal the gesture; presses, keys and navigation do not overtake older input. Disconnect or replaced generations discard pending old intent. Saturation preserves release and final barrier slots. No uncertain action is replayed.

Wheel/drag transiently captures Medium/High/Max at **0.75x/JPEG80**, restoring selected fidelity 150 ms after last input even during continuous animation. CSS layout, emulated view geometry, pointer mapping and saved preference do not change; Low stays Low. Unpressed hover retains fidelity. Max idle work cannot block input or publish a stale refinement.

**Retain 50 ms publication.** Medium trials at 50/33/25 ms observed about 15.5/20.5/25.8 forward animation updates/s, but 33 ms rewound 4/24 native hover markers and 25 ms rewound 6/24 plus an animation sample. Neither faster value ships. Retained 50 had zero animation blanks/rewinds and zero backward transitions in 24 hover plus 24 scroll markers. Baseline 50 occasionally rewound markers too; this is not a claim of perfect historical coherence.

Matched article median bytes fell **887.9→241.5 KB (~73%)** and sampled changes **4.6→8.2/s**, with 9.5 publications/s in the single-tier trial. Mouse RPC p50/p95 changed from baseline 64–78/156–158 ms to 48/126 ms (later all-tier Medium: 62/126). Those are ACKs, not visible latency.

The native OS-message/marker probe did **not** establish a physical-latency win: retained 50 observed hover **200/233 ms** and scroll **302/367 ms** p50/p95; baseline hover varied 200–267/236–301, scroll 300/336. GDI readback gaps reached 59–64 ms despite an 8 ms request, plus a marker animation tick. Report that uncertainty and distinguish capture/publication/ACK/presentation. The exploratory hover 60/110 and scroll 70/130 ms targets were **not met**, not acceptance guarantees. Host decode/upload is not separately exposed. Native-browser 60/120 Hz, tiles, video and native sampling/decode work remain out of scope.

### 5. Standard Zoom section

Use a muted Zoom heading matching Quality and a left-aligned row at the Quality options' text edge. Shared `iconButton`, `insetActionChrome`, `subtleActionFill`, 24-unit hit boxes, standard plus/matching minus glyphs and a fixed 44-unit percent slot replace the magnifier/circular controls. Keep 50–200% limits, Tab/accessibility focus, arrow/plus/minus stepping, Escape/outside dismissal and repeated zoom without closing the popover. Page Zoom does not alter app zoom.

### 6. Client-wide optional FPS

Show FPS is a standard checked row after Quality, stored as a revisioned GUI-client-local boolean, not per page or portable. Off means no element, fixed empty width or spacer; the address expands and the menu stays right-anchored. On restores the 64-unit slot; changing digits cannot move controls. Hidden readout has no FPS-only repeating task. Retain the preexisting lifecycle/focus/disable safety callback, cheap per-arrival diagnostic counting and finite enabled refresh/decay. New contexts may not overwrite newer Quality/FPS intent.

### 7. Git's actual shared loading line

Extract Git's renderer/controller/motion policy into packaged shared UI, not copied Browser gradients. Preserve the one-unit absolute track, mirrored accent, 2400 ms breathing, 140 ms fade, original arm/reveal behavior and static reduced-motion appearance. Git's cold/warm feedback stays unchanged.

Browser overlays the line at the navigation toolbar/page boundary without layout-height changes during startup and main-frame navigation/reload. Use existing Page start/stop and loader-bound lifecycle `load`, not permanent Network enable or network idle. Main-frame completion/stop/failure/disconnect retires it; old navigation events cannot clear newer loading, and same-document/subframe activity or long-lived WebSockets do not keep it alive. A 30-second navigation deadline stops abandoned progress with actionable reload/external-open feedback while retaining the last image. Hidden/retired views release animation; no idle loading poll remains.

Correlate same-document starts by main frame, navigation kind, target URL and active epoch: address hash/anchor/history use synthetic navigation loader IDs without another lifecycle load, while script hash/pushState/replaceState may emit only start/within-document/stop. A matching within-document commit ends only that same/provisional load. During an already committed full document load, SPA URL changes update its address but retain its loader-bound completion. Ignore child history and old/mismatched terminal events. An unqualified stop cannot end an uncommitted load; for a committed current loader, a fixed 100 ms read of URL/readyState qualifies actual completion with one active flight and one latest demand across epochs, guarded again by epoch/frame/loader/URL after awaiting. Whole real Edge sequences and delayed stale-stop regressions exercise these paths without enabling Runtime or Network permanently.

### 8. Safe automatic labels, explicit names first

`tab.new {name:'Browser'}` and manual `tab.rename` both mark names explicit, with no public origin flag. New opens omit explicit name; never background-rename Core tabs to simulate automatic naming. Project bounded sanitized facts into the Custom tab/drag renderer only for an unambiguous unnamed Browser tab. Blank/starting/loading shows Browser; loaded empty title uses hostname. Keep pane header Browser, globe and existing 170-unit ellipsis. Controls/bidi formatting are removed, whitespace collapsed and text capped at 256 Unicode characters; no markup executes or title drives navigation.

`Target.targetInfoChanged` invalidates bounded read-only `String(document.title)` requests because native headless metadata sometimes retained a URL. Use a separate control lane, 200 ms execution budget and at most one read/second via the existing safety callback; no permanent Runtime/DOM enable or injected observer. Guard load/session and tab-strip instance birth time.

The client-local projection is bounded, instance-token/creation-time guarded and leased for 45 seconds. SDK shared backing may briefly retain sanitized titles on disk; this is private runtime metadata, not a promise of memory-only storage. Purge on retirement/restart and exclude it from portable exports. Expired facts show Browser. Remote-qualified identities stay GUI-local with no remote browser startup, selection/focus change or Core rename. Mixed panes do not steal another program's identity.

`TabInfo.named===true` wins for F2/manual/another-client names and legacy named Browser tabs. Their origin cannot safely be inferred; preserve them, and let clearing the explicit name or reopening opt into automatic titles. Favicon fetching/caching is a separately approved follow-up, not part of this change.

## Risks / Trade-offs

- [Sites still refuse] → keep truthful automation reporting and explicit system-browser opening; no evasion escalation. Headed containment decisions live only in the follow-up.
- [PNG/supersampling is larger or slower] → Medium default, cheap transient motion tier, bounded output/work and honest effective scale/hinting limits.
- [Mixed-DPI native proof unavailable] → unambiguous read-only mapping, isolated model tests, explicit unverified fallback; no invented hardware evidence.
- [No host decode/filter/partial-image API] → immutable retained buffers, visible-pixel measurements and uncertainty; no native patch workaround or minimum site FPS promise.
- [Shared Git extraction regresses another panel] → affected Git loading/motion/package tests and matched native before/after lifecycle proof.
- [Legacy Browser name origin ambiguous] → preserve explicit names, document reset and never mutate remote Core names automatically.
- [Old Medium/High resource costs rise] → explicit approved migration and rollback refusal of unknown schemas.

## Migration and rollback

Ship only these eight paths on the existing headless companion. Preserve the durable profile, exact owner/session locks, leases, last-tab shutdown and conservative recovery; never kill by name, delete profiles or replay uncertain input. Display migration uses revision-aware v2 records and retains Zoom; old Max does not opt into supersampling. Titles use expiring local facts rather than durable native names. Rollback retains v2 preferences for the old reader to refuse safely, not silently rewrite to v1 or clear names/profile.

## Validation and known gaps

Per-outcome affected scopes passed 16/16, 18/18, 19/19, 135/135, 30/30, 32/32, 25/25 and 26/26 in original implementation order. Final implementation/documentation validation passed 26/26; no full local suite. The shared-line extraction's larger affected scope includes Git/panel regressions, not an unrelated full test run.

Owned native proof covered startup/no prose, menu geometry and repeated Zoom, FPS layout/two-tab/restart behavior, load/reduced-motion/failure lifecycle, Git before/after loading line, title/manual/clear-name behavior, explicit external-open dispatch sink, native input saturation/resize pairing, Quality/page-Zoom/OOPIF matrices, lossless text crops, pacing/article/hover/scroll measurements and cleanup. External-open did not launch a personal profile. Raw metrics/profiles/images remain private outside source control, indexed by the task handoff.

Native 125/150% monitors/mixed-DPI moves, separately exposed host decode/upload and universal supersampling gains are unverified. Physical-latency targets were not met. These disclosed limits do not authorize a new platform policy or silently expand the shipped scope. All headed startup/first-run/taskbar/Alt-Tab/dialog/sleep/lifecycle qualification belongs to the separate follow-up, not this change's completion checklist.
