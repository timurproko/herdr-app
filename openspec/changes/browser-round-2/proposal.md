# Proposal

## Why

The person still encounters human-verification loops, soft text and sluggish scrolling in Browser after PRs 159/161. The next round should use an ordinary headed browser and make fidelity, responsiveness and chrome quieter without disguising automation or promising that sites must accept it.

## What Changes

This is a **plan only**. All implementation outcomes remain open; each can be accepted or dropped separately. The table maps directly to the draft PR outcomes and task groups. Estimates are engineering days including focused regressions and disposable native proof, not commitments or additive speedup guarantees.

| Outcome | Delivered result to approve | Risk / rough size |
| --- | --- | --- |
| 1 | Ordinary headed Edge/Chrome in the existing private persistent profile, with owned off-screen Windows windows, ordinary GPU selection, private CDP pipe and safe multi-page lifecycle. | High, 3–5 days: window creation, focus, occlusion and shell visibility are release gates. |
| 2 | One-click Open in system browser for the current HTTP(S) page, available even when a site refuses the embedded stream. | Low, 0.5 day: cookies do not transfer. |
| 3 | No blue dot, Starting the local browser text or redundant body Loading placeholder; real errors stay actionable. | Low, 0.25 day; independent of outcome 8, but intended to ship with it. |
| 4 | Physical-pixel-aware Low/Medium/High/Max tiers, lossless higher fidelity, bounded idle supersampling and versioned preference migration. | High, 3–5 days: actual monitor mapping, screencast raster scale and host filtering need native proof. |
| 5 | Bounded lower-latency input, wheel coalescing, motion-adaptive capture and a coherent measured publication cadence. | High, 2–4 days: preserve input pairing and the blank/backwards-frame fixes. |
| 6 | Standard left-aligned Zoom controls below a muted section label, using shared icon buttons instead of circles or a magnifier. | Low, 0.5 day. |
| 7 | Client-wide Show FPS checked menu option, initially off, with no empty toolbar slot or FPS-only idle timer. | Low, 0.5–1 day: cross-tab/restart reconciliation. |
| 8 | Browser start/navigation/reload use the same thin breathing line as Git, extracted into one shared component, including reduced motion and bounded lifecycle. | Medium, 1–2 days: preserve Git's exact visual behavior during extraction. |
| 9 | Automatic page titles in unnamed Browser tabs, preserving every explicit user name; pane header remains Browser. | Medium, 1–2 days: legacy Browser names are indistinguishable from user names and must be preserved unless explicitly reset. |

- **BREAKING (intentional UI migration):** old Max becomes new Medium, including per-tab and remembered-new-tab choices. Old Low stays Low; old Medium and High map to Medium to avoid a resolution downgrade. This slightly raises old High's encoding cost and raises old Medium from 0.75x/JPEG80 to 1x/JPEG100; that tradeoff is explicit. New installations default to Medium. Existing users' FPS readout disappears until they enable Show FPS. The design calls out these decisions for approval rather than silently upgrading cost.
- Proposed new Medium is the old Max contract: 1x physical resolution, JPEG 100, page layout unchanged. New High uses lossless native-resolution PNG; Max adds an idle-only higher-resolution PNG candidate, not an unmeasured promise that changing deviceScaleFactor improves screencast resolution.
- No stealth libraries, user-agent/client-hint changes, navigator patches, automation-hiding switches, injected evasion scripts or challenge solving. Sites can still refuse. Keep the system-browser alternative and state that plainly.
- A site's favicon is a **separate optional follow-up**, not an implementation outcome in this plan. No default favicon fetch/cache or native icon-model change is authorized.

## Capabilities

### New Capabilities

None. Extend the existing Browser capability rather than introduce another ownership or rendering system.

### Modified Capabilities

- `browser-tabs`: headed screencast ownership; quiet startup and shared load feedback; measurable fidelity/latency; migrated Quality and optional FPS; standard Zoom; safe client-local page-title presentation and system-browser escape hatch.

## Impact

- `src/services/browser/{service,capture,frames,transport}.cjs`: launch/window policy, monitor/raster geometry, page-load/title events, capture bounds and input scheduling. A small owned Windows window/DPI helper must be packaged through `customization.json`, not installed globally or injected into Herdr.
- `src/plugins/browser/mod/{main,display,input,fps}.js`: shared feedback, display schema, Show FPS, adaptive intent and load/title projection. Keep the authenticated bounded page-scoped bridge; no general CDP/eval endpoint.
- `src/ui/{ui,panel-kit,zoom-row}.js` and a shared loading-line module: reuse existing menu/buttons and extract Git's existing line rather than copy it. Preserve Git behavior and package mappings.
- `src/features/tabs/main.js`, `src/ui/tab-rename.js`, Browser opening and client-local metadata: automatic titles without native background renames or user-name loss. No Herdr/Core binary changes or document mutation adapter.
- `docs/BROWSER.md`, relevant test guidance, focused Browser/Git-line/tab-label regressions and disposable Windows proof. No production deployment during planning, no full suite, no personal browser profile access.

Read [design.md](design.md) for experiments, limitations, concrete mechanics, targets and the required before/after proof list. In particular: headless was already GPU accelerated here; headed operation is not a guaranteed FPS boost, and native OS scales 125%/150% were not changed during planning.
