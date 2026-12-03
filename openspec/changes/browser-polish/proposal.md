# Proposal

## Why

The newly shipped Browser is blurry, cropped and difficult to interact with on scaled displays, with visible flicker and reported interactive throughput of only 1–3 fps on real pages. Its chrome also misses shared plugin status, naming, icons and menu conventions; these defects need one coherent correction before the screencast approach can be judged fairly.

## What Changes

- Show Disabled on every disabled plugin card using shared status-badge geometry; put Open Browser in its own final + menu group after both worktree actions.
- Give Browser pane headers and tabs the globe icon and correct name; remove redundant blank-page copy and reserve a fixed fps slot.
- Add the shared-style three-dots menu after fps, with a screenshot-matching Zoom row and Low / Medium / High / Max quality controls, persisted locally per Browser tab.
- Establish one explicit geometry contract for host event/layout units, app/display scale, viewport CSS pixels, page zoom and capture pixels. Eliminate cropping and scale-dependent click/hover offsets.
- Improve default sharpness at high DPI while exposing capture-scale/JPEG-quality tradeoffs that do not alter input geometry or page layout.
- Coalesce unpressed hover moves, preserve acknowledgement progress and correct focus, button pairing, click count and cross-origin/out-of-process iframe input delivery.
- Keep the previous decoded frame visible until replacement is ready; profile and reduce dominant capture, file, decode, repaint and acknowledgement costs without unbounded queues or dropped acknowledgements.
- Extend disposable native proofs with grid/crosshair and cross-origin checkbox fixtures, real-page scrolling/hover benchmarks, scale/zoom/quality matrices and honest host/anti-bot limits.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `browser-tabs`: Browser chrome and controls, scale-correct sharp capture/input, reliable hover/iframe input, flicker-free frame replacement and measured interactive throughput.
- `plugin-integrations`: shared disabled-plugin card status independent of prerequisite availability.

## Impact

- `src/plugins/browser/mod/`, Browser declaration/packaging, and `src/services/browser/{service,frames,config,transport}.cjs` as needed.
- Shared Settings plugin cards, + menu, pane/tab presentation, existing `src/ui/` menu primitives and generated dependency mappings.
- Browser service/view/plugin suites, Settings/menu/pane/tab fixtures that mock touched imports, and opt-in disposable native runners.
- `docs/BROWSER.md`, relevant testing documentation and the two specification deltas in this change.
- No native Herdr/Core changes, production deployment, personal profile access, anti-bot evasion, MCP, agent tools or new remote service. Cloudflare acceptance is not promised by correct input delivery.
