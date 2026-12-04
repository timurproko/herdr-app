# Proposal

## Why

Browser still needs readable capture, bounded interaction and quieter shared chrome after PRs 159/161. These improvements can ship on the existing headless companion without waiting for a headed-window containment decision or promising that sites must accept automated browsing.

## What Changes

The coordinator approved rescoping PR 167 to these **eight implemented outcomes**. Headed launch is excluded and preserved in [the headed Browser follow-up](/docs/planning/browser-headed-follow-up.md), pending the person's choice. Production stays headless with the explicit Open in system browser action; no experimental launcher or native App/Core change ships.

| Outcome | Delivered result | Important limit |
| --- | --- | --- |
| 1 | Explicit GUI-local Open in system browser for the current supported HTTP(S) page, including a refused embedded page. | No automatic opening, cookie transfer or shared login promise. |
| 2 | No startup blue dot/text or redundant body Loading prose; bounded startup and actionable failures retain confirmed content. | Shared progress line replaces prose, not genuine errors. |
| 3 | Physical-pixel Low/Medium/High/Max tiers, lossless High, bounded idle Max and versioned display migration. | Effective caps and unknown DPI are disclosed; supersampling is not universally sharper text. |
| 4 | Bounded independent cursor/input work, wheel coalescing and transient motion capture, retaining coherent 50 ms pacing. | Faster 33/25 ms candidates rewound frames; physical-latency targets were not met or claimed. |
| 5 | Muted Zoom heading and left-aligned shared standard minus/percentage/plus controls. | Fixed 44-unit percent slot; no circular controls or magnifier. |
| 6 | Client-wide remembered Show FPS, initially off, with no hidden width or FPS-only repeating timer. | Enabled slot reports published frames, not presentation FPS. |
| 7 | Git's actual thin loading line extracted into shared UI and reused for Browser startup/main-frame loads. | Reduced motion, no layout shift, bounded load lifecycle rather than network idle. |
| 8 | Safe automatic page titles for unnamed Browser tabs, preserving explicit/legacy user names and Browser pane identity. | Client-local expiring projection, not background Core renames; favicon remains excluded. |

- **BREAKING (approved UI migration):** old Low stays Low; old Medium/High/Max map to new Medium in per-tab and remembered-new-tab choices, preserving Zoom and unsupported schemas. New installs default to Medium. Old Medium rises from 0.75x/JPEG80 to 1x/JPEG100; old High changes JPEG90 to 100. Old Max does not opt into supersampling. FPS is hidden until explicitly enabled.
- Medium keeps the old Max 1x/JPEG100 contract. High uses native-target lossless PNG; Max adds a bounded up-to-2x idle refinement with actual encoded-dimension checks, not a DSF-only assertion.
- Keep the private profile, private CDP transport and guarded GUI-local ownership. No stealth libraries, UA/client-hint changes, navigator patches, automation suppression, challenge solving, personal-profile reuse or general agent-facing CDP/eval endpoint.
- The follow-up note carries the separate-desktop findings, 20-start blip measurements, three choices and remaining production qualification. Those are not unfinished requirements of this eight-outcome change.

## Capabilities

### New Capabilities

None. Extend the existing Browser capability.

### Modified Capabilities

- `browser-tabs`: quiet startup/shared load feedback; measured fidelity and bounded responsiveness; migrated Quality and optional FPS; standard Zoom; safe client-local automatic titles and explicit system-browser alternative. Existing headless screencast/ownership remains the launch contract.

## Impact

- `src/services/browser/{service,capture,frames,monitor}.cjs`: read-only current-window DPI resolution, actual raster/display geometry, bounded capture modes, load/title events and input scheduling. No headed containment helper is packaged.
- `src/plugins/browser/mod/{main,display,input}.js`, Browser opening and title models: display schema, opt-in FPS, shared feedback and safe GUI-local labels; bounded private page-scoped bridge retained.
- `src/ui/{zoom-row,loading-line,browser-title-model}.js`, normal package mappings and `src/features/tabs/main.js`: shared controls/loading line and tab/drag label projection, preserving explicit names and Git behavior.
- `docs/BROWSER.md`, focused Browser/Git/tab-label regressions and owned disposable native proof. The final rescope is docs/planning only: source, tests, tooling and package configuration are unchanged from the reviewed implementation head.

See [design.md](design.md) for implemented mechanics, migrations, measurements and honest limits. Physical mixed-DPI/125–150% monitor proof and individually exposed host decode/upload are unavailable; neither is invented to claim completion.
