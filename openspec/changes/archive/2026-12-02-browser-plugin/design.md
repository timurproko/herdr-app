# Design

## Context

See proposal.md for motivation and specs/browser-tabs/spec.md for the behavior contract.

Read-only upstream checkout: `noxire-dev/herdr-browser`, revision `2d7e2471f9c23985c097078543b9f5510addcc76`. Its `mod/herdr-browser/main.js` owns CDP sessions, address/input UI and SVG-wrapped JPEG frames. `GAP = 250` delays screencast acknowledgements; `KEEP = 40` bounds recent filenames while three image layers mitigate host decoding/eviction. Its README says approximately 4 FPS; that is upstream's claim, not a measurement made for this task. Its launcher uses port 9333, wildcard origins, a detached process and `~/.herdr-browser`; its MCP and installer are not reusable here.

Observed repository integration points:

- Files/Git use `plugin.js`, `panel.json` and plugin-owned `mod/`; `tools/plugins.mjs` discovers declarations and keeps implementations out of peer mods.
- Files creates viewers with `run('tab.new', {space, mod, props, ...})` rather than an overlay.
- Registry `pluginMenuItems()` already freezes contributions and rechecks enablement on activation. Palette and + menu currently need consumers for their own generic contribution moments.
- `src/services/previews/previews.cjs` uses exclusive locks, private state, bounded startup, leases and owned-child shutdown. Adopt that lifecycle pattern, not its SSH routing.
- Native calls flow through packaged `host.js`; external work belongs in services and deployed runtime mappings, never a source-checkout dependency.

## Goals / Non-Goals

**Goals:** preserve the upstream screencast mechanism while making tab creation, browser ownership, runtime storage and performance evidence native to this customization's plugin architecture.

**Non-Goals:** an embeddable native webview, an agent browser API, general-purpose CDP access, remote execution, automatic browser installation or preview/tunnel changes. No right-sidebar metadata is declared. No native patch or host binary modification is needed.

## Decisions

### 1. Package an off-by-default Tools plugin and a dedicated mod

Create `src/plugins/browser/plugin.js`, `panel.json`, owned helpers/tests and `mod/` with runtime ID `custom-browser`. Register the feature, plugin consumer and service/runtime outputs in `customization.json`; use existing `tools/plugins.mjs` generation rather than a Browser-specific installer or hand-built generated registry. Package the full original MIT text (Copyright 2026 Sina Dilek), source URL and pinned revision beside the adapted mod and retain attribution for any adapted service code. License files must survive build/deploy.

Use the existing plugin API in declaration/helper files and the normal injected host facade inside the mod. Share existing UI/panel kit and icons through panel mappings. Requirements checks only inspect GUI-local Node and Edge/Chrome availability; a remote Settings header must not retarget them or offer remote installation. Merely enabling/checking the plugin starts no browser.

Alternative rejected: vendoring upstream's entire repository or installer, which would add MCP/configuration changes and bypass deployment ownership.

### 2. Open central tabs through generic menu contributions

Declare Open Browser using registry menu contribution moments for the palette and + menu. Add only generic consumers at those surfaces, keeping Browser-specific code in its plugin. Capture destination space and enable generation; revalidate before dispatch. Include the palette's Recent activation path in revalidation so remembered entries cannot bypass disablement. Account for the extra + row in its frozen popup footprint.

A shared plugin-owned opening helper calls native `tab.new` with `mod: 'custom-browser'`, `name: 'Browser'` and unique tab props. The mod also supports direct script creation, for example `run('tab.new', {space, name: 'Browser', mod: 'custom-browser', props: {url: 'https://example.com'}})`. The palette entry satisfies the requested command/palette opening path without installing a new native command. No active/captured valid space means a refused open, not implicit terminal/space creation.

Each central tab owns a Chromium page/window context and unique runtime lease. Preserve basic upstream navigation and input behavior; internal popup pages, if retained, stay owned by that central tab and close with it. Initial blank tabs focus the address input. Validate URL schemes and forward input as data, never shell commands. Every mod startup rechecks Browser enablement, including script-created/restored tabs.

Alternative rejected: `mod.open`, which opens an overlay, or a right-sidebar pane.

### 3. Keep CDP private behind a GUI-local service

Deploy a self-contained Node worker from `src/services/browser/` using normal runtime mappings. Invoke finite startup/status/release operations through the host facade with explicit local routing (`on: null`) independently of the selected space's machine. Spawn browser processes using executable/argument arrays and no shell interpolation.

The worker owns headless Chromium and its CDP connection using `--remote-debugging-pipe`; do not open a DevTools TCP listener at all. Verify pipe support against the installed Edge/Chrome in the disposable-host proof. If unsupported, refuse with a short prerequisite explanation rather than silently enabling an insecure debugger.

The mod connects to a narrow authenticated loopback WebSocket bridge on an OS-assigned port. Use a high-entropy per-service capability plus per-tab session identity, reject web Origin connections, enforce bounded messages, authenticate before any browser operation and constrain requests to the caller's owned pages. Reuse an existing packaged WebSocket dependency where appropriate, preserving its license; do not copy private-action credentials or turn the bridge into an agent tool. Raw CDP and arbitrary browser evaluation are not exposed as a public service. Clipboard access remains an explicit UI action.

Keep endpoint/capability handoff in private machine-local service state and transient mod memory, never portable/shared plugin preferences, argv, URLs containing credentials or logs. Same-OS-user processes are trusted, as elsewhere in the repository; this is not a sandbox against a compromised login account.

Alternative rejected: randomized but directly accessible unauthenticated CDP, which still permits unrelated local clients to control it, and upstream's fixed port/wildcard origins.

### 4. Use guarded owner locks, per-tab leases and bounded teardown

Model service startup after previews: exclusive ownership lock, atomic private state publication, finite readiness deadline, owned child handles and refusal on conflicting or uncertain ownership. Scope service identity to app home and GUI owner; serialize use of the plugin's persistent profile. Do not attach to an arbitrary debugger discovered on the machine.

Keep the private profile and control state under `<appHome>/data/browser/`, with restrictive permissions (and the user's inherited private app-home ACL on Windows). Use ephemeral tab IDs and bounded renewals. Render/init must never synchronously run process work. Open but hidden tabs retain leases; close releases that tab's targets promptly, and last release stops Chromium and the bridge. Disablement revokes the generation and releases all owned sessions even if a Browser tab is not visible. Expiry is the crash fallback, not the ordinary close path; abandoned work should stop within a documented bounded lease (start with previews' 45 seconds).

Guard reloads and duplicate mounts with exact owner/session tokens; old completions cannot revive the service or release a replacement owner. Bound every protocol request and settle pending calls on disconnect. Stop only held child processes; never broad process-name kills. Preserve the persistent profile on close/disable and provide no silent cleanup of unknown files.

### 5. Bound app-home frames while retaining upstream image workarounds

The host refreshes changing images under `mods/` (native trials still exposed occasional image-cache blanks); therefore keep the frame cache under `<appHome>/mods/custom-browser-frames/` with no `mod.json`, never under source or the actual Browser implementation folder. Use private per-session subdirectories, unique filenames and atomic publication so writes do not hot-reload the mod or display partial SVG data. Validate frame dimensions/base64 and cap per-frame payload size.

Keep at most upstream's 40 recent files plus the three explicitly protected on-screen layers and one in-progress write per tab; document/test the exact final bound. Prune previously protected files after layer rotation, not just by subtracting an index (which can leak skipped old files). Allow at most one frame write and one latest replacement, discard obsolete frames and acknowledge them safely rather than accumulating work. Cleanup is confined to exact owned frame identities on tab close, last service exit and safe stale-session recovery.

Alternative rejected: rewriting one shown filename or unconstrained in-memory image churn, both of which upstream identified as blanking/eviction risks in this host.

### 6. Measure throughput before choosing a smaller interval

Use one `FRAME_INTERVAL_MS` constant starting at upstream's 250 ms, not separate hidden throttle timers. Implementation trials selected 0 ms with consumer acknowledgements, one in-progress write and one latest pending frame; CDP acknowledgements are immediate while publication is consumer-bound, avoiding an unbounded native socket backlog. Intrinsic SVG dimensions were reduced from upstream's half to quarter size; JPEG/viewBox dimensions remain full-sized. Host image-cache blanking remains a documented limitation, not a claim of continuous visible FPS. Track distinct frames published by the tab over a monotonic rolling window and show a small muted `N fps` readout; it must fall to zero on idle and reset after navigation/session replacement. Label this as published-frame throughput, not proven compositor FPS.

After approval, use a deterministic local animation/scroll workload served from the disposable task output folder. Record App 0.1.18 executable identity, Edge/Chrome version, viewport/zoom, sample duration and frame counters. Compare 250 ms against 125 ms and, if stable, a lower interval such as 62 ms by changing the same constant between trials. Measure received and published rates, host responsiveness, blanks and bounded file/resource behavior; select the lowest demonstrated stable interval, report actual values and limitations, and do not invent a performance floor. A static-page zero is expected and is not animation throughput.

Native screenshots/receipts and all disposable output remain outside the checkout in the crew task folder. The runner must stop its HTTP server, browser, bridge, disposable App and isolated Core in finally before reporting. No production-home deployment, real sessions, credentials or running user's browser are used.

## Risks / Trade-offs

- Host image decoding/eviction may cap throughput or show blank layers at lower intervals → retain layering and distinct atomic files; compare actual host trials and report the stable measured interval rather than claiming native-webview speed.
- Chromium pipe support and Windows child termination differ by platform → exercise real local Edge/Chrome and scoped process teardown; fail closed on unsupported launch. Report other-platform coverage honestly.
- Close callbacks can be skipped during replacement/crash → retain owner tokens and expiring leases plus a mounted lifecycle path for disablement and normal tab removal.
- Profile contains cookies/history and frames contain private page contents → separate app-home profile, restrictive permissions, bounded transient frames, no portable export or public debug payloads. Normal close preserves profile intentionally.
- IME composition is not equivalent to a native webview; browser/OS file dialogs cannot be embedded → document tested keyboard/clipboard subset, unsupported IME cases and file pickers/uploads. Block downloads for this initial plugin and state that there is no download manager or supported file-picker/upload integration.
- Selected remote spaces can make localhost expectations surprising → state that browsing is GUI-local; no implicit SSH or Lavish reroute.

## Migration Plan

Normal build/deploy installs `custom-browser`, its license and self-contained worker; Browser starts off until enabled. Existing plugin settings, layouts and profiles are preserved. No upstream installer or Claude settings mutation is run. Rollback uses normal guarded deployment; disable Browser first to release owned processes, preserve the private profile, and never broadly delete unknown files.

After approval, add focused source/module tests in plugin/service style, package/dependency checks, and an opt-in disposable native runner. Run only these targeted tests and relevant existing plugin/palette/+ contract tests; no full local suite. The final implementation report must include exact enable/open/script steps, native versus test-only verification, measured trials, known limits and shutdown receipts.
