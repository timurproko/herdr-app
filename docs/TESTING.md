# Testing the repository split

## Robot-free Git PR rows and retained agent jumps

Current behavior supersedes historical robot/slot evidence below: no Git PR row
or ghost renders a fallback robot, blank target or title reservation. Managed
labels alone create stage chips. `tests/git-no-label-stage.test.mjs` exercises
1,680 label/cache transitions across ordinary, pinned, held, coordinator and ghost
rows, states, live owners, widths and 100%/130% zoom.

`node --experimental-vm-modules tests/git-agent-menu.test.mjs` drives the actual
PR popup and panel command bridge: the text-only **Open related agent** item,
immediate guarded focus, stale-target refusal and unchanged row/Open/Copy behavior.
Entry-motion, entry-review, native-scroll and `pr-agent-links` fixtures retain
chip and menu callback coverage through the same production navigation controller,
including held sources, coordinator handoff and cross-worktree geometry. Their
`support/git-agent-action.mjs` adapter invokes the real captured callback; it does
not add a rendered fallback control. Ghost/probe rows remain noninteractive.

`node --experimental-vm-modules tests/git-stage-publication.test.mjs` reproduces
the list/pin discrepancy with real list and targeted transports: the retained
coordinator/list row kept its old label snapshot while a targeted worker read
accepted Build. Both cards already used the same renderer; ownership was not
inventing Build. The regression failed before the repair with an absent list chip
versus the targeted pin's Build. This establishes the cache/publication defect,
not the precise timing of the person's original screenshots.

Label-bearing reads now stamp a qualified enable-generation/read revision. One
bounded native-frame snapshot projects accepted labels/stage onto older row facts,
without replacing their geometry, tasks or checks, starting requests, or granting
agent authority. Narrow safety writes preserve newer labels and cannot veto a
pending label-bearing read solely by finishing later. The fixture covers the real
list and pinned layout, coordinator and held sources, colours, authoritative
absence, stale chip refusal, immutable frames, old replies, failed reads, unrelated
repositories/machines and enable-generation retirement. Existing per-PR ordering,
label-only and shared panel tests remain in the full affected CI-plan set.

Before publication, enumerate both `node scripts/test-ci.mjs --list --windows`
and `--linux`, build fresh packages and run the complete affected Git/shared-panel
plan subset (including packaged consumers), not only changed tests. Live screen
proof is separate and requires direct worker coordination; stop all disposable
instances/servers before reporting. No live desktop check is implied by these
synthetic fixtures.

## Browser cookie/session persistence

`node tests/browser-service.test.mjs` covers ordinary restore/private-pipe/cache
arguments and existing service boundaries. The opt-in real-browser proof is:

```bash
node tests/features/browser-session-native.mjs --run --output /absolute/private/output
```

Use a directory outside the checkout. It creates a new disposable app home and a
loopback HTTP server, never uses personal browser/app data, and never contacts Google.
The server sets persistent and session HttpOnly cookies; a local page sets localStorage.
The runner checks another tab, last-tab/actual worker-browser exit and restart,
app-lifecycle shutdown/service restart and all Quality tiers/page zoom changes.
`session-evidence.json` records browser version, distinct exact PIDs, each state and
all browser/worker/server shutdown receipts. It is not a native desktop restart or
proof of any site's clearance. See `BROWSER.md` for baseline versus final results.
The same fixture also covers off-mode within-session sharing, empty subsequent
sessions, saved-data restoration when back on, and clear while the companion runs.
Worker launch PID/token capture happens before awaiting `start()`. On failure the
runner reconciles that exact disposable home's delayed owner/service records, stops
only a matching authenticated companion, and waits for both recorded processes to
exit. Receipts include launch count and `ownershipComplete`; empty or incomplete
observations never count as stopped. Cleanup allows at most 1,300 observation
turns (about 65 seconds of waits, plus record IO and bounded stop delivery);
incomplete proof fails the command.

`node tests/browser-session-cleanup.test.mjs` deterministically covers delayed first
startup, missing/mismatched ownership, empty arrays and a stop ACK without process
exit. Opt-in fault injection adds `--startup-attempts 1` to the companion command:
startup is expected to return nonzero, but `session-evidence.json` must still show
one observed launch, complete ownership and verified worker/browser/server shutdown.

`tests/browser-privacy.test.mjs` covers local policy revisions, lock/unsafe-path/live
ownership refusals and preservation of dormant saved data. Missing/malformed owner
tokens, missing browser PIDs and partial startup records are refusal cases even when
the worker PID is dead; profile bytes and the policy revision must stay unchanged.
A complete dead worker/browser pair remains eligible for clear. Run
`node --experimental-vm-modules tests/browser-privacy-settings.test.mjs` for production
Settings placement, acknowledged switch state, Cancel/Confirm, busy duplicates,
stale confirmations and GUI-local routing under a remote Settings selection.

After reserving foreground time directly with concurrent native workers, Windows can
run `HERDR_APP_BIN=<verified-0.1.18-exe> node tests/features/browser-privacy-native.mjs
--run --foreground-approved --output <outside-checkout>`. It deploys to a new isolated
home and exercises real native Settings controls plus the real local privacy worker;
its bounded task-folder request channel records screenshots, policy and App/Core
shutdown receipts. It starts no Browser/terminal or external site session. Native
control evidence and real-cookie companion evidence are separate, not a Google test.
`--actions /absolute/private/actions.json` can supply the same bounded requests in
sequence instead of writing `request.json` interactively.

Windows App 0.1.18 (executable SHA-256
`cfea987a8ccffa77fa4e4d463f9a9f13354510eb4e907ca818b5886613e1406c`),
100% app zoom / OS DPI 2 passed real mouse disclosure, default-on, mode confirmation
and Cancel, off/on acknowledgement, Clear confirmation/Cancel/acceptance, unrelated
marker preservation, and policy restoration after a real app restart. App/Core
shutdown receipts were true and no companion/browser started in that Settings proof.
The first native pass exposed a clipped long button label, corrected with the kit's
short Clear label. Keyboard Escape remains **native-unverified**: the first posted-key
trial timed out; the guarded retry could not acquire the exact foreground HWND and
refused to send a key. The successful proof was mouse-driven; it does not certify
keyboard routing, 130% native UI, other physical DPI, macOS/Linux or Chrome runtime.

## Browser Bookmarks

`tests/browser-bookmarks-{storage,context,panel,bridge,toggle}.test.mjs` run with
`node --experimental-vm-modules`. They cover atomic private storage/conflicts,
non-destructive folder deletion, title/URL filtering, actual shared panel/menu/form
rendering, stale scope/generation guards, native new-tab/split capability arguments,
Primary Add/Remove with outline/filled stars. `browser-menu.test.mjs` covers the
first icon row, exact Spaces divider, keyboard order, label-only Quality and unchanged
readiness/cap facts. `browser-bookmarks-panel.test.mjs` also checks shared search/Git
strip anchors at 100%/130%, moved options, header tools and context glyph identities.
`browser-title-navigation.test.mjs` covers bookmark/address/link/history/reload title
sequences and stale title-read races. `browser-requirements.test.mjs` covers both local
requirement rows, the shared Node contract and refusal to infer launch readiness. Independent mod contexts have isolated
session stores: only passive identity/revision metadata is shared, and current-pane
navigation carries a one-shot bookmark ID through native mod commands before the
Browser privately resolves its URL. Popup-local layouts and reordered serialized
scope keys cannot falsely reject a still-current menu; root visibility remains guarded.
Scoped native Enter actions and a stable first-frame menu focus root preserve actual
keyboard selection. The panel test also exercises the real load/client lifecycle:
a cold read canceled before admission or during completion retries on return, while
a visible read failure waits for explicit Refresh rather than spinning. Pending
navigation reads retire on deadline, space, toolbar intent or observed page identity.
The bridge suite pumps actual loading/URL events during the read, covering links,
same-URL reloads, same-document URL round trips and unchanged/stale-event controls.

Opt-in `tests/features/browser-bookmarks-native.mjs --run --output <outside>
--zoom 1|1.3` uses a checksum-verified App 0.1.18 executable from `HERDR_APP_BIN`.
It opens only isolated App/Core/browser profiles and local pages, observes actual
scope/row geometry, sends native input to windows belonging to that disposable PID,
and records screenshots, source hashes and exact shutdown receipts. Obtain an
explicit foreground slot from browser-30fps/t1vc and the current worker before
each trial; no screen-sampling matrix may overlap. The helper is not part of CI.

## Quiet Git add-repository footer

`tests/git-enrollment-identity.test.mjs` uses the real directory/location adapter to
reproduce the coordinator's directory-free render versus cwd-bearing click. It
covers whole-row pointer/Tab targets, Enter/Space, one/many choices, canonical
Settings props and stale source, membership, configuration, visibility and provider
generation guards, scoped native action bindings and consumed-action replay rejection.
`fleet-enrollment`, `choice-menu`, `panel-kit`, `git-right-edge`
and packaged `scripts/usage-summary.test.mjs` cover the shared unfilled Usage/add
row, plus asset, functional-only chevron, hover token, insets and 28px height at
100%/130%, including shared-token mutation. `plugin-prerequisite-ui` exercises the
real expanded Repositories section and filtered Add picker without hook mutation.

Opt-in Windows proof: set `HERDR_APP_BIN` to the checksum-verified 0.1.18 executable
and run `node tests/features/git-notice-native.mjs --run --enrollment --zoom 1
--output <outside-checkout>`; repeat with `--zoom 1.3` and with
`--baseline 0350fe348b1587c648dab1459ceaf15689572aa4` for both zooms. The enrollment
mode delegates to `git-enrollment-native.mjs`. It renders production Usage summary,
ordinary/coordinator enrollment and Settings in a disposable App/Core home with
synthetic topology and enrollment facts. Settings background work is inert. Real OS
pointer hover and owned-window Win32 clicks/Tab/Enter/Space exercise complete-row
activation and the actual filtered Settings destination; baseline captures the old
boxed notice and coordinator render/event key mismatch. Receipts record native
row sizes, input, hashes and App/Core shutdown. Coordinate foreground time directly
with other workers; all pictures and disposable output belong outside the checkout.
No production deployment, real terminals, live accounts or webhook changes occur.
Final paired captures measured identical Usage/Git row heights of 28 native window
units at 100% and 36.5 at 130% (the latter includes host rounding), and identical
ordinary/coordinator Git widths of 374 and 487. Uniform hovered-background samples
from both footers were exactly RGB 46/46/46 at both zooms. The current runs passed
native Tab, Enter/Space, Up/Down and filtered Settings selection; the baseline
reproduced the boxed notice and coordinator render/event key mismatch.

### Closed footer hover release

`panel-kit` and packaged `usage-summary` regressions reject a focus-only background
on the shared row. Native `git-notice-native.mjs --run --enrollment --hover-release
--zoom 1|1.3 --output <outside>` tests second-click, Escape, outside-click and item-choice
closure followed by pointer leave, plus Usage click/close/leave. The open anchor
stays filled while the pointer is away. For a before comparison use
`--baseline 64538cbe05f379092b4309dafe52696e9f4e6aea` (PR 179's finalized head).
Both zooms reproduced retained trigger focus with RGB 46/46/46 after toggle,
Escape and outside close; the fix keeps that focus but returns to idle RGB 34/34/34.
Choosing also clears correctly, and Usage returns to its own idle RGB 42/42/42.
The Usage fixture makes its real summary trigger focusable to exercise activation
without changing shipped Usage behavior. Native receipts include pixel comparisons,
focus facts, source hashes and App/Core shutdown. No live accounts or settings are changed.

## Browser chrome and scaled-page observations

`tests/browser-empty.test.mjs` verifies that blank acquisition and fractional/Max
resize start no frame producer, late blank events still receive CDP ACKs, and an
injected writer failure remains visible after explicit navigation, followed by
successful frame/ACK recovery. Native `browser-polish-native.mjs --menu-polish`
captures empty tab and options at `--zoom 1` / `1.3`, with optional `--baseline`
and isolated ownership/shutdown receipts. The observed native baseline did not
reproduce the person's intermittent writer exception; controlled failure coverage
establishes the admission/error distinction, not the original OS exception.
The focused native path additionally accepts `--empty-only --light` for an
isolated light-theme fixture and `--saved-quality medium` to check preservation.
`tests/support/browser-background.ps1` samples startup/ready-empty screenshots;
at both 100% and 130% the changed renderer retains its live theme token exactly
(dark `#222222` on the tested host, light fixture `#f5f5f5`). These are sampled
native pictures plus an invariant light/dark render test, not continuous compositor
frame certification. The full `--menu-polish` path captures the real status renderer,
active/second-Browser/off/non-Browser states and fixed-width numeric changes;
the following branch item is a synthetic inert layout sentinel. No live branch read,
account or production deployment is needed. Native FPS/Quality keyboard choices
resolve the current production row IDs after Home, not fixed Down counts; pointer
checks include the measured leading bookmark row/divider and production gaps.
`tests/browser-menu-proof.test.mjs` exercises the generated native observer against
the real menu, reproduces the former Max-instead-of-FPS selection, checks both FPS
toggles and Low, and compiles the actual in-memory geometry injections. It launches
no native window; foreground input/compositor proof remains opt-in.
`tests/browser-menu-single-use.test.mjs` additionally models the SDK's element
ownership rule, rejecting reparenting, post-parent mutation and root reuse. It
cycles real Browser and Bookmarks options through repeated open, rerender,
keyboard and dismissal frames with fresh elements. This is stronger ownership
coverage than the permissive geometry mocks, not a foreground-native claim.

`node --experimental-vm-modules tests/browser-chrome.test.mjs` renders the production
blank/error toolbar and + menu, checking the absent toolbar FPS slot and the
separated final plugin group. `browser-menu.test.mjs` compares real shared sections,
row/check slots and label-only Low/Medium/High/Max under changed DPI/cap facts,
including disabled readiness without any visible or hidden hint text.
`browser-fps-status.test.mjs`
covers active-tab projection, stale/pre-mount/generation/owner guards and idle decay;
packaged `scripts/workspace-status.test.mjs` checks actual status composition,
machine-before-FPS order, fixed numeric width and stable reveal identity on ticks. `tests/plugin-prerequisite-ui.test.mjs` covers shared Disabled status
for Browser, Crew, Files and Usage, including plugins without Requirements; enabled
requirement counts retain their separate assertions.

The opt-in Windows `tests/features/browser-polish-native.mjs --run --output <outside>
--zoom 1|1.25|1.3|1.5 [--baseline <commit>]` requires a checksum-verified 0.1.18
`HERDR_APP_BIN`. It deploys to an isolated home, starts only its own bounded seed,
App/Core, browser and loopback fixtures, and records native pointer bounds, received
grid coordinates, screenshots and animation publication/arrival counts. The page
also contains a cross-site iframe checkbox; its existence alone is not proof of an
out-of-process target or correct iframe input. Current non-baseline mode asserts grid corner/centre coordinates, final hover,
cursor feedback and checkbox toggles with an attached out-of-process iframe target.
`--controls` additionally exercises native Zoom/Quality menu keyboard/pointer actions
and all four Quality levels at page zoom 75/100/125/150%; `--no-matrix` keeps just
the menu/new-tab inheritance checks. It does not certify decoded-frame presentation. It captures the actual
production pane/tab/blank chrome, + menu and disabled Browser detail card. Settings
background tasks are inert. Native pointer messages target only the disposable PID;
OS DPI is recorded independently from app zoom. Shutdown receipts and all pictures
stay outside the checkout. This runner is opt-in, not an ordinary CI test.

`--fps-source` (also accepted as legacy `--fps-unavailable`) checks numeric
post-coalescing view delivery on an active page, `0.0 fps` after a static page
settles, and `— fps` only after navigating to an empty/no-source page. Missing
compositor feedback does not make an active source unavailable. The shared
assertions run against the production model/publisher in the CI-safe
`tests/browser-polish-fps.test.mjs`; publication counts remain diagnostics and the
menu width probe varies delivery values rather than that private counter.

`--sample --benchmark` adds ~30 Hz native `BitBlt` sampling, a visual eight-bit
animation counter, and live Wikipedia article scrolling/hover for every Quality.
The sampler validates window ownership, uses OS-DPI-adjusted coordinates and keeps
the explicitly anchored + popup outside its sampled region. The actual OS pointer
is restored in `finally`. Pixel forward changes and article patch changes are not
an SDK compositor/decode callback. `--format jpeg|png|svg`, `--identity stable|new`,
`--interval <ms>` and `--fixed-resource` are disposable comparison variants;
`--profile-quality high` narrows a profile and `--animation-only` omits the article.
Read-only page inspection and CDP timing probes are inserted only into that
isolated deployed worker, never the shipped service. Invalid/offscreen or slow
GetPixel trials are not performance evidence. See `docs/BROWSER.md` for results.

`tests/browser-buffer.test.mjs`, `tests/browser-ack-lane.test.mjs` and
`tests/browser-profile.test.mjs` cover unwatched ownership-safe frame storage,
aged protected fallbacks, retained image entities, bounded authenticated priority
ACK through held input, paced-resize cancellation, and aligned finite profiling.
`tests/browser-input-cleanup.test.mjs` and `tests/browser-cursor.test.mjs` cover
accepted down/up at saturation, release before viewport replacement, hover leave,
latest trailing cursor queries and stale resize/retirement rejection. Opt-in
`node --experimental-vm-modules tests/features/browser-input-native.mjs --run
--output <outside-checkout>` repeats saturated and old-frame resize pairing in a
real disposable Chromium profile, asserting one down/up and no stuck drag. The
130% polish runner additionally observes hover leaving into chrome and a final
text cursor.

Drag-specific affected CI-plan entries are `tests/browser-pointer.test.mjs`,
`tests/browser-geometry.test.mjs`, `tests/browser-input-cleanup.test.mjs` and
`tests/browser-responsiveness.test.mjs`, each run with `node --experimental-vm-modules`.
They cover edge-clamped held exit/re-entry for both supported buttons, omitted
no-button state, press-bound coordinate mapping, one active/latest pending move,
monotonic coalescing, a final-move/up barrier at saturation, admission wake and
stale gesture rejection. Service tests distinguish CSS content and scrollbar edges
with one metrics read per press, preserving off-content cleanup and ACK independence.

The opt-in input runner also checks real Edge sliders, selection across the page
edge and native scrollbar movement under a held dispatch. It records page scroll
separately from wire order, allows a compositor turn after CDP ACK, asserts settling
without a continuing backlog, and removes its owned profile/browser/frames. This
is headless Chromium evidence, not GPUI or OS-global capture proof.

`HERDR_APP_BIN=<verified-0.1.18-exe> node tests/features/browser-drag-native.mjs --run
--output <outside-checkout> --zoom 1|1.3` adds an owned disposable GPUI window with
an adjacent Herdr element. Native OS pointer movement and button presses
exercise the actual page handlers, cross the image edge, and release over that
neighbor for slider, text-selection and scrollbar gestures. The runner records
actual CDP input, page selection/scroll, host event observations, screenshots, DPI
and shutdown receipts; finally releases the trial button and restores the pointer.
It is an opt-in interaction proof, not a continuous
presentation/FPS measurement or exclusive/global pointer-capture guarantee. Coordinate
foreground ownership with other native workers before running it.

## Browser default search engine

Run `tests/browser-search-settings.test.mjs`, `tests/browser-search.test.mjs` and
`tests/browser-search-live.test.mjs` with `node --experimental-vm-modules`. They cover
production Settings/registry persistence, standard trailing control placement,
engine templates and query encoding, unchanged URL/port refusals, and current
selection reads by independently loaded already-open Browser views.

The opt-in Windows `tests/features/browser-search-native.mjs --run
--foreground-approved --output <outside>` requires the checksum-verified 0.1.18
`HERDR_APP_BIN` and an explicitly coordinated exclusive foreground turn. It mounts
two production address views before the Settings choice, suppresses companion startup
and records navigation destinations rather than requesting public provider pages.
Settings background tasks are inert; its disclosure and dropdown are real controls.
`active-proof.json` in the output folder identifies the owned root/PID. Send one
`request.json` at a time to that root, waiting for `state.json` to be rewritten after each request:
`{"click":[800,400],"expect":{"open":true},"shot":"settings-google"}`, then
`{"click":[970,440],"expect":{"dropdown":true},"shot":"settings-dropdown"}`, then
`{"click":[950,533],"expect":{"engine":"bing","dropdown":false},"expectNoNavigation":true,"shot":"settings-bing"}`.
These client-unit coordinates apply to the default 1280×820 window; inspect the
initial screenshot before using them on another window size. Then send
`{"command":"search","extra":{"text":"native search & test"}}` and finally
`{"done":true}`. The runner asserts both recorded Bing destinations, restarts its
app, captures the restored selection and stops its isolated App/Core in `finally`.
It creates no terminal, companion, browser or server. This proves native control
selection and persistence, not public provider content acceptance.

## Palette and sidebar picker backdrop and repeat triggers

The palette uses the native dialog placement and backdrop shared with Usage/Settings.
Its metadata specifies width 620 and omits height, so the host fits the fixed
410px outer surface (408px body) up to its ordinary 85% window-height cap.
There is no full-window positioner or independent top offset. Filtering keeps that
full-height surface, including with short or empty results. Outside-press capture
stays on the surface. Jump already uses a native dialog and definite list viewport;
its dimensions and separate destination are unchanged. `owned-palette-ui` asserts
native dialog metadata, stable search sizing, the absent positioner and capture dismissal.
`owned-palette-review` covers real installation of the new metadata, rejected malformed
dialogs and guarded inspection of previous owned popup/full-window-dialog payloads
for upgrades/rollback.

`node --experimental-vm-modules tests/owned-palette-ui.test.mjs` and, after a
customization build, `node --experimental-vm-modules dist/scripts/picker-labels.test.mjs`
cover capture-phase outside dismissal, press consumption and idempotent close across
native teardown orderings. Both popups consume the outside press before an underlying
opener can arm its release click; no cross-mod visibility state or debounce is added.
The picker retains its tab/space/agent destination and native palette fallback is unchanged.

Opt-in Windows proof: set `HERDR_APP_BIN` to a checksum-verified 0.1.18 release and run
`node tests/features/settings-palette-native.mjs --run --only triggers --zoom 1 --output <outside>`
(repeat with `--zoom 1.3` and then with
`--baseline f082a8efbd8929fcd8298059ba1e0309eaab4f9e` at each zoom for the pre-centering UI).
The isolated App/Core home uses production dialog and trigger renderers with synthetic
terminal-free topology. Targeted Win32 press/release events, outside/Escape and native
shortcut messages exercise both popups. Shortcut injection temporarily attaches only
the disposable window's input thread and restores its keyboard state in finally; it
sends no global keys. Receipts capture intermediate press/release screenshots and
unchanged overlay-init counts after closing, proving no replacement/flicker, then
confirm App/Core shutdown. No credentials or production deployment are used.

The same trigger run opens production Settings and Usage with inert background
work, capturing all four surfaces against a synthetic terminal-like background.
It records source hashes, OS DPI separately from app zoom, native content bounds,
reconstructed bordered bounds and surface/window center lines. Native text and
Backspace messages filter each search to a short list, zero results and a cleared
query; exact bounds equality is asserted. A smaller window additionally checks the
native 85% height cap and a nonzero results scroll offset. Baseline substitution
includes mod metadata, not only JavaScript. The old 60px top assertion applies only
to the pre-centering palette; all ordinary dialogs assert midpoint centering.

The rule is **exact geometric centering**, not a deliberate upward bias:
`center = (viewport.width / 2, viewport.height / 2)`. Herdr 0.1.18's
`src/window.rs::render_overlays` uses `items_center().justify_center()` for dialogs;
`open_overlay` fits an omitted height up to 0.85 of the viewport. The source was
read-only evidence, not patched. Jump already uses this mechanism with its own
fixed viewport and therefore needs no production change.

Measured at OS DPI 200%, client size 1267×993.5 logical pixels, the window midpoint
was (633.5, 496.75). Before/after palette Y centers were 265 / 496.5 at 100% and
344.5 / 496.5 at 130%. Settings and Usage stayed at 496.5; Jump stayed at 496.5
at 100% and 496.25 at 130%. Those subpixel differences are native pixel rounding,
not a different vertical rule. All X centers were 633.5. Short/empty/cleared searches
left each search surface's bounds exactly unchanged at both zooms. The small-window
palette stayed centered with scrolling at both zooms too.

The runner samples three outside pixels across the main background, sidebar and
title bar. Both baseline and current palette/Jump/Settings/Usage match exactly:
`#1F242A / #131313 / #131313`, versus unobscured
`#303840 / #1D1D1D / #1D1D1D`. Native dimming is retained; no additional scrim or
fade is introduced. Receipts include successful App/Core shutdown.

For this scope, select the existing entries from `ciTestPlan('win32')` rather than
running the full suite: all six `owned-palette-*` tests; packaged feedback,
frame-palette, modal-layout, palette-ui, palette, picker-labels and startup-frames;
source architecture, deployment, feedback-native-stock, palette-native-stock,
runtime-contract, scaffold, scoped-deployment and startup-frames-busy. Use CI's
VM flag, packaged/source cwd, disposable home/temp isolation and `.artifacts/`
prelude. This 21-entry slice includes the strict Feedback/modal fixtures as well as
installation/rollback checks, without changing or relaxing their loaders.

## Shared Settings trailing column

`node --experimental-vm-modules tests/settings-trailing-column.test.mjs` renders the
production Settings row and shared field/disclosure kit across all eleven section
contexts, four widget types, narrow/normal widths, 100%/130% and a changed column token.
`settingsSectionRow` in `settings-kit.js` reserves Plugins' 14px card inset inside the original full-width
rule. Generic `modal-layout.js` stays independent of `ui.js`: the Feedback frame deploys
it as `custom-modal-layout.js` beside `custom-ui.js`, with no sibling named `ui.js`. Card fields reuse enclosure padding, never double it. Page chevrons retain the
Plugins target-to-widget relationship (target edge extends 4px beyond the widget edge).
Profiles/Terminals lists, Machines and Look's sidebar rows consume that same row helper.
`usage-settings-layout`, `plugin-section-geometry`, `settings-refresh`, `settings-catalog`,
`settings-back-button`, `profile-workflow` and `update-markers` retain their existing
interaction/lifecycle contracts; legacy partial fixtures expose the renamed row import.

The native runner above also accepts `--only settings`, with the same zoom/baseline
flags. It captures Usage (switches, provider chevrons and Used/Remaining together),
Plugins > VS Code Remote (enable/nested switches and Reuse/New), Look's font dropdowns
and Spaces. Production Settings initialization uses an inert task context to prevent
background services; preferences/topology are synthetic. Look is scrolled with targeted
native wheel input; the disposable window is enlarged so the complete Usage group fits
at 130%. Paired frames and shutdown receipts stay outside the checkout.

## Canonical Git repository display casing

`node --experimental-vm-modules tests/git-repository-casing.test.mjs` exercises
canonical `nameWithOwner` from existing targeted/page reads, URL fallback, case-only
task-link deduplication and shared fact-cache identity. It checks ordinary,
coordinator and held-source Open/Closed header text, overflow tooltips, plain notices,
header-only All pages and changed-name measurement invalidation with no extra reads.
`fleet-enrollment`, `git-entry-cache`, `git-repository-routing`, `pulls-pagination`,
coordinator-page and mounted-row-budget tests cover the unchanged actions/routes.
There is no separate repository-name label on the hold button: held content uses the
same group/header display projection. Enrollment captions and robot accessibility
text also use display casing, while their captured navigation keys stay unchanged.

Opt-in native `git-loading-native.mjs --run --sidebar --casing --zoom 1.3 --output
<outside>` captures ordinary/coordinator Open/Closed mixed-case headers with actual
packaged renderers and synthetic payloads. It adds no live GitHub/terminal reads and
stops the isolated App/Core in finally. This is native pixel proof, not a live-account
lookup; casing facts arrive through the same normalization used by production reads.

## Stable sidebar Loading anchors

`node --experimental-vm-modules tests/sidebar-loading-anchor.test.mjs` compares the real
Git section-header label and shared loading row at two widths and both zooms. The
leading dot's left edge equals the header text anchor; label baseline-producing line
box, font size and row height match. Git delegates to `panel-kit.panelMessage`, using
Plugins Checking's 7px dot, shared 4px gap and 1100ms opacity pulse (0.25 to 1).
Reduced motion stays static; the separate warm line retains its 2400ms lifecycle.
The `empty-state`, `fleet-git`, `git-rate-quiet` and `panel-kit` fixtures assert the
real dot-before-label tree with no trailing slot, preserving lifecycle/authority checks.
Files describes its unchanged 12px disclosure / 16px icon slots to that same component,
not the unrelated 28px control slot. Its isolated loaded row retains x52 / width220 at
280px panel width, with base-relative checks at two widths and both zooms; matching only
the loading and loaded labels would miss a shared unwanted shift. After a build,
`node --experimental-vm-modules tests/files-refresh-policy.test.mjs` additionally compares
its production Loading dot anchor with the first filename at both zooms, keeping
label y/height and row-height assertions. An independent native 21px filename-line
oracle catches PR 160's old fixed 19.5px Loading box; Files passes its row's line-height
token to the generic builder, while Git passes its 19.5px header token. Existing cold/warm
loading, bootstrap, transient-retention and mounted-row-budget tests remain unchanged.

Native paired Git proof:
`node tests/features/git-loading-native.mjs --run --alignment --zoom 1 --output <outside>`
with the verified `HERDR_APP_BIN` used above; repeat at `1.3` and with
`--baseline 8f80ce5`. This targeted mode captures coordinator Loading and its first
header with real native mouse-bound observations; it asserts identical label x/y/height
on the changed renderer. At 100%, the old label was 13 window units right and 2 lower;
at 130%, 17 right and 2.5 lower. Changed label boxes match exactly at both zooms.
That historical proof describes PR 160, before the dot-first correction.

Current paired proof adds `--sidebar` (without `--alignment`) to the native command,
at zoom 1 and 1.3, with `--baseline 7613d6a` for current-main comparison. It renders
actual ordinary/coordinator Git, Files and Plugins Checking side by side, measuring
native label/dot/row boxes through targeted mouse observations. Checking's content
anchor excludes its production label padding. Dot x equals replacement text x;
label y/height and row height equal the real loaded row. Files intentionally corrects
its old native Loading y73/height19.5 to filename y72.5/height21 at 100%; loaded rows
and Git vertical geometry remain unchanged. Screenshots/crops and coordinate receipts
stay outside the checkout. All runs stop their isolated App and Core in finally.

CI run `47066628841` exposed the same two failures on Windows and Ubuntu. Packaged
`feedback.test.mjs`'s strict loader caught a real Feedback dependency-name regression;
keep that loader strict and the generic modal helper independent of Settings UI.
Settings consumers import their row helper from the Settings kit instead. After a
build, run `node --experimental-vm-modules dist/scripts/feedback.test.mjs` and
`dist/scripts/modal-layout.test.mjs`. `tests/git-rate-quiet.test.mjs` now uses the real
panel kit instead of a partial mock requiring an explicit label: Loading is the shared
component's default. Its rate/refusal/backoff, retained-content and recovery assertions
remain, with additional real-label/leading-dot checks. Run it with the same VM flag.
No assertion was relaxed to hide a product regression.

## Menu interaction states

Menus use one `selected` fill for transient pointer/keyboard targets; a saved value
has only its checkmark. `choice-menu` now distinguishes pointer-origin indexes from
keyboard navigation. Focused `tests/choice-menu.test.mjs`,
`tests/claude-session-account.test.mjs` and built `custom-new-menu` shell/panel suites
cover unfilled saved/default rows, keyboard targets and ambiguous shell identities.
`tests/menu-inline-action.test.mjs` checks the role action's retained native Tab
target, matching hover/focus reveal and selected-surface contrast in light/dark
palettes, including disabled state and propagation isolation. + and Start keep the
same shared action mounted with zero resting opacity when not pointer-revealed;
native focus reveals it without unmounting on pointer exit. The shared inline action
is 20px high with 6px horizontal padding and 11px text (formerly 24px/10px/12px),
leaving 4px above and below inside the unchanged 28px menu row. Settings buttons
are unchanged. `menu-trigger-native.mjs --start-page --only initial` captures the
real Start renderer with a synthetic hovered profile; `--baseline <commit>` uses
that commit's shared UI skin for before/after comparison. The normal + fixture's
keyboard Tab frames exercise actual native focus reveal. `--real-pointer` additionally
moves the OS pointer inside the disposable window for actual row/button hover and
restores its original position during cleanup; the four paired 100%/130% before/after
runs use that flag. Synthetic pointer-message frames that show no revealed button
are not hover evidence.
Handmade font, shell-detail, plugin checklist, folder and preview rows use shared
`menuItemChrome` rather than a separate faint hover colour. These fixtures assert
production render trees, not native input or pixels; the change's inventory tracks
native proof separately.

## Menu geometry and the trigger pattern

`ui.menuSurface` uses one balanced 4px inset on every side, and `ui.MENU` holds the
only menu metrics: border, 30px heading, 9px separator, `minWidth` 180, `maxWidth` 360
and the trigger-to-menu `gap` of 2px. `menuWidth(el)` applies the width range: a menu
is content-sized from 180 up to 360 and carries no fixed width of its own.
`menuFootprint(rows,{headings,separators,gaps})` is the single numeric overlay height
(Panel Show, +, footer, Files and PR context menus).

Every click-opened menu goes through `ui.dropdown` (native Popover), usually via
`menuPopover`, `optionsPopover`, `choiceDropdown` or the Settings field pickers:
the trigger keeps its own hover and stays filled while open; the menu opens below
(above at the window edge, `dropdownPlacement`) after `MENU.gap`, never over the
trigger; the same trigger closes it; outside click and Escape close it; the fill
leaves with the menu. `beside` opens next to a collapsed-rail trigger (bottom-aligned
near the window bottom). Right-click menus open at the pointer and have no trigger.
Collapsed-rail items use `railCentre` so icons, badges and their fills share one axis.
Search/folder/colour/font pickers keep their own composed chrome and widths.

Targeted checks: `tests/choice-menu.test.mjs`, `tests/menu-popover.test.mjs`,
`tests/sidebar-footer.test.mjs` (rail three-dots beside, toggle, content width),
`tests/sidebar-compact-items.test.mjs` (rail axis), `tests/file-delete.test.mjs`,
`tests/git-context-menu.test.mjs`, `tests/sidebar-plugins.test.mjs`,
`tests/usage-settings-layout.test.mjs` (page-level disclosure fill is the content
column; cards keep the hanging fill) and, after `npm run build`, packaged
`dist/mods/custom-new-menu/panel-switch.test.mjs` and `shell-switch.test.mjs`.

Agents' header spacing follows the options hover box, not Spaces' title inset:
clear top gap below the divider equals the box's existing right gap. Its unchanged
32px header already centres the unchanged 28px button with 2px above it. A header
margin supplies the deficit: 4px expanded (6px right gap), 6px in the 44px rail
(8px right gap), derived from actual sidebar width in other compact states.
`tests/sidebar-compact-items.test.mjs` covers 44/76/120px at 100%/130%; the complete
`tests/header-trailing-column.test.mjs` also varies shared trailing insets and folds.
Neither asserts equal Spaces/Agents title insets; Spaces and row/control sizes stay
unchanged. This replaces both the old removed 8px inset and the later equal-title rule.

Opt-in native `menu-trigger-native.mjs --agents-spacing --real-pointer --only
agents-spacing --zoom 1|1.3 [--rail] --output <outside>` captures the hovered box and
records native content-box panel/header/button bounds. Add `--baseline 0901066`
for the pre-spacing source. Clear top/right gaps are 6/6px expanded and 8/8px rail
at 100%. At 130%, GPUI raster rounding yields 7.5/8 window units expanded (one
physical pixel difference at the measured 2x DPI) and 10.5/10.5 in the rail; exact
logical geometry is asserted separately. Receipts retain dimensions and App/Core
shutdown. No production measurement callback or pixel-rounding workaround is added.

Opt-in Windows native proof:
`HERDR_APP_BIN=<verified-0.1.18-exe> node tests/features/menu-trigger-native.mjs --run --zoom 1|1.3 [--rail] --output <outside>`
deploys the build into an isolated home with the production Custom layout (the
terminal pane replaced by a static note, synthetic spaces/agents/+ catalog, no
terminals or live reads). Win32 pointer/key messages addressed to the disposable PID
open each icon/title/+ menu, measure trigger and menu bounds, assert no overlap and
close by second click, outside click and Escape; the rail run also measures the
rail's ink centres from the screenshot. Receipts record the executable hash, source
head, logical gaps/widths and App/Core shutdown.

Natively proven at 100% and 130%: the Spaces/Agents/Git three-dots, the Git/Files title
chevron, +, the rail bottom and middle three-dots, the rail axis and Start Crew's
row-hover, button-hover and Tab-focus frames. Follow-up, proven only by unit tests so
far: Settings Usage/Plugins disclosure rows, Settings field pickers, the status-bar
account picker, the terminal title menu, every right-click menu, and Start Crew's
Enter/Space activation (`tests/menu-inline-action.test.mjs`).

## Named component update progress

`tests/update-progress.test.mjs` covers the one display-only formatter, local and
remote aliases, malformed/unknown targets, full-stop status punctuation and unchanged
busy button labels. Plugin row/controller fixtures cover the captured active row
through preflight, action and recheck, independent of selected Settings machine;
Custom row/runner fixtures cover run-qualified receipt progress and reload.
`tests/features/menu-trigger-native.mjs --updates --only initial [--remote]`
renders the real four-row Settings page with frozen local/remote snapshots and no
update dispatch/background updater reads. Pair `--baseline 6bf8c54` with the current
source at `--zoom 1` and `1.3` for native before/after screenshots. Component
controllers have no corner progress toast, and none was added.

Stock App v0.1.18 `defaults/frame/settings/main.js:798` uses only **Updating… your
terminals keep running.** The machine action uses **Updating…** at line 670 and a
separate copying explanation at line 708. No named remote formatter exists there
(or in the audited current upstream Settings/App/Core update paths). The person
explicitly approved **Updating component on display-name**, shared by both models;
this is not claimed to reuse nonexistent native code.

## Shared sidebar options

`node --experimental-vm-modules tests/sidebar-options.test.mjs` covers Agents'
revision-safe bulk default, individual exceptions, Priority/Space/Pinned groups,
single-use callbacks, recreation, case-sensitive rendered identities, empty menus
and stale callbacks. It shares Git's production disclosure model, without assuming
machine-qualified group IDs. `git-disclosure-snapshots`, `git-header-disclosure`
and `agents-grouping` retain their existing targeted regressions. These are
synthetic production-model/render-tree checks, not native popup evidence.
The same test inspects shared row/icon/check geometry, absence of a competing
trigger click handler, keyboard activation, disabled/stale callbacks and the
one-shot focus return after native dismissal. `spaces-crew-label` exercises the
real registry's contributed row through the actual shared Popover, retaining
plugin-disable guards and asserting row-choice dismissal.

Opt-in Windows `tests/features/sidebar-options-native.mjs --run --zoom 1|1.3
--output <outside>` uses `HERDR_APP_BIN` pointing to the checksum-verified 0.1.18
release, an isolated App/Core home and synthetic topology/GitHub transport. Real
Win32 pointer/key events cover all three menus below their icons, same-icon
close without reopening, outside/Escape close, actual trigger focus return, every
menu row, both Agents grouping modes, ordinary/coordinator Git and a native
bottom-edge flip. Receipts include screenshots, hashes and App/Core shutdown.
Both 100% and 130% pass. No credentials, real terminals, live GitHub or production
deployment are used. The shared helper adds three fixed trigger builder calls
(bounds observers and optional focus attachment); the mounted-row budget remains
unchanged and still rejects extra per-row work.

The menu-polish regressions additionally reject a fixed/sidebar-width options
surface and any focus-only trigger fill. Pointer hover no longer leaves a keyboard
highlight behind. Options use the same row, section padding and spacing as the +
menu, and shared `menuRow` uses native menus' `selected` token rather than the faint
chrome `hover` token. The native runner captures each menu open, a row hovered and
the focused trigger after same-icon close with the pointer moved away at both zooms.
Screenshot pixel samples compare all three row fills with the real + renderer and
the theme's selection token, and closed trigger backgrounds with their headers.

CI run `46650037633`, Ubuntu job `142651664962`, exposed six older fixture
contracts after finalization at `b6facbf`: packaged `space-rename`,
`fleet-discovery`, `fleet-enrollment`, `fleet-history`, `fleet-read-notices` and
`git-panel-errors`. Trello's deadline test passed in that run. The five Git fixtures
now load the real panel kit instead of partial mocks without `optionsPopover`;
enrollment asserts three distinct retained handles (enrollment, options content,
options trigger), with no allocation during render. The packaged rename fixture
loads the emitted kit and supplies its existing plugin/settings/native-Popover
boundaries. All original rename, scope, enrollment, read-error and mounted-budget
assertions remain. Rebuild before running
`node --experimental-vm-modules dist/scripts/space-rename.test.mjs`; run the other
five source files with the same VM flag. This correction changes fixtures only,
not production UI, native behavior or the accepted pixel-proof sources.

## Coordinator upgrade and Loading recovery

`node --experimental-vm-modules tests/git-coordinator-upgrade.test.mjs` restores
bytes generated by the pre-138 disclosure writer at `acb0304` (plus the older
legacy folded-set key). Its 48 healthy paths cross absent/tasks/all scope,
expanded/bulk/individual/legacy folds, local/pc2 identity and Open/Closed. Confirmed
primary/secondary rate refusals reproduce the former cold Loading trap: pending
leases drained, but unresolved targets/pages remained waiting and quiet rate
classification supplied no notice. Both coordinator scopes now use the existing
rate-limit notice with retained rows, without a false empty tab or early retry.
The healthy upgrade paths do not demonstrate a migration bug.

`node --experimental-vm-modules tests/git-coordinator-loading-bound.test.mjs`
checks the 60-second coordinator no-progress/read-lease deadline independently of
native task completion or finally. Cold/warm hangs, denied admission, unverified
or disconnected provider context, long server deadlines and context retirement
must leave Loading with existing recovery feedback. Good siblings stay visible;
replacement dispatch and late-response rejection use the real shared read owner.
A real exec-admission case retains the abandoned native reservation until actual
settlement. Quiet retry attempts never renew the no-progress budget. Native UI
sleep/blocking can postpone servicing a deadline until the next lifecycle turn.

Opt-in Windows native proof:
`HERDR_APP_BIN=<verified-0.1.18-exe> node tests/features/git-coordinator-loading-native.mjs --run --matrix --output <outside>`
executes 36 production-provider/restoration/Git entries: absent/tasks/all scope,
pre-138 expanded/Collapse all/individual records, local/pc2 topology and both tabs.
Each native run has four project children and four repositories with live Open and
historical Closed links. Scoped source tests add the older legacy key. The runner
records header counts, rendered notices, GitReads transitions, executable hash,
screenshots and app/Core shutdown receipts; every process is isolated and stopped
in finally. Output stays outside the checkout. Normal source tests are discovered
by the existing CI plan; this opt-in script is never auto-run.

Single-run options `--scope tasks|all|absent --fold expanded|collapsed|individual
--scenario healthy|rate|hung --view open|closed --remote` select a case.
`--baseline 47ed91d` reproduces rate-refused Loading in either scope after a
simulated 61 seconds; current code shows the existing rate-limit footer instead.
A never-settling current read shows interrupted-read feedback at that bound, then
manual recovery publishes four sections without the old promise settling.
Only Date.now is advanced for deadline/cooldown proof; native layout/timer callbacks
remain real. This is native synthetic-transport evidence, not proof of the person's
live pc2 failure: the task's Core reported no configured pc2 machine, so its live
account and refusal history could not be inspected. Local positive quota cannot
exclude remote secondary limiting. Healthy migration paths alone did not reproduce
the reported symptom. Existing `git-options-native.mjs` retains actual pointer
scope/bulk/Refresh interaction proof.

`node --experimental-vm-modules tests/git-coordinator-review.test.mjs` reproduces
all four blocking findings from reviews of `48a7cef`: mixed-success/rate siblings
hidden by dirty retry demand; historical-only Open timeouts becoming false empty;
CI safety expiry leaving scheduler/request ownership running; and successful slow
multi-stage/depth reads retired by a whole-flight minute cap. It asserts immediate
partial publication with unknown totals and unchanged server deadlines, persistent
unknown-inventory feedback, automatic safety retry/late-cleanup isolation with real
native reservations, and healthy 21-second-per-command Closed and depth-three Open
completion. Shared stage observers notify only current subscribers and never leak
into native exec options. Both scopes also expose safety-read rate deferrals.

The native runner adds `--scenario partial`: three repositories finish before one
receives HTTP 429. Against `--baseline 48a7cef` both scopes show zero rows; current
code displays the three successful sections beside the unchanged rate notice,
then all four after recovery. Paired pictures and shutdown receipts remain outside
the checkout. This is native synthetic-transport proof, not a live pc2 diagnosis.

CI run `46626563308` failed the same two source tests on Windows and Ubuntu.
`fleet-reported-history` now gives zero-delay callbacks a real view context and
retains delayed timers instead of running deadlines as immediate microtasks.
`git-deferred-repositories` now requires healthy siblings plus rate feedback rather
than the superseded rate-Loading barrier, preserving all count, fold, automatic
retry, hidden/superseded and warm-retention assertions.

## Coordinator pull request scope

`node --experimental-vm-modules tests/git-coordinator-scope.test.mjs` drives the
real menu and both coordinator owners with query-faithful synthetic GitHub pages.
It covers default task membership versus unrelated-author All rows, full repository
counts, ten-row cursors, old merged Closed PRs, hidden-tab isolation, append failure
retention/retry, initialized-fold quieting across scope changes, held stale responses,
source removal, local choice restoration, invalid storage, ordinary omission,
provider/disable generations and three-repository concurrency. Cold page operation
ceilings are two for Open and three for Closed, excluding existing diagnosis.
The menu's two scope rows have standard checks and no tooltip or explanatory text.
This proves model/render-tree behavior and request shapes, not native popup pixels
or live GitHub delivery. No running app, credentials or native sessions are touched.

`node --experimental-vm-modules tests/git-coordinator-tab-regressions.test.mjs`
reproduces all three review findings before their fix: hidden-tab webhook demand
was lost, saved All folds stranded an unread positive Closed section, and refreshed
rows ignored GitHub page order. It now asserts deferred invalidation until tab entry,
zero hidden-tab reads, restart → Open bootstrap → usable folded Closed header,
zero group reads on manual Refresh, independent expansion with first-page Loading,
same-scope verification retention, and newest-first Open/Closed publication.
Headers use actual positive per-tab totals, never synthetic PRs. Per-tab presentation
readiness separates quiet headers from loaded lists; ordinary shared reveal geometry
and mounted-row budgets remain unchanged.
CI regressions retain exact revision/handle assertions and real Popover shape.
`plugin-ui-contract` enforces menu composition in the shared panel kit, while
`git-frame-lookups` retains its one-native-identity-read-per-frame bound.
The same file walks every entry into All scope (restart with All saved, menu toggle
from Open or Closed, tab switches, Refresh, individual fold/unfold, Collapse all and
Expand all in both orders, All → task → All) with Collapse all saved before and folds
made after bootstrap. After each step it asserts that a repository with PRs in the
selected tab is visible as a header or rows, and that `No … pull requests` appears
only when that tab is known to be empty.

`node --experimental-vm-modules tests/git-coordinator-page-states.test.mjs` checks the
All-scope page state table generically: 96 paths of menu toggle or restart, no fold,
Collapse all or either repository folded, Open or Closed, either repository finishing
last while the other settles, and its read succeeding, failing then recovering on
Refresh, or failing then recovering at the retry deadline. Each path also runs
Refresh, both tab switches and Collapse all / Expand all. It asserts that nothing
visible disappears because a sibling settles, failed reads keep last-good rows and
recover, folded groups with known totals stay quiet, and the empty message appears
only when the selected tab is known to be empty. Before the fix, 32 of the 96 paths
failed.

## Git options and disclosure snapshots

`node --experimental-vm-modules tests/git-options-identity.test.mjs` retains the
real location adapter: coordinator frames omit the shell cwd, while event-time
location includes it. It checks matching menu identities, opening and choosing,
coordinator cwd independence, ordinary cwd protection and retired source guards.
Constant-location render fixtures cannot reproduce this native failure.

Opt-in Windows `tests/features/git-options-native.mjs --run --output <outside>`
uses a verified release executable (`HERDR_APP_BIN`), rebuilt packages and an
isolated app/Core home. Repeat with `--zoom 1.3`. Win32 pointer move/down/up events
hit the actual ordinary/coordinator options trigger and menu rows. Assertions
cover opening, one-shot Collapse all / Expand all with stable folds and rendered
bodies, both checked coordinator scope choices with two versus four synthetic PRs,
and hover-revealed Refresh accepting one click and starting reads in both views.
`--baseline <before-commit>` asserts ordinary opening versus the dead coordinator
menu and records its mismatched frame/live keys. Screenshots, logs, executable
hashes and confirmed app/Core shutdown receipts stay outside the checkout. Only
identity and transport are synthetic; no credentials, real terminals, live GitHub
or installed-home deployment are used. This is native pointer/popup proof, not a
claim about live remote delivery.

`node tests/git-disclosure-snapshots.test.mjs` reproduces a storage-order reversal:
an event saves Collapse all, then reconciliation observes pre-action frame bytes.
The byte-only implementation fails immediately; revision ordering retains the choice
and still admits genuinely newer cross-view ABA saves and individual exceptions.
This is a deterministic production-model reproduction, not a trace of the person's
desktop. `git-header-disclosure` drives the actual shared three-dots menu, pointer
and keyboard choices, persisted exceptions, stale callback rejection and geometry.
`git-panel-bootstrap` keeps cold bulk actions disabled inside the open menu; opening
it changes no preference or transport. `git-quiet-collapsed` retains quiet-read guards.
The options button keeps the shared trailing axis with the Agents/Spaces 28px target.
The mounted-row budget separately counts its fixed five nodes/32 operations, plus
four Refresh reveal operations; per-row element, probe and decoration limits remain.

## Title-bar window-control right inset

`node --experimental-vm-modules tests/window-controls-geometry.test.mjs` renders
actual Custom Tabs with the real shared UI, sidebar toggle and drag controller.
At 100%/130%, windowed/maximized and three widths, it asserts a shared 6px Close
hit inset, 20px surface-relative glyph-centre inset, unchanged 28px targets,
16px glyphs and 4px gaps, unchanged leading padding and positive flexible strip
width. It executes the existing window actions and press-propagation guards,
checks restore/maximize glyph selection, native traffic-light exclusion and
layout drag ownership. A shared-inset mutation rejects hardcoded placement;
restoring the former 12px padding fails the independent geometry oracle.
`tests/header-trailing-column.test.mjs` retains actual panel-relative comparison
coverage. These deterministic boxes do not prove native pixels or OS dragging.

## Neutral Git repository absence

`node --experimental-vm-modules tests/git-empty-state.test.mjs` compares actual
ordinary and immutable-entry Open/Closed renders of **Not a git repository** and
**No GitHub repository** against the standard empty-state element at 100%/130%.
It checks identical element styles (including font weight, size and padding),
text anchors and row height, with no error card, repository header or footer.
The original helper-only check did not reproduce the error flag in the real path.
`tests/git-panel-errors.test.mjs` additionally preserves red ordinary/coordinator
failure cards and neutral delayed Retrying; read admission and quiet recovery are
unchanged. These are production render-tree/logical-layout checks, not native pixel proof.

## Bottom-pinned Git read notices

`node --experimental-vm-modules tests/git-notice-footer.test.mjs` exercises real
ordinary/coordinator panel shells with short and overflowing lists at 100%/130%.
It proves bottom-edge footer placement, a smaller independent list viewport,
no inline duplicate or overlap, stationary footer geometry after list scroll-state
changes, native wrapping enabled without truncation, and full space reclamation
when the final notice clears. This reuses the existing Git setup footer
pattern: a non-shrinking flex sibling after the list, not an absolute overlay.
A mixed-success regression adds 23 failing sibling repositories beside healthy
rows at 250px/500px panel heights and 280px/390px widths. The footer is capped at
120 logical pixels and at one third of the measured panel body, with its own
scrollbar and every repository message retained. A changed-only panel-size callback
adjusts the cap after resize/zoom; there is no poller or per-notice measurement.
The geometry model honors intrinsic max-height, including in parent flex
allocation. The test additionally compares a one-line read card with the Settings
card's content height and feeds two/three-line content heights into the
same shell; restoring the old read footer fails the height assertion. Synthetic
geometry alone missed the native size-full scrollbar wrapper: use
`overflow_y_scroll()` with a separately painted paired scrollbar, not
`overflow_y_scrollbar()`, for this intrinsic-height footer.

`tests/features/git-notice-native.mjs --run --zoom 1 --output <outside>` (repeat
with `--zoom 1.3`, set `HERDR_APP_BIN` to the verified release executable) measures
actual shaped text beside the Settings card in a disposable, offline app home.
`--baseline <commit>` records the old renderer. Native 0.1.18 callbacks measured
read/Settings heights of 41/41, 60/60 and 79.5/79.5 pixels for one/two/three lines
at 100%; at 130% they measured 53.5/53.5, 77.5/77.5 and 102.5/102.5. Long text
caps at 120/156 pixels. The old read footer stayed at 120/156 for every case.
These are zoom-scaled native layout units, before the Windows screenshot's device
scale. The fixture captures proof pictures, asserts equal native heights and
stops its own app and isolated Core server in finally; it never uses live accounts.
Setup and read feedback share `notice-footer.js`'s existing raised
info card, outer gutter and padding. Enrollment instead uses the quiet shared
Usage footer row described above. Settings text is bounded for wrapping too.
The legacy hand-linked VMs load this real helper through `git-scroll-modules`;
choice-menu's Settings-mod fixture maps it explicitly. The row harness supplies a
paired native scrollbar stand-in, so inventory/reveal tests assert both the real
scroll area and its correctly keyed absolute scrollbar, all 140 scoped cards,
the height cap and zero notice reveal slots. Packaged location recovery asserts
the exact message inside its shared card rather than indexing past the old shell.
`fleet-read-notices`, `git-read-notice-policy`, `git-empty-state`, `git-right-edge`
and `git-panel-errors` cover scope/fold/history applicability, cold notices without
fake headers, recovery, gutter geometry and mounted-row budgets. Hosted CI's
legacy assertions now require no completed robots, repository-qualified footer
text, no notice-only reveal slots and the real inner motion-region callbacks.
`git-measurement-lifecycle` proves notice text cannot alter list spacers or leave
obsolete notice-height measurements. `git-row-render-budget` accounts separately
for exactly one ordinary footer shell (nine fixed operations), with a mutation
check rejecting growth; its per-row element, probe and operation limits remain
unchanged. Legacy import-stripping harnesses receive the real shared compact-item
helper rather than introducing another implementation. Notice-only
repositories no longer consume scrolling reveal slots. Empty/non-repository body
messages, Loading, the setup card and the quiet enrollment row retain their own presentation.

## Compact sidebar parity and machine folds

`node --experimental-vm-modules tests/sidebar-compact-items.test.mjs` compares
actual complete Spaces/Agents render trees at 100%/130%: identical compact highlight
bounds, radius and panel-relative inset, selected/hover treatment and 1/2-digit
agent content/focus targets. Both consume `sidebarCompactItem` in the shared UI kit.
`spaces-new-hover` now tests that folding/expanding empty and populated local/remote
machines hides/restores both plus and rows, retains connection guards and performs
no creation or selection. `agents-dot-column` and `header-trailing-column` retain
expanded metadata and shared-geometry mutation coverage.

## Completed PR agent controls

`node --experimental-vm-modules tests/git-completed-agent.test.mjs` covers live
related targets in ordinary/coordinator and ghost rows: Closed/Merged omit the
robot and title slot, Open/Draft retain eligibility and captured actions. The
existing `git-row-geometry` matrix also exercises pinned and scrolling Closed/Merged
rows at multiple widths/zooms with unchanged stages, title hover and 74px height.

## Warm Git retry abandonment recovery

`node --experimental-vm-modules tests/git-warm-retry-recovery.test.mjs` reproduces
warm rows → timed-out reads → prolonged Retrying → abandoned native retry task
whose promise never settles → healthy changed checklist facts. Before the fix,
coordinator lease retirement set `dirty=false` with no retry deadline and retained
the old outage deferral: healthy GitHub never received a replacement PR read.
Retirement now clears that obsolete deferral and uses the existing guarded
10-second recheck. Real exec-admission accounting stays held until native settlement;
automatic replacement publishes fresh facts and rejects late retired replies.
The same test covers ordinary recovery, hover-revealed and keyboard-usable header Refresh and
manual transient-cooldown bypass (previously bypassed only rate cooldown, and so a
manual click could perform no actual read). Its fixture now omits check contexts
from list/target responses unless the query actually requests them. This reproduces
the review finding where a successful prefix left the old cooldown blocking a
later checks/target dependency, including when only checks detail fails. Recovery
is now a captured manual-refresh scope, not a first-request or exact-key probe.
Every distinct operation in that scope may cross its captured client backoff once;
only successful completion retires its covered, unchanged cooldowns. Newer failures
and explicit server deadlines remain authoritative; rate-limit credit stays separate.
`git-manual-cooldown.test.mjs` runs 20 ordinary/coordinator and local/remote
cooldown-origin cases across list, target, checks detail, association and counts,
with all five requests in each refresh. It also checks local footer scopes,
covered-only retirement, duplicate-wake rejection, route/credential identity,
newer-failure/rate ordering, lifetime/current guards and invalid GraphQL envelopes.
`git-manual-refresh-matrix.test.mjs` drives 21 controller cases: five origin
kinds across ordinary Open/Closed and coordinator, actual selected-footer and
fallback-count failures, plus detached-HEAD ordering for both owners with list/
checks-detail cooldown origins. The ordinary root/branch lookup completes with
branch exit 1 before the held GitHub list is released; coordinator's actual target
is held while the same scoped local contract settles (it intentionally owns no
production directory probe). Both require later checks dispatch, fresh checklist
publication and notice/backoff retirement without advancing cooldown time.
`git-manual-cooldown` also checks local unexpected exits/throws, caller-accepted
nonzero results, control refusals and genuine GitHub failure flags after a healthy
prefix. `git-target-reads` requires scoped GraphQL exit 1 to remain accepted while
strict dependent-check errors still fail, and rejects leaking contracts to native
exec or a later operation. Query-faithful responses require real dependent reads and
fresh publication before backoff expires. Coordinator totals remain derived from
targeted facts; the fixture does not invent production list/count requests there. Automatic deadlines, folds
and context authority remain unchanged. Existing transient,
bootstrap, busy-refresh and recovered-outage fixtures retain sibling and retirement
coverage. This is a deterministic synthetic reproduction, not observation of the
owner's desktop or proof that this was their exact runtime chain.

## Busy Git Refresh

`node --experimental-vm-modules tests/git-busy-refresh.test.mjs` holds actual ordinary
and coordinator reads, activates Refresh repeatedly by pointer and Enter, and proves
one fresh replacement, rejected old publication, retained warm rows and hidden-demand
retirement. Manual activation now uses Usage's shared 600 ms rotating/disabled
feedback (including keyboard and stale callback duplicate guards), independently
of background activity. Pending/failed manual reads cannot keep the icon disabled
past that shared timer; automatic work remains enabled at normal contrast. `git-refresh-recovery.test.mjs` covers failed cold Open followed by
successful Closed manual Refresh and automatic Open recovery, plus the reverse;
plugin-generation and context retirement still reject obsolete rechecks.
`exec-capacity.test.mjs` also supersedes a real read waiting on the shared
admission helper: no duplicate refusal flood or raw capacity error, and ledger leases
release after the replacement. `sidebar-refresh` retains single-current-request error
coverage; `refresh-feedback` checks unchanged defaults for other consumers.

## Independent Git section progress

`node --experimental-vm-modules tests/git-panel-progress.test.mjs` drives the shown
coordinator's real render/event/manual/safety lifecycle with one folded and one
expanded repository. It holds a dispatched folded read while expanded facts finish
and asserts the expanded publication and busy latch settle without that reply.
It also covers mutable facts, new/merged membership and prompt unfolding. This is
synthetic controller/render proof, not native pixels or a live GitHub session.

`node --experimental-vm-modules tests/git-panel-bootstrap.test.mjs` covers saved
all-collapsed/mixed ordinary and coordinator startup, disabled pointer/keyboard
bulk disclosure, real header/count publication, transient/actionable retry recovery,
abandoned native Tasks and hidden/disabled retirement. The abandoned-task case
uses the real exec-admission helper and leaves the old native promise unresolved
until after Refresh dispatches and publishes. It asserts the abandoned subscriber
and GitReads queue lease retire while its native reservation remains held, then
checks late cleanup preserves replacement facts. Old cold no-read assertions
in `git-quiet-collapsed` and `git-loading-line` now assert bounded bootstrap instead;
initialized collapsed-group and selected-pin quieting assertions remain.

## Transient Git reads and sanitized notices

Run `node --experimental-vm-modules tests/git-transient-reads.test.mjs`,
`tests/git-transient-presentation.test.mjs` and `tests/git-read-notice-policy.test.mjs`
with the same flags. These source-module fixtures inject the exact screenshot
GraphQL incident/request ID, 502/other 5xx, EOF/DNS/reset/timeouts, Retry-After and
quota resets, plus real auth/access/missing-CLI failures. Fake clocks and jitter
prove 2-second exponential growth to a 60-second cap, server deadline lower bounds,
rate floors, success reset, sibling isolation and guarded recovery without a click.
Ordinary/coordinator warm content and cold Loading remain; footer uncertainty
retains the painted pin. Only after five continuous minutes can one neutral outage
line appear; quota and local-only failures never assert a GitHub outage.

The notice fixture checks rendered text and neutral colour, complete private debug
evidence with credential redaction, bounded in-memory retention and sink failure.
The private host console/debug sink uses `[custom-changes:debug]`; shared diagnostics
stay sanitized. Related focused tests are `fleet-read-failures`, `fleet-read-notices`,
`git-rate-quiet`, `git-association-recovery`, `git-entry-review`, `git-discovery-waves`,
`git-checks-fallback`, `git-notices`, `git-read-diagnostics` and `exec-capacity`.
These are synthetic transport/render-tree proofs, not native pixels or a live
GitHub outage. No credentials, live server, app restart or deployment is needed.

The hosted CI regression group also includes `fleet-git`, `fleet-missing-pulls`,
`git-location`, `git-navigation-retention`, `git-panel-errors`, `pulls-pagination`
and `sidebar-refresh`. Rebuild with `npm run build` before `git-location`, which
checks the actual packaged controller. Deadline-aware fixtures now assert silent
root/branch/footer/page recovery and exact retained pins/cursors, while real auth
and repository refusals still exercise visible notices. Missing-PR diagnostic
counts exclude the separate private debug sink. The 100-row render-budget fixture
first asserts cold partial successes stay hidden, then settles that demand before
measuring the unchanged mounted-row and element limits; warm deferred history
keeps those rows without an immediate notice.

`git-actionable-recovery.test.mjs` starts with a valid Git root but no canonical
repository and exercises actual discovery through CLI missing/not-recognized,
authentication, access and non-GitHub-remotes failures. It asserts plain wording,
no Loading trap, ten-second guarded rechecks, automatic recovery, coordinator
recovery and stale/hidden-context cancellation. `git-recovered-outage.test.mjs`
reproduces Open failure → Closed recovery → Open event success and proves successful
replacement removes only the applicable old outage, including targeted association
recovery. Use `node --experimental-vm-modules` for both. Pagination additionally
proves a hidden actionable recheck resumes with its twenty revealed rows intact.
`git-cold-event-recovery.test.mjs` covers first-page auth failure followed by a
failed queued/in-flight event, sign-in and timer/render-driven recovery on both
tabs. It rejects counts-only cold recovery, requires an actual loaded first page
(including authoritative empty pages) and retired recheck state, and proves subsequent renders start no requests.
Warm event pagination continues using the depth-preserving path.

## Usage automatic-reset Settings presentation

`node --experimental-vm-modules tests/usage-reset-inventory.test.mjs` exercises
exhausted/paused provider metadata, failed versus complete empty lists, stable checked
and unchecked choices, legacy consent restoration, private inventory through store
recreation/failure, zero submissions at zero credits and later positive recovery.
All transport is synthetic; it uses the real collector/model/store, not credentials.
`node tests/usage-reset-availability.test.mjs` covers distinct 0/1/2 credit totals,
unknown/stale/partial reads, expiry/cooldown and empty coverage. The Settings layout
fixture also asserts literal available text, blank unknown counts and unchanged
selected summaries, matching the native summary/chevron column at 100% and 130%.
`node --experimental-vm-modules tests/usage-reset-consumers.test.mjs` mounts independent
production module graphs for the footer, dialog and declared Settings renderer. Fake
shared-key subscriptions redraw each real tree; local/remote Claude/Codex manual and
automatic cases cover closed-then-open and already-open dialogs without manual Refresh,
peer display-only publication, late replies, failure, organization isolation and
unchanged pins. `USAGE_STORE_FIXTURE` can select an earlier store source for the same
same-machine cases. The pre-publication store also passes those same-machine cases:
this rules out a separate dialog cache in the simulated lifecycle, not a native
Herdr redraw/lifecycle defect. The reported exact native same-machine symptom has
not been reproduced by this synthetic test; do not describe it as a proven native fix.
`node --experimental-vm-modules tests/usage-reset-publication-race.test.mjs` covers
an earlier peer account error completing before the captured successful follow-up,
and transport-level throw/nonzero/malformed failures both during that follow-up and
before reset with late completion. It asserts shared failure/last-known treatment,
no live pending quota, preservation of newer healthy facts and scoped unrelated
errors, including a peer's already-cached aggregate failure. The rendered-consumer
fixture also covers all three transport failures with same-machine open/closed
dialogs, footer placeholders and blank Settings counts. These reproduce failure
classes that can leave stale values or Refresh-required states until a manual read;
they do not establish the person's exact native widget-fresh/dialog-stale incident.
`node --experimental-vm-modules tests/usage-reset-orderings.test.mjs` generates every
legal ordering of reset start/confirmation, captured account-only read start/result,
and one source-machine or peer full read start/result, respecting single-flight
leases. Across local/remote Claude/Codex and success/account-error/throw/nonzero/
malformed outcomes for both reads, an independent per-account evidence model checks
all intermediate cache projections and Settings counts. Its 2,200 cases perform
52,800 live/availability/newer-fact invariant checks: pending/failed accounts are
never live, older failures cannot hide newer facts, and a scoped success or failure
cannot revive untouched accounts invalidated by an earlier aggregate failure.

`node tests/architecture.test.mjs` also guards the complete-source compressed Usage
worker's 20,000-character transport budget.
`node --experimental-vm-modules tests/exec-cancellation-callers.test.mjs` requires
cancelled Usage reads to retain
the original reports array, release only their own lease and preserve replacement
collectors. Keep these shared-contract tests alongside the feature regressions.

`node tests/usage-reset-model.test.mjs` covers the verified Fable reset alias and
underscore-free sentence-case fallback without changing report facts, literal consent
keys, saved selections or applicability. After `npm run build`,
`node dist/scripts/usage-summary.test.mjs` compares dialog names and accessible reset
actions with Settings choices for known/unknown names and single/multiple credits
on local/remote machines, retaining the existing row geometry.
`node --experimental-vm-modules tests/usage-settings-layout.test.mjs`
loads the real generic renderer and exact Plugins `disclosure()` wrapper with inert
native elements. It covers ordinary switch-row parity, off/on-collapsed/on-expanded
states, shared header/panel/measurement geometry, independent provider/machine folds,
off/on memory, hidden disabled checkbox Tab targets, native checkbox callbacks,
stale-context refusals and independent pointer/Enter/Space switch and group actions.
It also checks the composite setting divider after Codex/before Percentages,
email-first account stacks with left-indented child checkboxes, wider inter-account
spacing and 100%/130% title/header anchors including long email, selected-type summaries,
duplicate grants, unchecked new types, the Fable reset alias and one/both empty or
unavailable providers.
These are synthetic structural/event checks, not native pixels or a screen-reader
session. Existing `usage-plugin.test.mjs` and `usage-auto-reset.test.mjs` remain the
focused lifecycle and spending-safety fixtures (use the same VM flag).

## Shared exec admission and quiet capacity recovery

Run the focused fixtures with `node --experimental-vm-modules tests/exec-admission.test.mjs`,
`tests/exec-read-lifecycle.test.mjs` and `tests/exec-capacity.test.mjs` (the same Node flags
for each). They use fake native promises, clocks and a shared App-model store, never
Core, credentials or live sessions. The admission fixture loads independent real
facade graphs with different policy-local session stores and proves one eight-token
budget, including implicit remote SDK reads and hc's declared timeout allowance.
It covers FIFO, captured routes, finite timeouts, replacement/aborted owners, lease
expiry, exact-token late cleanup, metadata privacy and all normal mod packaging.

The lifecycle fixture joins equivalent reads while preserving independent current
subscribers, never deduplicates actions and exercises the real Git repository reader's
queued-current guard. The capacity fixture covers native thrown and outer RPC
refusals, 100/200/400/800/1600/2000ms backoff, recovery without another event, short
shared-throttled action notices, no action replay, real error preservation and
quoted/base64 child-output exclusions. Actual Git root/page/targeted coordinator
controllers keep warm rows/counts/pins/paging or cold pending; a real Settings folder
reader likewise retains confirmed content until silent recovery. Successful user data
that quotes the diagnostic is not treated as a host failure.

Related targeted fixtures remain `git-quiet-collapsed.test.mjs`,
`git-association-recovery.test.mjs`, `files-refresh-policy.test.mjs`,
`crew-project-list-wait.test.mjs`, `settings-request-queue.test.mjs`,
`settings-queue-presentation.test.mjs`, `usage-plugin.test.mjs` and
`update-markers.test.mjs`. Rebuild customization output before built Files fixtures.
The request-queue test adapter uses the packaged-style loader so Settings and the
facade import the same classification source rather than duplicate predicates.

`tests/exec-cancellation.test.mjs` uses real Files/Git owners over the admission helper
to cover collapse during queued/dispatched reads, cached-folder rereads, typed singleton
and multi-folder cancellation, successful siblings beside a folded failure and genuine
permission errors. Git cases include hidden entry, hiding before task execution, root
admission, root completion and queued branch follow-up, plus showing again without a
stuck latch. `tests/exec-cancellation-callers.test.mjs` checks that Crew/fleet, private
actions, prerequisite checks and Trello preserve cancellation identity, while profile
catalogs, the folder picker and Usage retain quiet cached state without fallback IO.
Real permission/transport failures retain normal diagnostics. Run both with the same
`node --experimental-vm-modules` prefix. The refresh-control fixture now uses shown Git
and settles its first page explicitly; hidden cold root IO is no longer an assumption.
The packaged `tests/git-location.test.mjs` fixture likewise supplies a genuinely shown
layout while isolating automatic page discovery/passive inventory from its explicit
cwd, footer and page scenarios. It asserts that built main.js matches current source,
so stale output cannot hide an admission regression. Rebuild before running it; hidden
root/follow-up refusal remains covered by `exec-cancellation.test.mjs`.

These are synthetic regression proofs, not native pixels or a hard process limit.
A native exec may outlive its timeout-plus-fifteen-second lease. Eight slots of
headroom and silent read backoff are the accepted best-effort mitigation; upstream
cancellation with completion acknowledgement remains a follow-up.

## Silent Start close

`node --experimental-vm-modules tests/close-space.test.mjs` covers direct helpers
and the actual pane-header X: local/remote Start-only spaces close silently under
all confirmation/retention combinations; stale/replaced/contradictory panes
cannot close new work. Fresh local/remote split Start headers issue only pane.close;
stale sole-Start/split handlers cannot escalate when sibling membership changes.
Start beside work cannot close that space. Existing ordinary
work, other-mod, agent/terminal counts, native split, focus and confirmation cases
remain in the same targeted synthetic suite. Its positive-switch matrix saves
ON/OFF through the real preference boundary and exercises local/remote final-tab
and pane closes, actual Agents/tab/pane menus, Jump Ctrl+D, real palette activation
through Tabs' key receiver, and close shortcuts with confirmation on/off. Accepted
confirmations retain their captured machine-qualified space/tab after focus moves.
No terminal is actually closed.

`node --experimental-vm-modules tests/spaces-startup.test.mjs` also checks an
OFF-to-ON change before queued local/remote Start acknowledgements. The
`spaces-settings` fixture exercises process exits on both machines under both
positive values, including confirmation enabled, live OFF cleanup, already-empty
preservation, split protection, automatic Firstmate-space nonretention and
move-specific Start protection. `space-start` confirms policy toggles themselves
never launch a profile or close/start a terminal. The unchanged legacy close alias
keeps existing move-specific policy separate from the positive user setting.

## Start preference and creation bridge

`node --experimental-vm-modules tests/spaces-settings.test.mjs`,
`tests/space-start.test.mjs` and `tests/fleet-preferences.test.mjs` cover the
positive switch's exact text/accessibility label, OFF default, legacy true/false
inversion and inverse version-1 writes. Snapshot round trips retain confirmation
and fleet choices without persisting a competing positive bit. After
`npm run build`, run only `node --experimental-vm-modules dist/scripts/preferences.test.mjs`
for the packaged preference fixture (the source regression file uses packaged
relative imports and is not directly runnable).

`node --experimental-vm-modules tests/space-creation-dispatch.test.mjs` joins actual
Spaces header/empty-row/compact handlers, the shared request adapter, Tabs' existing
native command pump and guarded Start creation with **independent per-mod storage**.
It covers local/pc2 empty and populated targets, one-time delivery, cross-mod swap
protection, unavailable machine/receiver, queue saturation, dispatch/storage failure
and restart no-replay. Joined real exec-admission fixtures hold eight reservations,
release capacity, retry native pre-start refusals, and exhaust the 45-second request
lifetime without choosing the wrong platform or replaying a mutation. Dropped
messages, abandoned tasks and a hung dispatched read get one lifecycle reason.
A screenshot-shaped remote coordinator/two-child fixture leaves local space count
zero; its existing work is unchanged. These synthetic fixtures start no native
processes and do not claim observation of the owner's desktop or real Core load.
The same actual sidebar handlers cover OFF and missing preferences: a single
native `space.new` retains machine/folder with no argv, marker, platform read,
Start creation or tab close. OFF works with an expired receiver or full Start
queue, still refuses an unavailable machine, and never replays uncertain native
submission. A request accepted ON still finishes safely if the switch turns OFF;
the next click immediately takes the native path.

`node --experimental-vm-modules tests/space-creation.test.mjs` executes the real
request queue, adapter and lifecycle against queued host snapshots on local/remote
Windows/Linux/macOS fixtures, with/without an existing space. Its pinned native
launch model in `tests/fixtures/space-creation/native-launch.mjs` transforms fixed
inner argv into the actual local/remote startup-shell wrapper before projecting
terminal facts. A profile sentinel precedes the inner command. Blocked profiles
with delayed Start acknowledgement and exec-style takeover both time out, retaining
the original terminal/program/output and space without close, kill or replay,
including after lease expiry. It also checks exact routing, claim-once behavior,
acknowledged Start before close, stale/split/changed-shell refusal and navigation
preservation. The queued-snapshot adapter matrix accepts ON intent and then turns
OFF in flight, checking captured intent and preventing ordinary retention of
unrelated fixture spaces from obscuring swap assertions.
`node --experimental-vm-modules tests/space-creation-routes.test.mjs` executes the
actual plus/row, compact, menu, picker, palette, shortcut and worktree handlers
through the real shared action and preference decoder in both modes. It checks
explicit agent argv and existing-worktree exceptions, plus package mappings for
every consumer's preference dependency. They start no native process.

## Empty-window sidebar

`node --experimental-vm-modules tests/panel-state.test.mjs`,
`tests/panel-toggle.test.mjs` and `tests/workspace-keys.test.mjs` cover no-space
suspension, initial open/closed and held-state restoration, delayed acknowledgements,
inert/stale controls, plugin/future-format guards and Custom-only native shortcut
inheritance with personal conflicts and CAS retry. These synthetic tests start no
app, server, terminal or real key-file mutation.

## PR 101 combined review and hosted correction

Crew's `tool-inventory.test.mjs` now checks all sixteen actual prerequisites, not a
subset derived from the batch's own list: eleven version requirements include
tasks-axi and quota-axi. It covers every absent/malformed entry and whole-tool-object
fallback, malformed optional hook facts, independent account/pool inputs and retained
Projects rows across the real registry boundary after any upstream failure.
`tool-inventory-script.test.mjs` additionally executes the generated PowerShell with
fake tools in a disposable home: malformed/unreadable/absent/empty/null/scalar/array
hook settings, invalid nested schema and a genuinely missing optional tool all retain
platform/version output. Raw optional-file errors never reach row text.

Ubuntu run 46009169272 also exposed three fixture/render contracts: settings mocks
need passive Popup, verdict captions retain their original single-element structure,
and common sizing must fit the existing mounted-row builder budget. The correction
adds the missing mock and centres verdict text without extra elements or excess
builders. Original render-budget and agent-link assertions remain unchanged.

## Shared header trailing-column geometry

`node --experimental-vm-modules tests/git-stage-trailing-gap.test.mjs` proves the
full-panel 13px-to-6.5px stage gap in 72 ordinary/coordinator/pinned/ghost cases at
100%/130% and 280/390/480px widths. It also asserts unchanged common chip widths,
74px rows and header axes. Stage-bearing strips move their preceding unmanaged
pills with them; unmanaged-only strip alignment retains its existing guards in
`git-right-edge`. This is deterministic render-tree geometry, not native pixel proof.

`node --experimental-vm-modules tests/header-trailing-column.test.mjs` mounts the
actual UI helpers and complete ordinary/coordinator Git panel at 100%/130%. It
compares unchanged Close/bulk/repository icon centres and the stage's derived
half-gap exception, and mounts
actual Files, Spaces/Agents (compact/expanded, folded/open), terminal/agent/Start/file
pane variants, workspace brand and shared modal headers. It mutates only TRAILING's
inset/gap and proves each named consumer follows without changing its hit size. `git-right-edge` and `git-row-geometry` retain independent
outer-gutter, title, three-line, checks/task overflow and mounted-row guards. The
fixed tab-strip operation increase is one separate right-padding call, not a
per-row budget allowance; builder mutation guards remain active.

CI run 46244396525 exposed six older fixture contracts after finalization. The
packaged Files location test now links the real packaged UI; the source-evaluated
pane-folder and tab-arrival fixtures inject the real trailing helpers. Fleet and
pinned-refresh assertions derive the new inset from that shared helper rather
than retaining the former 3px rule. The label fixture checks actual intrinsic 18px
strip geometry and the half-slot right padding, plus the shortened Changes caption's
full tooltip/accessibility. All original routing, folding, animation, label-colour,
clipping, pinned-order and stale-result assertions remain active. Rebuild before
running `dist/scripts/files-location.test.mjs` and `dist/scripts/pane-folder.test.mjs`;
the other four remain source tests, all with `--experimental-vm-modules`.

## Project-kind polish and Git stage sizing

Targeted fake checks: `tests/plugin-row-dismissal.test.mjs`,
`tests/plugin-description-hint.test.mjs`, `tests/settings-request-queue.test.mjs`,
`tests/settings-queue-presentation.test.mjs`, Crew's `tool-inventory.test.mjs` and
`project-kind-set.test.mjs`. They exercise dismissal/focus, declarative information,
capacity admission/retry, retained facts, batching and captured kind acknowledgements.

`node --experimental-vm-modules tests/git-stage-box-geometry.test.mjs` checks
ordinary/coordinator and visible/ghost/probe geometry at 100%/130%, all rounds 2–99,
finite common stage width, centred captions, same-zoom font replacement, retired
font callback rejection, large-round clipping/full hover and independent shortened
left-run verdict sizing, with unchanged title/row geometry.
The existing full row geometry and stage interaction fixtures remain independent.
`tests/agents-grouping.test.mjs` exercises the actual Agents renderer and shared
Spaces block projection with interleaved local/remote snapshots, live native and
attached-child reorder, independent equal-name machine groups, stable local folds,
counts/focus/pins and missing-space fallback. It asserts the original exact Priority
order across native reorder and role-label changes, with no attachment query there.
Verdict boxes yield whole before labels on real overflow, rather than shrinking
their hit target. Only stages share the finite Build/Review/Approved and Build 2–99
maximum plus 6px side padding; verdicts keep their own natural width. A bounded
font/style/zoom-keyed panel probe keeps per-row elements and builder limits unchanged.

`node --experimental-vm-modules tests/pr-stage-native-contract.test.mjs` evaluates
the exact generated native fixture renderer with the production width callback.
Both views at 100%/130% cover cold measurement, repeated cached renders and a
pre-change baseline without the probe helper; mutation guards reject null and
undefined native children. This call-contract check starts no app or server.

Disposable pixel proof (explicit opt-in, output outside the checkout):
`HERDR_APP_BIN=<verified-exe> node tests/features/pr-stage-native.mjs --run --sizing --zoom 1 --output <outside>`;
repeat with `--zoom 1.3` and add `--baseline <before-commit>` for paired pictures.
The existing fixture still supports its original non-sizing pointer scenarios.
The sizing mode uses synthetic agents/PRs, including a long title, Build 10/99,
the Changes verdict and a rare sixteen-digit round. Sizing assertions require Build,
Review, Approved and every round to share one tight fixed stage width while the
left-run verdict owns its natural width, retaining 18px height (native zoom rounding).
Add `--font Verdana` (or another installed wider family) for paired interface-font proof.
Older caption-sized or extra-wide common-width receipts are not current proof.
Receipts record geometry, screenshots, checksum provenance and confirmed disposable
App/Core shutdown. Failed exploratory frames are not accepted proof.


The split retained imported suites, apart from neutral status-reveal labels
and the architecture assertion's moved-guidance path. Preference-home regression
coverage was subsequently added as described below. The directory-loader fixture
now exercises installed sibling paths and selects Git Bash or /bin/bash; other
imported suites retain their existing platform/private-environment assumptions. `npm test` retains the original command and is **not** the hosted CI
selection: it includes installed Core/private-profile assumptions and Windows
recycle operations. Do not run the broad command on a working installation just
to reproduce hosted CI.

## Crew Projects tooltip and slow-list regressions

`node --experimental-vm-modules tests/plugin-description-hint.test.mjs` checks the
three aligned two-column explanations with regular foreground names and muted
descriptions, no separating dashes, wrapping/spacing, identical passive hover/focus content,
no reads and retained support for other declarative table hints.
`node --experimental-vm-modules tests/crew-project-list-wait.test.mjs` drives the real
Crew provider and Settings renderer with synthetic transport time: cold and warm
20-second JSON/legacy reads remain pending past 15 seconds, confirmed rows stay mounted,
and success replaces them coherently. It covers the list-only 60-second deadline,
62-second admission lease, unchanged 15-second capability probes, genuine failure,
no timeout replay and late-response rejection after machine/close/disable/new-refresh
retirement. No real Crew home, SSH machine or wall-clock delay is used.

`tests/features/crew-projects-native.mjs --run --output OUTSIDE_CHECKOUT --zoom 1`
(and `--zoom 1.3`) supplies opt-in Windows native proof with synthetic project rows.
`--before` uses the plan-head tooltip sources at `647129c`, not a live installation.
Set `HERDR_APP_BIN` to a reviewed existing executable. It uses production Settings
and the passive keyboard-focus Popup, not a browser reconstruction or pointer hit-test.
Screenshots, logs, executable hash and App/Core shutdown receipts stay outside the
checkout; no real Crew command, terminal or remote request is allowed. The loading
regression is fake-clock proof, not a claim of live slow-machine end-to-end timing.

## CI trigger and required-check regressions

`node --test scripts/ci-required.test.mjs` checks the workflow event matrix and
aggregate guard alongside the real `scripts/ci-required.mjs` dependency validator.
CI runs for PR open, synchronize, reopen and draft/ready transitions, main pushes
and manual dispatch, not `edited`, `labeled` or `unlabeled`. No CI job consumes the
PR title/body: Readiness uses event/draft, OpenSpec validates checked-out files,
the platform suites test the checkout, and the aggregate uses needs/head facts.
Delivery retains its independent `edited` trigger for body reconciliation; label
additions call only the separate advisory workflow.

The `CI required` name and all three dependencies remain unchanged. Its explicit
`!cancelled()` status guard still runs after a genuine dependency failure (without
Actions' implicit success gate), but skips a cancelled/superseded run. Drafts still
skip suites and the aggregate; unexpected skips in a ready run still fail closed.
The tests cover these cases with the extracted guard and synthetic needs results;
they do not execute GitHub's scheduler or claim live cancellation proof.

For hosted proof on the change's own PR, note the CI run ID and head SHA, then
change a label and edit the description without pushing. Neither operation should
start or restart **CI** or replace/cancel its run; Delivery or advisory label runs
are separate and expected. A subsequent push should supersede the old CI run,
with the old aggregate skipped/cancelled rather than failed. On a ready head, a
real suite failure must still fail `CI required`. Check the latest head's required
checks, not an older cancelled run: the live main ruleset requires `CI required`
and `delivery / Delivery check`, with strict up-to-date checks. A skipped check
can satisfy GitHub protection, so metadata events must not publish a replacement
aggregate; the latest non-cancelled ready run must still pass all dependencies.
These live observations are separate from the local regression matrix.

### Review labels event-policy admission

`node --test scripts/ci-required.test.mjs tests/review-label-policy.test.mjs`
checks the advisory caller's derived events against its declared policy and
fixture-backed effective Actions policies. The blocked fixture reproduces policy
16750's old two-event allowlist: valid caller YAML still cannot start on
`workflow_run`. Repaired, unrelated-path, excluded-path, non-enforcing, empty,
multiple-policy and incomplete/paginated-read cases are covered without GitHub
access. These tests run in hosted CI; they do not certify live settings.

From the checkout, `node scripts/check-review-label-policy.mjs` is an opt-in,
GET-only diagnostic for `timurproko/herdr-app`. It needs authenticated `gh-axi`
on PATH with permission to read Actions policies. It reads the local caller and
protection declaration, lists every live policy page and fetches each detail
(the list alone omits conditions/rules). It prints the caller events, applicable
policy IDs and denied events. Exit **0** means no observed applicable policy
denies these events, **1** means blocked, and **2** means unknown/read failure.
No applicable policy is distinguished from a matching policy by the ID list.
Only exact workflow-path selectors are supported; unfamiliar patterns/scopes or
rules fail closed as unknown rather than guessing GitHub's matching semantics.
No arguments except `--help` are accepted; there is no apply mode, token minting,
secret access, workflow rerun or settings/PR write. Passing admission is not
proof of scheduler execution, valid secrets, App grants or current CI readiness.
The checked-in declaration can be correct while the diagnostic reports live
drift; a YAML-only test cannot eliminate that operational distinction.

#### Confirmed startup failure and no-push recovery

On 2026-12-03, [Review labels run 47184765731](https://github.com/timurproko/herdr-app/actions/runs/47184765731)
failed at startup with no jobs. Its check suite 127610211346 had zero check runs;
REST therefore supplied no job/check annotation. The public run summary said:
`Event 'workflow_run' is not allowed to trigger Actions workflows. Workflow file: '.github/workflows/review-labels.yml'.`
Live Actions policy 16750 covered both delivery and label caller paths but allowed
only `pull_request_target` and `workflow_dispatch`. The caller's six subscribed
events and `.github/protection.json` were already correct; the missing live grants
were `pull_request_review`, `workflow_run`, `check_run`, `check_suite` and `status`.
The diagnostic reports that precise blocking policy until its live drift is repaired.

With separate explicit authorization, the five missing events were added to
herdr-app policy 16750 at 20:34:15 UTC and crew policy 16675 at 20:34:50 UTC on
2026-12-03. Re-read-and-compare guards passed before each single-policy write;
full before/after comparisons preserved all other fields except GitHub's update
timestamp. The herdr-app diagnostic then reported `allowed` with exit 0.
[Workflow-run-triggered run 47197709683](https://github.com/timurproko/herdr-app/actions/runs/47197709683)
created advisory discovery and reconciliation jobs at 20:36 UTC; discovery
succeeded, proving startup admission beyond the policy comparison. It arose from
normal Delivery activity, without a dispatch or rerun. No post-repair crew
activity was available in the snapshot, so its live job-start proof remains
unobserved rather than manufactured by triggering a workflow.

The caller was identical to xrbuild's and the shared MyWorkflows template; CI and
Delivery were the real producer names. The reusable workflow inherited the caller's
read permissions and accepted its two explicitly mapped required secrets; no
`secrets: inherit`, elevated token permission or shared workflow edit was needed.
All inspected repositories allowed all actions/reusable workflows. Xrbuild's
policy covered only delivery, leaving its label caller unrestricted. Crew's policy
16675 had the same defect as herdr-app, independently confirmed by the identical
annotation on [run 47136131678](https://github.com/timurproko/crew/actions/runs/47136131678).
MyConfigs had no Actions event policies and successful earlier label workflow_run
runs. Neither crew nor MyConfigs had any Actions activity since 18:30 UTC in that
snapshot: recent absence alone was inactivity, not proof of failure.

Repair requires an explicitly authorized change to the affected repository's live
Actions event policy, not another YAML edit. Preserve existing events, caller paths,
exclusions, enforcement and all unrelated settings while adding the five missing
events. Freshly inspect and compare the policy before any authorized write; a broad
protection apply could also change unrelated branch settings. The diagnostic has
no write path and never performs this repair.

Once live admission is repaired, #166-like open PRs need no new commit to recompute.
Select an existing **Review labels pull_request_target run for that open PR from
a body edit (`edited`) or an externally authored label change (`labeled` or
`unlabeled`)**, with jobs and suitable current-head evidence. In the Actions list,
select **Review labels**, filter by `pull_request_target`, and locate the affected
PR's title/link; use the actor filter to find the external label author. Open the
run to confirm its original action/author and inspect the reconciliation summary
before choosing **Re-run all jobs**. A green conclusion or the presence of jobs
alone is not sufficient to choose a recovery run.

**Exclude delivery-App-authored labeled/unlabeled runs**, including those whose
summary says `Managed readiness: own label write; no new review evidence.` They
return `own-write` before readiness evaluation: rerunning them succeeds without
recomputing the stage. A human rerun does not change the original event sender.
Do not select an unrelated PR or stale approval event. The equivalent explicit CLI
operation is `gh-axi run rerun RUN_ID -R timurproko/herdr-app`, replacing RUN_ID
with the eligible run selected above. That event identifies the PR and the
evaluator rereads current head/check evidence; product CI need not be rerun.
Zero-job startup-failure suites may not be rerunnable (the observed suite reported
`rerequestable: false`); prefer an eligible prior run with jobs, never an App label
churn run. A historic label alone cannot invent head-bound approval. This recovery
is an explicit live workflow operation, never part of the diagnostic or fixture tests.

`node tests/deploy-all-cleanup.test.mjs` holds a disposable subprocess cwd while
requesting complete fixture removal. This reproduces Windows' transient `EPERM`
without native apps or real deployment. Shared deploy-all cleanup uses five bounded
100ms-increment retries and still throws on permanent removal failure; the test
asserts the directory is actually gone. `tests/deploy-all-pipeline.test.mjs` retains
all real disposable CLI/npm pipeline assertions. Crew's declaration regression
explicitly checks the hidden default-off global intent and unchanged visible card
controls; the Start-page fixture separately supplies the Settings badge/contribution
imports while keeping all independent last-tab and launch assertions.

## PR 94 combined CI and review correction

Ubuntu job `140094468448` on `d253573` failed three fixture contracts: missing
`stageLabels` in the context-menu mock, refresh tests awaiting a render-guard job
instead of root/page IO (and using timestamps instead of loaded pages), and missing
shared rename tokens in source-evaluated Spaces. The native selection checker had
an independent facade-wrapper cycle; its copied base now has a distinct filename.
Worker regressions cover abandoned branch resolution/internal reset, one-shot
manual root permission independent of rate credit, symmetric tab errors and
selected-agent pin ownership. Pins now sit above sections, survive collapse,
omit lone headers and exclude themselves from section counts, not tab totals.
Stage tests now require tight plain text, visible supplied Build rounds, identical
probe captions and full title width at normal/narrow sizes. These amendments are
recorded in `spaces-sidebar-crew-label-fix-round`; the prior archive stays intact.
No local test files or native probes were rerun in this round, as instructed;
CI and delta review must validate the final push. Earlier screenshots describe
checkpoint presentation, not this later style/placement decision.

`sidebar-alignment-native.mjs --run --labels-only --zoom 1|1.3 --output <outside>`
mounts the actual Spaces and terminal-pane renderers with synthetic metadata.
Expanded/collapsed pictures show lowercase sidebar `crew` and unchanged terminal
`Crew`; `--baseline <revision>` supplies paired original source. It starts no
terminal, uses no real Crew home and verifies disposable app/Core shutdown.

## Connected project Spaces and coherent coordinator inventory

`spaces-worktree-layout.test.mjs` covers the fixed metadata grid: Crew and child
count stay in place through disclosure when children exist. Without children or
with combined view off, Crew ends on the machine-chevron glyph's right edge
without reserving empty count/disclosure slots.
Count, machine + and rename Confirm share
a centred inner axis; chevron and Cancel share the outer axis, including 1/12/123
children, 160–360px, local/pc2 and 100%/130%. Agents' numeric defaults are unchanged.
Machine/coordinator chevrons share a centre and a 24px target, including hover.
`agents-dot-column.test.mjs` protects existing numeric/status geometry; unrelated
tags, native selection/numbering, connectors and captured block reorder stay intact.
`git-right-edge.test.mjs` retains the connected label's 79px panel inset and checks
childless Crew against the chevron glyph's actual right edge with no empty rails.
Its Git 3px inner-inset oracle remains independent. These assertions supersede
PR 103's fixed-childless-column expectations.

`tests/spaces-crew-label.test.mjs` mounts the real Spaces, Crew and registry code
with synthetic local/remote spaces. It checks the default-on Crew label entry,
typed persistence, enablement guards, checkmarks, menu staying open, contribution-aware
popup height, independent built-in toggles, connected/independent row labels,
unchanged count/disclosure geometry, unrelated tags and unscoped terminal badges.
Any external operation or navigation fails the fixture.

`tests/spaces-child-arrival.test.mjs` mounts the real Crew provider/registry and
full Spaces renderer for local and pc2 split space/pane/terminal/status arrival.
It protects membership-independent disclosure (including legacy folds and cold
provider arrival), count-only collapsed updates, later tree expansion, native
badge indices, parent-readiness filtering, pending versus authoritative-negative
publication, failure retention and exact gesture membership. Canonical automatic
adoption slots remain deferred before pane/terminal publication and through
separate positive label updates; display names never defer an ordinary row.
Invalid placement, wrong home/machine, duplicate native membership and disablement
cannot invent a verified relation. A negative acknowledgement belongs to that
exact member, not the whole changing candidate list. The normal lifecycle sees
new enrollment without another scheduler. The fixture also starts without any saved child for local/pc2 combined, per-project
and self slots. Every space-only, pane-only and partial/full-label frame must omit
the actual expanded row; its first visible frame must contain the real child connector.
The original source fails immediately with `no detached first paint`, rather than
only an eventual-link assertion. Fake-clock cases cover early preparing tasks without
addresses, automatic arrival demand at 500/1500 ms, retained failure backoff, hung
read coalescing, lifecycle-driven three-second fallback, late labels not renewing the
hold, immediate disablement, removal/recreation, authoritative absence and rejected
cold identities. The updated fixture passes 248 full Spaces renders, also retaining
missing/duplicate endpoints, obsolete replies, rapid disclosure and selection preceding
attachment. `fleet-toggle-live.test.mjs` accepts this bounded cold-row deferral while
preserving its existing separate-sandbox toggles, native-index/colour guards and
failure-recovery timing assertions. Duplicate native identities retain
one row and their first native badge index. Explicit folding still wins over a
pending selection-driven reveal.

`tests/agents-grouping.test.mjs` appends local/pc2 split-arrival checks with distinct
names, independent folds, full structural order, pins and unchanged Priority.
No Agents production grouping code changes or cross-machine merge policy is
introduced; same-name cross-machine merging is owned by a separate change.

Opt-in `tests/features/spaces-child-arrival-native.mjs --run --output <outside>
--zoom 1|1.3` uses the hash-verified published 0.1.18 host, production Spaces and
Agents renderers and real Crew binding with synthetic topology/status only.
`--baseline eff672e` reproduced the local and pc2 top-level sibling during delayed
membership, followed by loss of the parent's fold when membership was verified.
The final source passes both zooms with 14 captured states each: provisional
space, pane, partial labels, complete labels, verified-but-collapsed count update
and later connected expansion on each machine. Both final receipts report no
native errors and stopped App/disposable Core. Earlier exploratory instances
were stopped too. Pictures/receipts stay outside the checkout in the task folder.
No real worker, SSH session, native space or live Crew mutation was used.

Targeted commands passed: `node --experimental-vm-modules` with
`tests/spaces-child-arrival.test.mjs`, `tests/agents-grouping.test.mjs`,
`tests/fleet-project-spaces.test.mjs`, `tests/spaces-worktree-layout.test.mjs`,
`tests/fleet-combined-spaces.test.mjs`, `tests/fleet-toggle-live.test.mjs` and
`src/plugins/crew/fleet-refresh.test.mjs` and `src/plugins/crew/fleet.test.mjs`;
also `node tests/fleet-reorder.test.mjs`.
The reported exact view rendering error was not reproduced in either fixtures or
native instances: native status errors remained empty. These guards are not a
claim to have identified or fixed that unknown original exception.

`tests/fleet-project-spaces.test.mjs` uses the Crew PR #22 placement-v1 contract
with combined-only, project-only and mixed populations on local/qualified remote
models. It covers exact native membership, malformed labels, repository display
names versus project IDs and user renames, durable registry links and colour
authority. Its Crew PR #28 regression combines an application child and an internal
`crew:self` repair named `core`: actual Spaces rows retain count/disclosure and
child connectors. Alias/case/dot captions, legacy `crew`, the shared repair project
exception, cold provider restoration, off/on and unsafe/conflicting-name refusals
use the same real provider. `fleet-git.test.mjs` renders this two-child shape both
locally and qualified as `pc2`, with task PRs in Open/Closed and a guard forbidding
any coordinator directory Git probe. `fleet-command.test.mjs`
checks actual PowerShell project projection; set `FLEET_TEST_ROOT` to an existing
outside-checkout scratch directory for local disposable output.

`fleet-combined-spaces.test.mjs` adds the minimal fleet-view shape (no task projects)
with legacy and v1-combined workers inside one native child, both worker orders,
multiple projects, live/finished PR links and local/qualified remote identities.
It checks that explicit malformed/contradictory projects, unsupported/partial
placement, wrong home/task/space, duplicate membership and foreign machines still
refuse; omitted project does not authorize per-project placement. Its pre-fix failure
is the whole combined binding becoming null, not a workspace drawing defect.

`fleet-toggle-live.test.mjs` also mounts separate Settings, Spaces and Git provider
copies with mixed combined workers and reduced status. The actual Settings callback
and ordinary 250ms Spaces lifecycle restore remembered rows, publish fresh live/history
PR context and clear inventory on off without a manual bind or forced refresh. The
rendered `fleet-git.test.mjs` uses mixed legacy/v1-combined labels too, including its
slow/failed first read and obsolete-generation cases. No separate toggle scheduler is
needed: current generation invalidation already makes the next owner tick eligible.

Opt-in `tests/features/fleet-combined-native.mjs --run --output <outside> --zoom 1|1.3`
uses the supplied `HERDR_APP_BIN` 0.1.18 copy. It requires its sibling release archive
to match the pinned published SHA-256 and the executable to match that archive. Actual
Settings row/callback, recurring Spaces verification and Git aggregate/renderers run
against synthetic local/remote membership, reduced status and GitHub replies. It captures
off, cold pending/verified and remembered pending/verified states, records exact counts
and native errors, and stops its isolated app/Core in finally. This is controller-driven
callback/native-pixel proof, not pointer hit-testing or live SSH acceptance. No real
terminal or account is used and nothing is installed outside disposable homes.

`fleet-reported-history.test.mjs` reproduces the real Crew fleet/full payload
shapes with reported live, finished and removed terminals. The former
`incompleteMembership` gate required every reported terminal to remain live,
so one completed task permanently rejected status for the entire home. Both
pre-#90 main and #90 reproduce the null strict context/Loading failure. Completed
nonlive reports now supply read-only same-home PR history; working/finished
mismatches, live reported layout gaps and owner loss still refuse fresh authority.
The test exercises local/pc2 cold publication, stage aliases, deduped counts and
no navigation from completed records, using synthetic native/GitHub facts only.

The same native fixture's `--reported-ended` case renders managed Build/Review/
Approved labels with no live matching agent. `--baseline <revision>` uses that
revision's Crew provider in the disposable mods. Against post-#90 `0fc8d99`, both
machine selections remain Loading with displayed zero totals; the corrected
provider publishes three PRs and Open 3 in both. Both 100% runs had no native
errors and stopped their app/Core. This proves that Loading path, not the earlier
unrecorded native `interrupted` banner: no common cause was established and the
banner must not be relabelled as a caught JavaScript exception.

`spaces-worktree-layout.test.mjs` and `fleet-reorder.test.mjs` cover one/two/three
children, shared stem/last corner, native numbering, hidden-child selection,
compact membership, any-member block reorder, ambiguity/cycles and changed captured
membership without replay. Spaces additionally checks the shared machine/coordinator 24px disclosure bounds,
fixed Crew placement, centred count/plus/Confirm columns, plain label styling and persistent child counts
at 100%/130%. Agents retains its non-header time/status rails while header counts
share the centred trailing-control slots. Git's
right-edge oracle now asserts its independent preserved 3px inset rather than
borrowing a filled Crew pill that Spaces no longer renders. Git geometry is unchanged.

`git-worker-cold-entry.test.mjs` covers absent/empty/unverified coordinator seeds,
zero totals with null pages, abandoned root/page Tasks, obsolete shared lease/tail
retirement, repeated-failure limits and reachable manual retry, stale replies and a selected
Draft above its section, single-pin header suppression, collapse survival and header counts excluding the pin. `git-target-reads.test.mjs` refuses invalid alias identity,
state/title and row normalization locally while publishing healthy siblings;
transport/rate/unscoped failures remain whole-read failures. Malformed per-task
Crew discovery becomes unavailable without weakening owner/native identity.

`git-render-recovery.test.mjs` covers row-local 74px fallback, removal during build
and waiting/moving pin motion, one deferred abort retry, success/close isolation
and no repeated focus. `pr-agent-links.test.mjs` checks one native collection read
per frame across 30 rows plus 120 irrelevant workers, with fresh action-time reads.
`inline-rename-layout.test.mjs` uses actual Tabs/Spaces renderers to compare shared
field/action geometry and styles at normal/narrow widths and 100%/130% zoom.

Opt-in `tests/features/git-interruption-native.mjs --run --output <outside>
[--baseline f7fe990]` forces a test-only infinite loop after accepting row removal;
the unmodified App 0.1.18 watchdog stops it at its render budget. Baseline pixels
retain the actual `interrupted` banner until another explicit change. Current
source logs its surviving marker and recovers using the shipping 64ms retry with
no new data change. This establishes recovery, not the historical workload trigger.
App `status.errors` does not include last-frame render banners: inspect pixels and
marker logs as well as receipts. `--worker-cold` instead exercises production
worker root/canonical/page reads for all three seed cases. Earlier checkpoint pixels
show Draft 94 and Open 1; placement and style were subsequently revised to pin above
the section and use a plain chip. No final native rerun is claimed. Both modes verify the archive and stop app/Core in
finally; fake IO never reaches GitHub or live terminals. Use an external
`HERDR_APP_BIN` pointing to the verified executable. No native runtime is modified.

`fleet-color-menu.test.mjs` runs the actual separately packaged provider and menu
with two/three verified children, coordinator/child origins, local/remote machines,
live/retained/restarted states, pointer swatches and keyboard Automatic. Siblings
share one captured coordinator binding; changed membership, conflicting parents or
bindings, duplicates, missing/cross-machine endpoints and expired proof still refuse.
Every child's saved colour and Automatic flag stays unchanged.

`git-association-recovery.test.mjs` exercises raw GraphQL missing aliases,
503/timeout/spawn/repository failures, quiet deferrals, abandoned targeted Tasks,
failed/hung footer deadlines and forced same-terminal replacement/removal. It
asserts final layout or retained row positions with actionable errors, no stuck
Loading and no render-driven reread loop. `git-entry-review` includes failed warm
root verification without a known association, both with and without a cached
root. `git-empty-state` covers saved-fold emptiness and last-row departure.

The three hosted regression fixtures remain enforced: `git-location` routes the
local accessibility read separately from Git/GitHub calls; `fleet-read-notices`
asserts rendered text through its intentional wrapper; `git-row-render-budget`
retains the original operation/element/probe limits and mutation controls.
Conditional stage interaction calls skip inert native builder operations, rather
than increasing the budget.

`git-raced-read.test.mjs` races detail head, state and draft status at 100%/130%,
asserting no notice, no partial publication or row-y change, no immediate loop
and exactly one existing 10-second retry that can publish a coherent result.
Adjacent request/fact retirement paths share this structured quiet classification.

`git-agent-entry-layout.test.mjs` records every actual renderer layout during
known-label entry before root, different pins, reverse no-PR entry, held footer
reads and stale replies at 100%/130%. Each target-content sequence has one layout
and identical row y after its first frame. `GIT_ENTRY_MEASUREMENTS=<outside.json>`
exports deterministic renderer bounds; these are not native paint-latency claims.

`pr-agent-links.test.mjs`, `git-stage-chips.test.mjs` and the row geometry/tooltip
fixtures cover Approved and separate Approved/Changes requested verdict controls:
Build-owner pointer and Enter/Space focus, same-home coordinator guards,
ended/disconnected/stale refusals, inert ghosts/probes and no ancestor tooltip.
The verdict retains its single native element and fixed metadata-line height.

`node --experimental-vm-modules tests/git-empty-state.test.mjs` compares actual
Git feedback/header text anchors and 28px rows at 100%/130%, with ordinary empty
Open/Closed and folded initial failures. `tests/features/git-loading-native.mjs
--run --feedback --zoom 1|1.3 --output <outside>` captures isolated native loaded,
empty, information, error, mixed-tab and cold/warm states. Optional
`GIT_FEEDBACK_MAIN`/`GIT_FEEDBACK_REVEAL` supply inert baseline sources for paired
proof, never a live checkout. Pixel glyph bounds differ by the letters rendered;
compare same-text oracle frames for identical text anchors, and native size
callbacks for row height. All app/Core homes and pictures stay in the supplied
outside folder, and finally verifies both processes stop.

`git-motion-preference.test.mjs` fakes Windows/macOS/Linux accessibility reads,
checking local routing, static unknown/refused defaults and no per-frame reads.
`git-loading-line.test.mjs` checks 2400ms opacity-only line/dot cadence,
zero-based line breathing, unchanged nonzero cold-dot bounds, static reduced-motion
feedback and unchanged work admission. It also checks the two mirrored horizontal
native gradients (transparent ends, full accent centre), equal flex halves, cached
paint values, live-accent updates and absence of width measurements. Fake one-shot timers cover initial hiding,
zero-target transition arming, reveal, 140ms exit, overlap/resumption, short work,
context/hide/disable/close retirement and no per-render pulse reset. It also checks
plus the cold ordinary/coordinator
Loading, equal message placement at 100%/130%, no simultaneous repository headers
or moving line, warm/background/verification/safety line activity, overlap,
completion, cooldown and retired callbacks. Folded cold failures stay visible.
Refresh remains static and usable at normal contrast during background work;
manual activation reuses Usage's rotation and bounded 600 ms disabled feedback;
other panels retain their existing disabled treatment.
`pinned-pr-refresh.test.mjs` additionally exercises that lifecycle through an actual
webhook refresh: exactly two 16ms entrance callbacks, no callbacks during sustained
native breathing, then one 140ms exit callback after the read completes. CI run
46146489908 exposed its obsolete zero-total-timer and bright-endpoint expectations;
the updated assertions retain the no-polling/no-frame-loop guards and check the
transparent/armed/visible/exiting states rather than skipping timer validation.
The deferred-redraw case drains callbacks without rendering and requires that
reveal remain unqueued until the armed zero-opacity tree is actually built.
`tests/features/git-loading-native.mjs --run --zoom 1|1.3 --output <outside>`
uses a checksum-verified release 0.1.18 executable, synthetic data and isolated
app/Core homes. It captures ordinary/coordinator cold Loading (two pulse phases),
loaded Open/Closed, warm/background activity and visible failures. Both views'
Loading blue pixels occupy y=241–261 at 100% and y=312–338 at 130% in the same
2560×1640 capture geometry; dot brightness changes while text stays fixed. Cold
frames have no repository header or line, and loaded tabs have no badge space.
`--stress` adds frequent four-PR updates beside a repainting sibling; see
[GIT-RENDER-BUDGET.md](GIT-RENDER-BUDGET.md) for that renderer-only non-reproduction
and the later successful production-provider reproduction.
`--lifecycle` captures bounded parallel native surface screenshots of ordinary and
coordinator entrance, breathing, completion, short work and static reduced motion.
Request/start/save/end times accompany each sample; CLI capture is not every native
paint, so deterministic first-frame style guards remain independent. Paired
100%/130% native samples show transparent entry, gradual rise, and exit returning
to the idle pixels. HWND BitBlt video was black on the accelerated host and is
rejected as proof; no desktop recording substitutes for the disposable surface.
The separate `git-refresh-native.mjs` production-provider replay now defaults to
four workers initially, adds unrelated agents at tick 10 and grows to fourteen
mixed ship/review workers in the same child at tick 20. It requires all fourteen
rows actually mounted, no native interruption/continuation errors and at most
35ms measured construction, without changing the native 50ms watchdog. Repeat
`--workers 14 --unrelated 20 --cycles 60` three times at each `--zoom 1` / `1.3`;
120 unrelated agents provide an additional stress matrix. `--profile` records
bounded method/native-read counters and times. The real production location helper
is exercised rather than stubbed. Samples are buffered during render
and flushed outside it, so synchronous tracing cannot manufacture a render abort.
`--expect-interruption` checks inert baseline sources; a baseline that does not
interrupt is reported honestly, not accepted as reproduction. See the full
controller profile and retained timing-limit evidence in GIT-RENDER-BUDGET.md.
`git-refresh-frame.test.mjs` independently tests fresh dispatch/publication after
yields and awaited error handling; `pr-agent-links.test.mjs` additionally bounds
provider/settings reads and forbids directory resolution for unrelated candidates.
`git-location.test.mjs` separately proves repeated same-frame location projections
reuse captured native collections, while unframed read/action lookups stay live.
Thin coordinator-renderer fixtures must expose `frameContext()` as well as
`currentContext()`. The enrollment, measurement-lifetime, native-scroll, anchor
and fade fixtures delegate it to their current context getter, so before-redraw
scope mutations still invalidate retained callbacks. These fixtures do not mock
or bypass the real frame-cache authority tests above.
After preserving the published natural-caption sizing changes, the final combined
revision passed all 12 growth replays (three per zoom and unrelated population),
with 14 rows fully mounted, no interruptions and maxima 15–30ms. Earlier
pre-integration 36ms/40ms margin failures remain in the task evidence; the 35ms
guard and native 50ms watchdog were not relaxed.
The fixture checks native logs as well as status.errors, writes proof outside the
checkout, and stops every owned desktop/Core instance in finally. It is not a
live-agent, network or native pointer hit-test.

`fleet-history.test.mjs` checks provider work evidence: a live exact-owner read
sets presentation-only loading; failed verification awaiting retry stops the line.

`tests/features/sidebar-alignment-native.mjs --run --output <outside> --zoom 1|1.3
--children 1|3 --width 180|300 [--baseline <revision>]` verifies the supplied 0.1.18 archive and
executable, mounts actual Spaces/Agents/Tabs/Git with synthetic local/remote data and
captures before/after fixed Crew/count columns, section-contained worker pins,
shared tab and parent/child/ordinary space rename, long names, compact/selection, cold/warm/
background/ordinary line phases, completion and failures. Hover-only pointer
movement targets its own disposable window; no clicks/keys, terminals or live
SSH. Receipts check render errors and stop its desktop/Core in finally. Earlier
fixtures/documented proofs using header bulbs or CI-only one-shot sweeps describe
historical presentation, not the current loading contract.

`git-inventory-presentation.test.mjs` covers cold whole-inventory admission,
immediate actionable notices without section headers during cold Loading, no partial-return leak, staged warm replacements,
under-header native line activity, no warm body Loading and quiet cooldown behavior.
Healthy activity says Updating pull requests while worker actions remain available;
only unverified activity carries the paused-action warning and sanitized diagnostics.
`git-deferred-repositories.test.mjs` retains the exact-deadline no-event recovery
and truthful-count checks, now withholding cold partial successes rather than
displaying them. `git-checks-fallback.test.mjs` retains mounted safety admission.

The opt-in Windows `tests/features/interface-native.mjs --run --output <outside>
--spaces --children 1|2|3 --zoom 1|1.3` mounts actual production renderers with
synthetic identity/PR transport, never real agents. Supply a checksum-verified
`HERDR_APP_BIN`. It captures expanded/collapsed/selected/compact/reorder states,
cold partial/full/failure/cooldown, warm return/background activity (two native
phases) and completion. It stops its own desktop and isolated Core in finally;
inspect both screenshots and cleanup/error receipts. Controller-driven actions
are not real pointer/keyboard or live-SSH proof. No installed app or PATH changes.

## Git repository controller

The owner-approved scope of PR #126 is the repository and selection boundary only.
The lifecycle/builder/native follow-up and five failed extraction cases are recorded
in [GIT-CONTROLLER-FOLLOWUP.md](GIT-CONTROLLER-FOLLOWUP.md), not pending tasks in that PR.
Historical native controls are not current-head performance or parity acceptance.

`node --experimental-vm-modules tests/git-repository-controller.test.mjs` drives
independent repository owners with real root/page/read normalization and fake
transport. It covers admission before dispatch, stale-folder refusal, independent
inventories, retained immutable root/page/time/error/work values, shared loaded
state/list values, controller-owned retiming and restored-row ownership, structural
sharing, bounded-memory restore and collapsed-group silence. Existing entry,
pagination, association, routing and cancellation fixtures remain the interaction
oracles; this test is not proof of complete panel render purity.

## Git controller entry adapter

`node tests/git-entry-adapter.test.mjs` exercises the approved isolated render-entry
wake primitive with inline spawn and the production repository-entry selector
(rather than a separate prototype projection). Its render-contract guard allows only unchanged
frame-recovery instrumentation and the identity-mismatch request; no synchronous
controller/read/notify work is allowed. It requires duplicate coalescing, current identity at execution, immutable busy
catch-up projection, same-folder painted pin/no-pin retention, incompatible-row
withholding, close retirement and completion after only one render.

`node tests/git-entry-projection.test.mjs` checks immutable seed rows/counts,
shared row/pin identity, exact painted pin/no-pin, no-folder/machine isolation,
cold subsets versus known empty pages, quiet folded unread groups, fresh related
state across tabs and scoped authoritative absence. It has no host dependency.

`node --experimental-vm-modules tests/git-entry-turn.test.mjs` exercises actual
ordinary entry with an inert provider contribution: twelve content frames make
one entry request plus the unchanged diagnostic checks, mutate no repository
owner, and start no transport inline. A subsequent native identity change before
the queued turn is honored. Actual completion hooks finish branch/canonical/page
publication without another render or a test-driven controller tick. This is not
the full ordinary/coordinator pure-consumer guard; that is explicitly deferred.
`sidebar-refresh` and `git-render-recovery` remain interaction/diagnostic oracles
matching current main, including upstream #135's Refresh updates. This refactor
adds no edits to their current-main assertions.
The packaged `git-location` fixture now checks cleared destination display plus
unchanged source ownership before the turn, and recognizes valid automatic new-root
reconciliation rather than mistaking it for a stale count request. Its association-only
section keeps real catalog objects while isolating target hydration, which is covered
by the actual entry/navigation tests. Prepared-frame right-edge fixtures explicitly
publish their injected inventory, accepted native identity and cached notice value;
all geometry counts, coordinates and mutation assertions remain unchanged.

`node --experimental-vm-modules tests/git-provider-presentation.test.mjs` uses two
real registry/Crew module copies and memory-only transport/storage. A passive
batch consumes frozen captured collections with zero native enumerations, work,
writes or witness registration. A completed token observed only by that display
cannot authorize the consumer; the existing Spaces lifecycle must verify it.
Prepared-native overrides and display-only contributions cannot grant live
context, and a replacement owner cannot inherit the old scope.

## Git selection publications and painted layout

`node --experimental-vm-modules tests/git-selection-evidence.test.mjs` covers
fresh accepted footer disagreement with discovery/history, authoritative null
and measured-branch decisions, and actual panel pins at 100%/130%. It also keeps
a fresh shown page independent of an incompatible unselected task seed while
excluding that seed from fallback evidence.

`node --experimental-vm-modules tests/git-selection-publication.test.mjs` uses the
real independent selection owner with held footer transport. Old publications
remain immutable through completion, same-address session replacement, canonical
repository/enable revision changes, label remapping, finite deadline/retry and
late replies. Cached branch hints do not mutate root facts. Pure precedence
covers explicit tabs and shown-tab-first branch matches; unresolved old pins do
not become read permission. The real session cache evicts beyond 256 entries.

`node --experimental-vm-modules tests/git-painted-layout.test.mjs` discards a tree
after constructing a different pin and proves the actual prior pin/no-pin (also a
targeted-only #88) remains the source through held PR 99. Same-height no-pin row
reordering versions the existing content observer activation and produces a real
post-layout receipt. Painting cold Loading retires warm layout. Old receipts stay
immutable at 100% and 130%. Same-size title/check/task replacements reactivate
the existing native observer through publication revisions, preserve scroll and
measurement owners, and remain displayed through unresolved navigation; discarded
fact frames never enter the retained receipt.

`node --experimental-vm-modules tests/git-selection-entry.test.mjs` drives the
actual ordinary panel and both real owners through footer -> PR 99 -> success,
quiet refusal, failure and scoped absence with source pin, no pin and targeted-only
pin at both zooms. Mismatch frames mutate neither publication; completions advance
without a second render; a retained #88 never becomes fresh read demand. Native
session replacement at the same terminal address also triggers the entry wake.

The row and packaged-location VMs deliver real content/Loading post-layout
callbacks only after an accepted tree, on mount or changed size, through
`support/git-paint-receipts.mjs`. They do not call a layout setter, advance a domain
controller, or add another render. Prepared geometry fixtures explicitly publish
their injected selection and repository facts; original geometry/probe/operation
thresholds and assertions are unchanged. These are deterministic native-event
simulations, not new native acceptance or paint-latency figures.

## Instant Git repository entry

`node --experimental-vm-modules tests/git-entry-cache.test.mjs` uses production
controller/aggregate renderers and held transport to sample the first worker frame,
coordinator return and cross-machine cold entry. It covers bounded pure publication,
task-section seed provenance, shared section chrome/header activity and no entry-driven
pin or reorder. First-frame count/seed assertions consume the immutable display
projection and additionally require the repository controller/publication to stay
unrestored until its real queued turn. Page completion automatically reconciles a
selected PR missing from page one without another render; a subsequent selection
change rejects that held reply before the next worker's root begins. It does not use live GitHub, credentials, Core or agents. The existing
inventory-presentation and paging suites remain guards for coherent warm replacement,
quiet retry and cursor retention. Chip/robot motion remains owned by the existing
click controller; direct entry does not start it.
`tests/git-entry-motion.test.mjs` integrates the initially-unpinned support supplied
by PR #87: after entry, chip and robot clicks use its controller with one immediate
focus, retained native acknowledgement, one-shot timers and final measured row
positions including the section header at 100%/130%. No controller is forked.

Opt-in `tests/features/git-entry-native.mjs --run --output <outside-checkout>
--zoom 1|1.3` mounts the production entry renderer with held synthetic transport
in an isolated App 0.1.18/Core session. `--baseline` uses the pre-change main
controller at b22df88 with the same synthetic dependency harness, not an entire
old installation. It captures worker entry/replacement, another worker, coordinator
return, genuinely cold Loading and a controller-driven chip transition. No native
mouse/keyboard hit-testing or live sessions are claimed. It rejects render errors
in the app log as well as status.errors (the latter alone missed a last-frame
fallback). Native proof found and fixed an invalid null child on idle activity;
the entry regression now rejects null/undefined native children. All owned
instances stop in finally; screenshots, logs and receipts stay outside the checkout.

## Git read-budget and refusal fixtures

`tests/git-deferred-repositories.test.mjs` runs a sanitized equivalent of the
reported mixed-fleet case through real Crew verification, aggregate/read modules
and panel rendering. With herdr-app #74/#76 refused and siblings supplying Open 2 /
Closed 5, it requires one top-left cold Loading indication without partial successful
sections or unknown-only headers and internally unknown counts with label-only tabs, then the complete
eligible list and task totals after an exact fake-clock
cooldown retry without another event. It also covers queued/in-flight uncertainty,
actionable/missing exclusions, folds, atomic boundaries, 100-item cap, surviving
anchors, new membership with retained/loading counts, warm retention and obsolete
retry guards. It is not evidence of the original unrecorded refusal or native pixels.

`tests/git-coordinator-return.test.mjs` checks exact-scope runtime return memory,
provider/Git generation invalidation even without an intermediate render, bounded
snapshot retention, stale-action refusal, cold panel Loading and visible cold
failures; warm return feedback now uses the header-only activity contract above. The renderer and safety selection share the same admission projection.

`tests/git-rate-quiet.test.mjs` exercises strict primary/secondary refusal handling,
episodes, Retry-After, manual bypass and the older-success/cooldown race. Ordinary
compatibility count refusals retain a cooldown retry and known totals; unknown
page totals never fall back to a loaded subset's length.
`tests/git-read-diagnostics.test.mjs` covers bounded read-phase/refusal/deadline
records, genuine refusal versus cooldown skip, recovery evidence, machine isolation,
late-attempt rejection and the actual main sink's yielded shared publication. It
checks 128-record eviction, safe fields, sink failure tolerance and actual portable
preference export exclusion without using the person's home.

Opt-in Windows `tests/features/git-deferred-native.mjs --run --output` takes an
outside-checkout evidence directory. It builds/deploys only into its own ignored
scratch app home, uses synthetic admitted links/GitHub transport, and holds the
production cooldown callback until its test clock advances. It captures Loading
and recovered screenshots at 130%, records native errors/build times and stopped
instance evidence, and stops only its generated app/Core session in cleanup. The
recorded four-row proof built in 0–2 ms with no native errors; this is small-fixture
JS/native-element construction, not full-inventory timing, paint or live rate-limit
proof. That historical native picture predates the panel-wide Loading revision and
shows the same herdr-app header before and after retry, with Loading becoming #74/#76 and tab totals moving from 0/0 to 4/5.

`tests/git-target-reads.test.mjs` covers shared target subscriptions, per-alias
failures with gh's real exit status 1 on partial GraphQL errors, final caching
and changed-only details. Healthy siblings survive missing/access aliases;
rate, HTTP, process and transport failures still refuse the complete batch.
`tests/pr-agent-links.test.mjs` includes a `remote.*.gh-resolved`-only default
change with unchanged remote URLs, plus warm routing-cache reuse. `tests/git-read-scheduling.test.mjs`
checks main's immediate per-repository event delivery and window-independent reads,
plus fake-clock cooldown recovery of the current selected tab with retained depth.
The retired debounce/pending-demand transition matrix is removed with that machinery.
`tests/git-request-budget.test.mjs` measures the actual frozen before controller
and the changed controller against synthetic transport; its baseline blobs live
in `tests/fixtures/git-before/` so shallow/offline CI needs no history fetch.
`tests/git-membership-budget.test.mjs` confirms unchanged main enrollment reads:
four REST operations for two repositories with a named account. Notice fixtures
also verify that rate refusals schedule no deferred enrollment worker.
`tests/git-worker-rate-headers.test.mjs` runs the actual worker transport with a
fake child to check numeric/date Retry-After, paginated header stripping and strict
permission/process/timeout exclusions without reading real credentials.
These are deterministic API-operation counts, not live wire, latency or billing
measurements. See [the complete budget](GIT-REQUEST-BUDGET.md).

Old semantic fleet fixtures adapt their per-PR data suppliers into GraphQL alias
responses, and inject explicit contradictory evidence where final facts change.
They do not measure request counts. Ordinary pagination now exercises real
membership/metadata/detail query shapes for both tabs, rather than assuming
`gh pr view` for each row. No fixture accesses live credentials, changes relay
setup or launches an agent.

## Trello offline contracts

`src/plugins/trello/*.test.mjs` uses fake credential/policy stores and injected
transport, including a CLI subprocess preload with no live-fetch fallback.
The credential suite exercises real owner-only permissions/ACLs on disposable
fake files, including a deliberately widened Windows ACL and a refused junction.
`tests/trello-deployment.test.mjs` installs only into disposable homes/bins and
checks real Bash/CMD/PowerShell launchers, Unicode/space/metacharacter argument
forwarding, runtime closure, conflicts, rollback, removal and private-store
preservation. Existing user-bin locks refuse both first installs and upgrades
without changing payload/ownership; commit probes verify the lock remains held
through runtime, mod and manifest writes and is released after failure. It starts no Herdr app, Core, server or Trello request.
`src/plugins/trello/pagination.test.mjs` models unsorted position-ordered card
collections with 101 distinct creation timestamps, traverses board/list pages at
limits 1/50/100, and checks multi-page read/write membership with explicit `sort=-id`.
`src/plugins/trello/cooldown.test.mjs` interleaves long/short 429 refusals and
repeated local CAS conflicts, checking that the longest deadline persists and a
new invocation cannot dispatch early. It makes no real HTTP request.
`tests/trello-contract.test.mjs` checks documentation/catalog and payload boundaries.
`src/plugins/trello/discovery.test.mjs` covers the full automatically advertised
skill description for A1/Codex/Claude, Claude mirror links, off/on/access behavior,
exact-name conflicts, undo-journal recovery, stale generations and transactional
rollback. Set `PI_SKILLS_MODULE` to an explicitly selected installed Pi skills module
to additionally check its real metadata loader; no model is called. Other metadata
and mirror checks are fixtures, not live Claude/Codex session acceptance.
`tests/trello-agent-launch.test.mjs` exercises awaited plugin preparation and actual
Bash login/nonlogin, Windows PowerShell, PowerShell 7 when installed and CMD tool
subprocesses from a restricted starting PATH. Help/status resolve by name with no
execution-policy bypass; prior BASH_ENV and coordinator prefixes are preserved.
All stores, skills, binaries and hooks are disposable under `TRELLO_TEST_ROOT`;
no real agent, account, App or Core is started. Deployment tests additionally cover
version-1/2 to version-3 launcher migration, safe `.ps1` retirement, native shim
ownership and rollback. Actual PowerShell 5/7 by-name calls preserve percent-delimited
literals such as `%USERNAME%` without invoking CMD, and propagate the child exit code.
Only the disposable Windows console shim is compiled with the in-box .NET compiler;
no native Herdr component is built. Startup-command regressions simulate a profile's
PATH addition before the exact generated command and check both bare and explicit
agent paths. Disabled-plugin fixtures cover custom-via/outdated/unavailable unused
hosts without entering Trello's optional preparation, while owned notes still get
safe cleanup attempts that cannot veto startup. `tests/optional-profile-preparation.test.mjs`
covers real registry/controller/worker routing for local and remote ordinary/Claude
Crew launches, including an actually missing fixture transport, refused checks,
timeouts, malformed/obsolete capabilities and preserved mandatory role/account gates.
`tests/trello-preparation-diagnostics.test.mjs` checks code-only sanitized diagnostics
and silent startup/reload reconciliation. These use fake host/Core/account files,
never real agents or credentials.
Remote tests run the actual bootstrap/owner/discovery path with fake host identities
and homes, including stale enable after disable and no desktop-bin substitution.
`src/plugins/trello/remote-errors.test.mjs` checks additive HTTP status/reasons,
fixed safe reason mapping, hostile/oversized/stalled bodies and rate-limit details.
`src/plugins/trello/deadline.test.mjs` checks a shared monotonic command budget
before authority acquisition, request preflight, stalled headers/JSON/error/image
streams, non-finishing cancellation, late replies and expired-output cleanup.
It injects ACL execution to verify remaining subprocess timeouts, kills one
purpose-built disposable Node child at its deadline, and runs a fake-only CLI
subprocess with a retained provider handle to require prompt JSON/exit. No real
Trello setup or network fallback is used; the main-machine card/image remains a
separate live acceptance check for the person after merge.
`src/plugins/trello/attachments.test.mjs` and `download.test.mjs` use loopback fake
Trello/external servers with test-only production-URL mapping and no live-fetch
fallback. They cover metadata/card counts, parent proofs, original/scaled preview
reads, header-only authentication, zero external-link/redirect requests, 20 MiB
stream bounds, MIME/signature checks, private ACL/mode output, unsafe paths,
collisions and cleanup on refusal/revocation. Servers stop in finally; downloaded
fixtures and stores are disposable, never the owner's account or board.

Set `TRELLO_TEST_ROOT` to an existing outside-checkout scratch directory to choose
fixture output. Hosted tests otherwise prefer `RUNNER_TEMP`, then the OS temp
directory: production setup intentionally refuses any store inside a checkout,
including an ignored `.artifacts/` under one. Fixtures never discover/read real
Trello credentials. These tests are not live API or native Settings UI proof.

`tests/trello-private-acl.test.mjs` checks actual Windows user-SID ownership,
protected inheritance and effective FullControl on all six private record types,
new directories, empty locks/replacements and rotated final files. It tampers
with inherited, insufficient, overbroad, deny and inherit-only DACLs and checks
refusal without repair, plus hard links, junctions and failed ACL tooling. Its
instrumentation calls the real security function; no security-success stub is
used. Run with `TRELLO_TEST_ROOT` pointing outside the checkout. It needs neither
elevation nor Core/SSH/provider access; its ACL-tamper fixture changes only DACLs,
not audit rules or process privileges. It reports the actual token SID/elevation;
a normal-token pass is not elevated-writer/normal-reader proof and does not
change the existing elevated-SSH refusal.

`tests/trello-output-acl.test.mjs` exercises the real Trello-only installer,
canonical ACL implementation and owned launcher writer on disposable Windows
storage: install/update, user ownership/protected output directories,
runtime/help, records/backups, untouched private bytes/shared ancestor ACLs, and
unsafe/hard-linked output refusal before publication. It observes real empty
replacement files before their first content write. This is current-token proof,
not an elevated-write/normal-read result, and does not establish that generic
full-deployment output already satisfies the stricter Trello-only checks.
`tests/trello-output-rollback-acl.test.mjs` separately audits real rollback ACLs
and every empty rollback replacement before its first content write. Its real
install/update setup retains production checks, while their per-write observer
already runs in the install/update entry. Rollback also restores exact prior
runtime/help, launcher, ownership and journal bytes. This avoids duplicating
expensive live write instrumentation in one oversized process, preserving all
operation coverage and the unchanged 180-second per-entry timeout.
`tests/trello-output-chain.test.mjs` adds real installer and rollback refusals for
a broad grant on a non-immediate runtime ancestor, inheritance enabled on owned
runtime/backup directories, and an unsafe shared bookkeeping parent. It checks
unchanged ACLs, file bytes and journal inventory on refusal, plus successful
untouched safe inheritance on an explicitly shared parent. Direct scoped output
writes also refuse unsafe chains. The canonical diagnostic test checks batched
ACL predicates and removal of inherited batch-environment overrides.
Fixture-created output parents are explicitly prepared with user-owned ACLs,
including on elevated hosted Windows runners whose default owner can otherwise
be Administrators. Only listed disposable directories are prepared; production
checks are never stubbed or relaxed, and unsafe-target refusal assertions remain.
Deployment-pipeline and copied-checkout preference fixtures use outside-checkout
scratch (`RUNNER_TEMP`, otherwise OS temp). Copied source import graphs include
the launcher's canonical credential/error modules even for export-only commands.

### Trello Settings setup

`tests/plugin-transient-forms.test.mjs` exercises the actual shared renderer with a
synthetic plugin: native masking, explicit submit, native-input/undo retirement,
duplicate presses, sanitized exceptions and close/disable/machine-generation
invalidation without shared writes. `tests/private-actions.test.mjs` exercises the
real loopback server with wrong/replayed sessions, browser Origin, payload bounds,
timeout/cancel and installed fake-worker stdin/echo guards.

`src/plugins/trello/owner.test.mjs` injects every provider response and covers
verification before save, failed/explicit replacement, removal, protected CAS,
interrupted policy reset, account/board projection, incomplete discovery and
cooldown. Existing credential tests retain real OS permissions/ACL/link coverage.
`tests/trello-settings.test.mjs` composes the real declaration, renderer, actions
and owner worker with injected socket/provider IO. It covers named choices,
Cancel, empty/error/stale inventory, saved-account feedback, both write gates,
public-setting failure rollback, imported-authority refusal and remote zero-IO
checks. `tests/trello-installed-setup.test.mjs` uses actual installed owner/bridge
subprocesses, real fake-store permissions, injected fetch with no live fallback,
Unicode board names, agent allowlisted listing, actual preference export/import
and credential removal. No fixture reads a real token or account.
`tests/trello-saved-names.test.mjs` exercises ID-keyed renames on Boards opening,
already-open entry and both Check paths; cached names stay visible while pending
or offline, partial discovery preserves unseen grants, and obsolete target/account
results cannot replace the current view. `tests/plugin-list-refresh.test.mjs` covers
the opt-in disclosure hook, cached publication and unchanged ordinary-list behavior.

The opt-in Windows `tests/features/trello-settings-native.mjs --run --output
<outside-checkout-directory>` uses an explicitly supplied `HERDR_APP_BIN`, a
random outside-checkout home and isolated Core session. It mounts packaged Settings
as a terminal-free root and runs native masked inputs, the card, fixed confirmation
footer, WebSocket bridge, controller, owner and protected file writer. Provider, Core IO/identity and machine inventory are injected. This native-pixel
fixture also memoizes already-verified private ACL reads within each disposable
worker to avoid cold PowerShell checks exhausting the provider budget; this is not
uncached ACL acceptance, which the separate real-Core fixture exercises. The fake remote uses a second disposable
home, the production Core worker and Trello-only installer; no real remote/Core
routing is attempted in this native-card fixture.
Test-only exports invoke the same handlers as the controls; this is native pixels
and handler composition, not a mouse-hit-test or live Trello/SSH acceptance claim.

The driver captures empty/masked inputs, Saving, the single saved account at rest
and with hover Remove, zero-board readiness, Active/Inactive/search picker states,
added-board hover Remove, injected Core offline/elevated and legacy elevated-SSH
refusals, unknown setup outcome and fresh-status recovery,
global Access, a remote runtime Install prerequisite, remote account/board lifecycle,
read-only new-host and explicitly applied global write states, captured-machine
removal confirmation and an injected permission-check error without Save. Its receipt
records each state, native errors, stopped desktop/Core and zero remaining owned
Node workers. The older seven-state SSH-refusal proof describes the prior version,
not the current supported SSH flow. Every instance/server/worker started for proof
is stopped before handoff. Hosted tests never launch this opt-in fixture.

`tests/trello-core-transport.test.mjs` and `trello-core-identity.test.mjs` cover the
Core public-preflight/input protocol, captured identity/runtime proof, secret-free
argv/environment/results, positive-only compatibility fallback, cancellation and
unknown outcomes without action replay. `trello-core-lifecycle.test.mjs` composes
the installed Core worker, installer, owner and controller with injected Core IO
and provider responses, including board/access/preparation and offline retained
rights. Its runtime installer uses the real output hardening and also refuses a
broad non-immediate ancestor grant through Core without ACL repair or a new
journal. Its owner-store unit seam is still not private-store Windows ACL proof.
The simulated in-process Core uses an explicit monotonic/timer clock so real
PowerShell fixture work cannot accidentally consume its 55-second protocol budget.
It retains all real ACL checks and subprocess limits, asserts the unchanged
55,000ms probe/credential allowance versus the install-only 180,000ms allowance,
tests owner settlement at 55 seconds and install settlement after its separate
cleanup/delivery headroom at 310 seconds (with no replay), and independently
rejects expired worker admission and attempts to extend credential processing.

Opt in to real local-Core proof (never part of the hosted suite):
`node tests/features/trello-core-proof.mjs --run --lifecycle --output ABSOLUTE_OUTSIDE_CHECKOUT_DIRECTORY`.
It uses the existing normal-user Core and production bridge/adapter/stdin worker,
real SID/profile/process proof and protected fake Store writes in disposable
homes/bins. Fixture machine inventory maps to LOCAL Core exec by removing `--on`;
this is not real remote routing evidence. Fixture-only home/bin/skill paths and
provider injection cannot be supplied to shipped setup. Only fake credentials and
provider responses are used; no real Trello login/network or production store is
read. Installed CLI reads run after every disposable bridge is closed, without a
source checkout dependency. The JSON receipt records seams, steps, current remote
inventory and owned-child cleanup; no existing Core is stopped. Omit `--lifecycle`
for a public stdin/identity probe only. Genuine remote acceptance requires an
available configured remote machine and must be recorded separately.

`tests/trello-install-recovery.test.mjs` reproduces native launcher compilation
with a Windows DOS 8.3 temporary-folder alias inside a disposable root. It also
checks linked scratch refusal, other-home launcher and relocated-bin conflicts,
modified/untracked runtime and malformed ownership records, unchanged launcher
hashes/journals, and allowlisted diagnostics. The compiler expands only a checked
non-linked scratch parent; no installation path or ownership guard is relaxed.
`trello-core-lifecycle.test.mjs` also sends an other-manager launcher conflict
through the selected-remote production worker and checks definite refusal versus
unknown outcome; `trello-remote-settings.test.mjs` checks every fixed recovery
message and hostile-reason suppression through the actual shared card.

`tests/trello-install-timeout.test.mjs` expires a real installation after a
protected runtime write, asserts complete rollback/lock retirement, and succeeds
on explicit retry. `trello-install-interruption.test.mjs` kills only its disposable
writer after runtime ownership publication, preserves private sentinels, refuses
live writers, later edits, unsafe recovery ACLs, altered journals, private target
forgeries and a different empty lock, then recovers the original guarded
transaction and installs successfully. These are separate CI-plan entries to keep
the unchanged 180-second per-entry test limit. They use real output ACLs and clocks,
not the native fixture's private-owner ACL memo. The timeout test also forces
rollback IO failure and checks that the original lock survives for a later retry.
`trello-recovery-reinterruption.test.mjs` kills the installer, an atomically claimed
recovery before JSON handoff, a second recovery during rollback, and a completed
rollback before record retirement; a final explicit retry succeeds. Active claims
remain busy and the original lock identity is preserved. `trello-install-retirement`
covers committed output killed after lock release, preserving its rollback journal.
`trello-posix-update-interruption` exercises a real installed Unix 0755 launcher
through a killed update/retry (skipped on Windows). `trello-posix-recovery-permissions`
runs the exact verifier with injected POSIX metadata on every host, accepting 0755
while refusing writable/foreign/hardlinked/edited launchers and readable records;
it is not an actual Unix execution claim. Each is a separate CI-plan entry.

Private-action tests cover the long operation-bound bridge, rejection of secret or
non-install payloads and plain timeout results; remote Settings checks that only
Install asks for that bridge. SSH shell tests execute the compact public probe
through real CMD and check that the exact installer source is hash-bound after
READY over stdin, within the unchanged 256 KiB frame limit. Bootstrap tests refuse
extended owner requests and untrusted installer source without executing it.

The native Settings fixture additionally accepts `--baseline COMMIT` to load the
older installer, transport, actions and requirement renderer in disposable output.
Its `--phases missing,remote-missing,remote-conflict,remote-installing,remote-installed`
sequence captures a preserved other-manager launcher refusal, in-flight activity
and successful install after fixture-owned conflict removal. Add `--short-temp`
to reproduce Windows short-name compiler scratch paths inside that fixture root;
the pre-fix baseline sequence ends with `remote-install-failed` instead of
`remote-installed`. A fixture-only 2.5s install delay makes activity observable;
all production install checks remain.

`tests/trello-remote.test.mjs` explicitly selects legacy compatibility SSH and
exercises pre-secret READY/identity refusal, distinct homes, lost replies and
deadlines with the built owner module. Its former real installer/bootstrap cases
run as separate entries: `trello-runtime-install.test.mjs` covers
install/update/rollback, sentinel/journal preservation and conflict/failure
handling; `trello-runtime-manifest.test.mjs` covers full-manifest coexistence,
busy locks and off-PATH installation; `trello-bootstrap.test.mjs` covers real
bootstrap/owner/discovery, stale enablement, disabled-outdated cleanup and
identity/elevation refusal. This keeps all assertions and real ACL work within
the unchanged 180-second per-entry CI limit rather than batching every protected
installation into one process. `tests/trello-global-access.test.mjs`
composes the real controller and card setter with installed CLI gates on fake hosts,
including preference refusal, offline retained rights, explicit same-value Retry,
new-host read-only defaults, missing control and local disable precedence.
`tests/trello-ssh-shell.test.mjs` executes the exact public command through real
CMD on Windows and sh on Ubuntu with default UUID and maximum-length captured
identities for every remote action, preserving at least 512 characters of CMD
headroom. Its public-only preload replaces only the bootstrap entry call, so no
real Core, SSH or private setup is consulted. It also checks the production
installer/bootstrap permit an off-PATH installation after successful fake identity
readiness without editing persistent PATH; actual profile preparation supplies the
agent's owned-bin route.
`tests/plugin-saved-rows.test.mjs` checks generic declarations against the same Crew
row kit, header-machine scope without a stray selection dropdown, fixed description
links and category-local search/selection. These fixtures start no real SSH or Trello
request and do not read private user setup.
`tests/trello-card-polish.test.mjs` covers opt-in replacement/status hover, light
tabs and empty separators while unrelated field choices/defaults stay unchanged.
`tests/trello-unavailable.test.mjs` covers one actionable elevated-SSH explanation,
no repair count or dependent controls, independent group completion, safe retry,
stale machine replies and disable-session retirement without secret dispatch.

## Supported hosted subset

The existing Windows/Ubuntu matrix invokes `npm run test:ci` on **Node 24**.
Only the hosted test-runtime selection changed: the repository's declared Node
20+ build minimum and imported test/tool code remain unchanged. Node 24 avoids
observed Node 20 experimental-VM crashes and meets the unchanged Cloudflare
fixture's Node 22.12+ prerequisite.
`scripts/test-ci.mjs` only builds this checkout, selects existing test entrypoints,
passes their original VM flags, and propagates failures. It prints every included
and excluded source path before execution. Required read-only tool preflights
retry once only on a 15-second startup timeout, with a 45-second second allowance
for cold hosted runners. Missing executables and nonzero exits still fail
immediately; a second timeout fails the job. Test processes are never retried and
their existing limits and failure propagation are unchanged.
`tests/ci-tool-preflight.test.mjs` covers these cases with injected process results.
CI children use a disposable Herdr home,
unavailable native app executable and temporary fixture directories under ignored
`.artifacts/`. No Herdr install, private snapshot or external A1 checkout is supplied.
On Windows the CI child environment drops inherited PowerShell 7 module paths so
original helpers invoking Windows PowerShell 5 can load its own default modules.
Temporary fixtures have a CommonJS package boundary, matching the default OS temp
directory, so original .js subprocess helpers do not inherit this checkout's ESM
package type. This is CI environment setup, not a test/helper rewrite.
The command refuses full execution outside `CI=true` because original OS-specific
tests may recycle fixture files. It is not a local test-isolation framework.

Safe read-only discovery from this checkout:

```sh
npm run test:ci -- --list --windows
npm run test:ci -- --list --linux
```

A clean `npm run build` writes only dist/. No preference snapshot is needed:
shipped defaults come from `src/appearance/`, not personal host/layout/palette/theme
backups under `<Herdr home>/preferences/`. The scaffold build fixture omits all
snapshots and compares emitted defaults with their authored sources.
`tests/preferences-home.test.mjs` exercises the actual source/runtime preference
CLI files in a disposable checkout/home. A test-only Node preload isolates the
reported user home/hostname and replaces desktop process checks; no real desktop
or user configuration is accessed. It covers environment/default/explicit home
selection, round trips, conflicts, open-desktop refusal and untouched legacy files.
These fixtures are discovered by the existing hosted and local unit runners.
`tests/shell-deployment.test.mjs`, `tests/shell-only.test.mjs` and
`tests/installed-export.test.mjs` cover owned shell payload/revision ordering,
Core-only installation/recovery and full export parity without a source checkout.
They explicitly use disposable homes and fake/unavailable Desktop executables;
no real profiles, credentials or native sessions are used. The packaged
`tests/regression/directory-loader.test.mjs` uses fake Core and installed paths,
on both Windows Git Bash and Linux Bash. Only its fixture's TTY check is relaxed;
production non-TTY/identity guards are separately checked.
`tests/runtime-contract.test.mjs` statically checks exact profile documentation,
CI discovery and the two native screenshot scripts' checkout `.artifacts/` paths;
it never runs those scripts. Existing old dispatchers and live/remote profile
wiring still need separately authorized rollout checks.
`tests/deploy-all*.test.mjs` cover the all-machine command with local bare Git
origins, temporary source/default homes and a mocked hc/remote transport. The pipeline
fixture runs actual npm scripts and the existing full/shell installers only against
its disposable home, with a fake host check and synthetic bundle; no real machine,
Core, native app or account is contacted. Cases include source refusal, peer skips,
independent failures, selection, dry-run byte preservation, backup IDs and exit codes.
`tests/deploy-all-result.test.mjs` additionally covers incremental result sidecars,
revision evidence and bounded host-local deferred-peer identities. Offline repetition,
selection omissions, failed inventory, reachable failure, successful/current clearance,
full-desktop exclusion, confirmed removal, legacy receipts, explicit empty sets and
dry-run preservation are exercised. Preference export excludes deferred identities
alongside other updater runtime state. `tests/update-{runner,detach,check,row}.test.mjs` cover
managed-source refusal, clone-on-Update, deadlines, reload/late-result recovery,
main-only checks/coalescing, one-button states, dots, packaging and preference
exclusion. The runner fixture also upgrades a pre-feature clean clone through a local bare
origin and a fresh protocol-capable CLI, and simulates the installer's eight-minute
Windows timeout to verify unknown status/lock retention after Check. Its target
advancement cases use real local bare Git origins, worker preparation/inspection and
the real deploy:all result recorder: check at A, publish B before Update, then
publish C before deploy:all's fetch. Even before inventory or installation finishes,
the source receipt must identify C rather than carried installed provenance. During
a mocked connected peer's deployment, the row must use C from the same-run desktop
attempt, not A or bootstrap target B. The title retains verified pre-update provenance
during launch, fetch and installation, omits it if ownership changes before success,
and switches to C only when the real recorder verifies desktop success. While peers
remain active, the description says **Updating herdr-custom on peer.**, including
with no remembered launch progress after replacement. The active machine is recorded
before dispatch and cleared on settlement; foreign/older receipts cannot name it. Completion plus a fresh check
restores Up to date. Real-recorder failure cases cover pre-install refusal retaining
the previous revision, desktop failure invalidating it, and peer failure retaining
the newly installed revision with the partial-outcome warning.
Both ordinary updates and initially peer-only catch-up are covered; foreign tokens,
pre-launch timestamps, carried desktop-only provenance and malformed commits cannot
replace the active target. No fixture invents the worker's target receipt for this
advancement regression. The pipeline
fixture runs ordinary npm deploy:all with an offline peer and verifies successful,
warning-free desktop presentation after checking, while its matching result still
records the skip and an unrelated old Settings log is not advertised. It also runs the real
CLI with mocked definite installer failure and eight-minute timeout, then checks
failure/recovery details and launch blocking after a successful main check.
`tests/update-row.test.mjs` also covers the shared native/Custom 300 ms/3000 ms
confirmation path, success/expiry and unchanged busy/error/unknown states. Its
known/missing-revision matrix exercises the real model and row renderer across
idle, checking, available, launching/running, failed, partial and unknown-outcome
states. Launching and pending receipts assert **Updating herdr-custom.** without
inventing an active peer. Active remote operations assert **Updating herdr-custom
on pc2.** with unchanged disabled **Updating…** buttons. Replacement retains the
captured machine, while a new launch or foreign receipt cannot inherit it. Target
validation remains independently asserted and still rejects malformed or foreign
run targets without inferring installation from the target alone;
other state meaning and the native action-slot geometry stay unchanged. Every Custom
description ends with a full stop, including completed/unchecked/checking states,
local errors and failed/partial/unknown log or details suffixes. Error fixtures cover
missing, existing, repeated and ellipsis terminators, without duplicate sentence-boundary
stops or changes to dotted paths. The real Settings renderer also covers every native
App/Core branch, including ready-to-restart, managed/source builds, checking, updating
and Core failures, preserving existing button ellipses and restart/retry controls.
Unknown revisions show only `herdr-custom` with no trailing space;
known revisions retain their seven-character suffix.
`node --experimental-vm-modules tests/update-display-names.test.mjs` checks
**herdr-custom** and **herdr-plugins** across idle/checking/available/unknown states,
unchanged verified commit suffixes and current prose, while asserting the original
repository, package, storage keys and managed update path. The corner update
indicators carry no component label; their existing dot markup/behavior is covered
by the mounted-marker fixture. What's new remains the native App action; no
customization-specific notification, tooltip or news control is introduced.
Missing evidence cannot claim
current even with a cached no-update result. The check fixture separately confirms
that changed ownership evidence still offers Update after a successful main read.
A focused Settings copy assertion preserves the exact short paragraph from before
PR 20, including corner indicators and herdr-core terminal-continuity guidance,
without Custom cadence or relay details. Fresh
module graphs and owners simulate replacement before the launch receipt, during
running work and just after completion. Shared provisional launch feedback keeps its
known target and peer-only scope until durable status acknowledges it, or becomes unknown after the
22-second transport bound; obsolete replies cannot overwrite newer receipts.
The real Settings controller harness covers the same section-and-row flow together,
including final success, partial, failure and unknown outcomes. No fixture launches
a real update or demonstrates native process survival.
`tests/plugin-updates.test.mjs` exercises the shared plugin discovery/action controller
with connected-machine inventories and mocked plugin callbacks: local-first sequential
order, cross-copy coalescing, preserved unknown evidence, fresh preflight, shared action
reuse, failure continuation, disconnect/close retirement, per-target read tickets and
uncertain-write guards, aggregate successful check time versus failed/unknown evidence,
and recovery after an expired discovery lease. `tests/plugin-update-partial.test.mjs`
uses the real Crew/Trello callbacks with the observed Node exit-1, empty-stdout,
MODULE_NOT_FOUND response for an uninstalled Trello transport on pc2. It covers
plain failure status for genuine unknown probes, peer continuation, retained
availability and total/inventory failure without claiming the failed provider is
current. Target-bound ordinary absence on local and pc2 instead renders exactly
the plain checked-at line with Check now and no warning or dot. The earlier reproduction used real read-only probes on
pc2; the person's desktop itself was not observed.
`node --experimental-vm-modules tests/plugin-update-context.test.mjs` models the
host's callback lifetime: a synchronous event/init/timer context expires when its
call returns, while spawn supplies a distinct async context for that task. It
checks local/remote discovery, a repeated check, admission retry sleeps, the actual
mounted-chrome scheduler callbacks at the ordinary deadline and after an hour,
active-only Checking feedback, coalesced concurrent demand, update preflight/actions/rechecks,
failed completion and uncertain-write guards. The real Crew/Trello callback fixture
also uses these strict contexts. Both fixtures failed before the notification fix
with `cx is no longer valid: call.notify was captured during an earlier call`;
they pass after replacing the three outer-context notifications with task-context
notifications. The partial-provider fixture distinguishes a successful target-bound
missing-runtime probe from unbound `RUNTIME_MISSING`, unknown, SSH, elevated-user
and identity refusals: positive target absence is silent, whereas a real failure
retains **Check failed. Try again.** without plugin/machine remarks. `tests/plugin-update-runtime-origin.test.mjs` exercises the real transport
with an incomplete desktop payload and fake machine inventory: `RUNTIME_MISSING`
occurs before any SSH call. The real provider and aggregate preserve the remote
verified pending fact and uncertain-write guard across repeated failures and a
malformed unbound success; only a successful destination-bound missing-runtime
probe clears them. `HERDR_TEST_ARTIFACTS` can select its disposable fixture root.
The row fixture includes legacy persisted
host exceptions and duplicate unchecked/batch facts; fixed check/update/unknown
sentences never interpolate provider/machine/error/detail text. The evidence fixture
also covers all-absent local/pc2 discovery without an installation or availability dot. These are synthetic
host-boundary regressions, not observation of
the person's desktop; no desktop, provider installation or real update is started.
`node --experimental-vm-modules tests/plugin-update-evidence.test.mjs` covers
failed first reads, malformed error-plus-update and error-plus-no-update results,
install-only/missing-runtime evidence, real pending targets beside failed providers,
retained earlier availability, rejected preflight, offline targets and uncertain-write
reconciliation. Controller-to-row regressions also cover a local/pc2 updater that
removes its old tool and then fails or loses acknowledgement: the settling probe's
ordinary absence must not hide that action's failure or unknown outcome. Both plain
missing-tool and structured missing-runtime results keep current feedback off until
a subsequent authoritative check reconciles the recorded outcome, without replay.
The same verified-result predicate controls publication and preflight:
an error cannot create availability, clear it, or authorize replay. The existing row,
feedback and mounted-marker fixtures preserve title provenance, exact in-flight
descriptions and completion-based current confirmation.
`tests/plugin-update-row.test.mjs` checks
one always-visible **herdr-plugins** row, verified installed revision projection
and invalidation, exact description retention during first/current/failed/available
checks, the shared action-slot dimensions and recent-check feedback, concise
availability/progress/results, plain failures, ordinary absence for arbitrary
provider names on local/pc2, stale
callbacks, and real-controller owner retirement immediately before/at/after expiry.
`tests/update-check-feedback.test.mjs` fake-clock fixtures cover the shared
completion-based three-second confirmation, fast and slow reads, exact expiry,
native checked/null transitions, unchanged same-second timestamps, background,
failed/obsolete and abandoned requests. Real Settings fixtures exercise both
native slots together and a slow plugin completion, while the Custom row fixture
completes a slow read without an intervening feedback tick. The existing single
300 ms Settings feedback cadence includes one final expiry redraw without arming
check confirmation; no per-row timer or frame loop is added. The marker fixture checks all four update rows, no separate Plugins
section, the unchanged explanation and native/Custom/plugin notification parity.
Crew's plugin fixture verifies update-only
checks reuse its exact existing callback and skip unrelated projects/accounts/tool scans.
The existing prerequisite UI fixture proves its original Update button claims the same
executor. No fixture installs tools or starts a native app; native pixels and real
remote-process survival are not proven by these tests.

`tests/update-markers.test.mjs` uses separate Settings/header/footer/menu VM
contexts, the real controller/helper and a changed-shared-value refresh queue:
manual checks reach already-mounted roots, and all native/Custom/plugin combinations
produce the same marker markup. Plugin-only availability and clearing, plus
all-absent local/pc2 results with enabled Check now and no plugin-only markers,
are covered through real discovery publications; the actual Updates body retains its native rows/explanation
and appends Plugins beneath them. The real Settings initialization/navigation and
machine-selector handler also cover direct open, reopen, page re-entry and local/pc2
selection with an expired cached result: no discovery starts, the exact prior
checked-at line remains and Check now is enabled. Empty-cache and cached-failure
entry, another owner's active scan and exact scan expiry are covered without
invented success, duplicate work or cancellation. The explicit real button still
starts one fresh check; normal and delayed background callbacks remain covered by
the strict-context fixture. The Settings harness replaces the complete module graph with original overlay props
and retained shared state to check update-only restoration and lifecycle teardown.
The actual Settings opener supplies fresh per-opening identities: native/backdrop
retirement without dismiss, a new VM with the same native `o1` ID, default/explicit
destinations, missing identities, ignored legacy navigation records and active or
recently finished jobs are covered together. Only the initiating opening can
resume Updates, and completed-job hints expire after two minutes. Deliberate
navigation and explicit dismissal disarm the hint. The update-check fixture
confirms opening identities/hints are not exported as portable preferences.
These are VM fixtures, not live GPUI reload evidence. The original-source comparison exposes the missing
More-popup Settings marker, but **does not reproduce** the reported real-app
expanded-footer missing dot. It proves neither GPUI pixel visibility nor native
runtime scheduling. `tests/update-marker-inspection.test.mjs` exercises the
read-only capture with fixture homes and a mocked status/shot CLI, proving no
live-home writes or invented last-render facts. See the read-only capture in
COMMANDS.md for the next real occurrence; no native app is launched by these tests.
The check suite enumerates Settings-job/plain-CLI by success/offline/full-desktop/
partial/failed/unknown combinations using the real result writer, worker, check,
projection and row functions; all twelve cells assert truthful text and matching
source details only when needed. The narrow benign classifier matrix retains warnings
for unknown inventory states, missing tools, unsafe source, locks and remote uncertainty.
Legacy completed Settings partial receipts refine only from matching final results,
never across live locks, unknown jobs, unfinished results or foreign tokens.
An offline-then-online fixture runs deploy-all again at equal main and proves deferred
peer deployment and clearance through the real recorder/inspection/check/row pipeline.
Checks remain main-only; simply restoring connectivity never dispatches work. Row
module replacement and all four mounted indicator surfaces retain badge-free Up to
date text plus actionable Update for pending peers, including stale-click lock and
unknown guards. Deferred work cannot replay a remote unknown result at the worker
boundary. All transports/installers are synthetic; no live pc2 or native UI is used.
Unknown CLI receipts block even before peers finish and when no Settings lock
exists; stale completed Settings jobs cannot hide the latest CLI outcome. The detach fixture
runs actual detached Node supervision with synthetic Git and deploy CLI; it does
not prove survival under the real Herdr/Core process lifecycle. Its bounded wait
requires both completed status and released lock: the supervisor deliberately writes
status before unlocking, and another process can observe that intermediate state.
Deterministic snapshots cover delayed unlock and reject a permanent lock, an
unfinished unlocked job and an unknown outcome; receipt/token assertions remain.
This avoids the Ubuntu completion/lock race without changing production ordering. All use checkout `.artifacts/` homes; exec, peer transport and deployment
are mocked/synthetic. Real-app steps are in COMMANDS.md; no live home, machine,
terminal, account or native UI is used by these suites.
CI otherwise executes library fixtures, not real-home
deploy/enable/disable/remove/rollback/preference-import operational commands.
The real gh CLI fixture uses synthetic auth and a GET-only localhost server.
Provider/relay/Cloudflare unit transports are mocks, not live requests.

## Forward-compatible deployment gate

`tests/host-gate.test.mjs` checks the real host-audit function with synthetic SDK,
command and version facts: newer capable hosts pass without a reviewed profile;
old/malformed versions, missing capabilities and direct imports fail. Every
source-audit outcome remains advisory. `tests/frame-upgrade.test.mjs` covers both
optional patches against synthetic native originals/binaries, preserving complete
file/record bytes on skips and retaining conflict/corrupt/concurrent-write failures.
The existing deployment/startup fixtures also assert nonfatal unsupported patches
and doctor severity; reviewed repair and no-op timestamp checks remain intact.

`tests/deploy-failure.test.mjs` carries host/build/install/patch causes through the
actual all-machine worker, durable result writer, Update inspection and Settings
row. `tests/deploy-gate-pipeline.test.mjs` executes the real source host check,
customization build/install, npm deploy scripts, managed-clone Update bootstrap,
deploy:all and an eligible peer's shell-only path using local bare origins and
disposable homes. Only App/Core/network facts are synthetic; no native executable,
remote peer, real deployment or account is used. It proves 0.1.17's capability and
optional-patch policies compose, not native pixel/interaction compatibility.

Integration baseline selection is explicit: missing release-specific stock review
prints **stock baseline unreviewed**, never adopts live bytes or falls back to an
older release. Independent topology/UI fixture assertions continue. Reviewed
stock mismatches and malformed baseline records still fail. The new
`tests/stock-baseline.test.mjs` executes the actual stock-check block against both
reviewed/mismatching and missing-0.1.17 fixtures. Existing reviewed hashes remain
unchanged; a passing public capability gate is not a stock/native source review.

## Herdr migration tooling fixtures

`tests/herdr-upgrade-{releases,evaluate,refresh,report,publish}.test.mjs` are automatically discovered
by the existing hosted runner. They use fake release feeds, hash-verified synthetic
Git trees/blobs, fake process results and ignored preview directories. They cover
independent versions, invalid evidence and rate limits, consumed SDK/command
changes, exact palette/feedback hunks, missing stock/native proof, step verdicts,
protected reviewed bytes, agent handoff and delivery/OpenSpec rendering. They never
open a live proposal, execute downloaded code, contact a Core or certify pixels.
The publisher fixtures additionally use fake paginated GitHub state and Git objects:
local Skip creation, closed/skipped/merged deduplication, component overlap,
agent-owned branches/checklists, supersession, interrupted initial publication,
freeze/activation refusal, stale heads and malicious evidence paths. Static workflow
assertions protect no-write defaults, credential separation and minimal permissions.
The refresh fixture creates a disposable Git proposal branch, observes missing API
and command contracts, commits real adapter aliases and an added contract, then
runs the trusted evaluator again. A credential-free child reads the evaluated
checkout's adapters, while the trusted baseline mappings remain separate. The
refreshed host verdict passes without losing historical upstream deltas. SDK
overloads/merged declarations, unavailable generation evidence for an exact older
Core, and retried supersession/cross-link comments have dedicated regressions.
A real hosted no-write probe remains a distinct activation prerequisite.

## Sidebar header hover parity

`tests/sidebar-plugins.test.mjs` renders the actual `sidebarTitle`/`panelTitle`
chain and compares its hover callback with the real inset `iconButton` and
active unpinned `panelPin` toggle. Both Files and Git title triggers match the
24px height, 4px radius and exact foreground-at-0x0a hover fill across dark,
light, custom and unavailable foreground colours. The title and div icon button
have no custom focus or transient pressed styling to replicate; the pin's
persistent selected state is separate. Default terminal titles keep their
28px/6px/themed-hover treatment. Single-panel static titles remain noninteractive,
and stale popup/disabled-plugin guards still run. This is customization-owned
chrome (`src/ui/sidebar-title.js`, `src/ui/ui.js`, and the plugin panel callers),
not a native patch; no coordinator Verifying presentation is changed. These are
rendering/style assertions, not live native hover or keyboard evidence.

## Shared account-style choice menus

`tests/choice-menu.test.mjs` loads the actual account caller, `ui/choice-menu.js`
and `ui/ui.js` with instrumented native elements. It checks the inherited muted
12px chevron, gap, upward Popover, surface bounds/padding, row hover/highlight and
fixed selected slot through both actual account and enrollment callers. It also
loads the real ordinary Git notice renderer and compares complete card padding,
height, icon dimensions, icon-to-text/Settings gaps and icon/text/Settings/chevron
vertical centres against enrollment at 75–200% zoom. The single-line geometry
model uses the panel's 20px text line box and popup trigger layout (not its menu);
it would catch the former 28px nested pill increasing the card from 32px to 40px.
Account trigger height remains pinned at 28px, while enrollment uses 20px without
wrapping. These synthetic geometry assertions are not native pixel evidence.
`tests/fleet-enrollment.test.mjs` runs the coordinator renderer with real notices,
picker and UI: zero/one/multiple choices, section-order deduplication, enrollment
completion, quiet pending/unknown state, global setup precedence, fold/long-scroll
footer structure, keyboard/pointer/dismissal, exact captured Settings payload and
pre-render invalidation on refresh/tab/home/account/config changes. Read counters
prove opening/choosing adds no membership/GitHub read or enrollment.
`tests/claude-session-account.test.mjs` retains controller
loading/switching/session guards. All three fixtures reject focus-handle allocation
and notify during render; coordinator coverage also checks that initialization creates
one handle which Popover reuses across repeated renders and context changes.
These are render-tree fixtures, not live pixels.

## Reviewed native frame stock

`tests/feedback-native-stock.test.mjs` and `tests/palette-native-stock.test.mjs`
use byte-faithful canonical release fixtures, never an installed host. They assert
pinned digest/raw build parity, native imports, 0.1.16/0.1.17 apply/owned refresh/
no-op/restore, masked and reset palette upgrades, earlier raw backup retention,
absent opt-ins and byte-preserving unknown/ambiguous-stock advisories. Existing
frame-upgrade, startup and actual deploy/update pipeline fixtures retain conflict,
corrupt-record, concurrent-write and advisory-composition coverage. Both palette
variants run the existing palette-ui list/heading/fade/keyboard fixture. The actual
native and Custom 0.1.17 catalogs are compared with non-hardcoded themes across
light/dark and active layouts, including native command arguments and Custom
Settings/picker/rename/close routing. Feedback's simulated native sending/UI suite
is unchanged. Installed 0.1.17 stock was separately compared read-only; provenance
and limitations are in HERDR-0.1.17-NATIVE-PATCHES.md. No deployment or live UI
interaction is implied by fixture success.

## Owned palette and persistent key policy

The owned model/UI/persistence/retirement suites (`tests/owned-palette-*.test.mjs`)
use the real pinned 0.1.18 palette and both public SDK declarations alongside the
retained 0.1.17 original. They compare native catalogs/themes/manifest validation,
IDs, hotkeys and clone dispatch; exercise the packaged search/virtual list and
heading/fade/scrollbar events; and run isolated install/reset/reload/CAS/rollback
and local/pc2/Core-only fixtures. Retirement covers masked/reset 0.1.17/0.1.18,
both landing orders with the actual merged 0.1.18 stop-gap (LF and verified
Windows CRLF originals), late record replay, unknown-target preservation and
feedback isolation. Key reset tests explicitly start with stock
Ctrl+Shift+P -> app.palette, repair it and simulate the host mod.open toggle.
`owned-palette-review.test.mjs` additionally exercises the real installer and
retirement gates with missing SDK/UI/API/command/version facts, uninitialized-home
deferral, GPUI-equivalent key spellings/alias restoration and a non-replaceable log
during full Update. SDK declarations are preserved release fixtures; the fake
executable/catalog and compact GPUI declaration are explicitly synthetic.
`owned-palette-rollback.test.mjs` installs a prior managed fixture carrying the real
#65 native palette and pinned legacy openers/startup worker, migrates it, rolls
back the reported backup, simulates a frame reset/startup and reinstalls. It covers
0.1.17/0.1.18 LF/Windows originals, feedback preservation, later-native-edit refusal,
personal shortcut preservation, deferred install → startup ownership → rollback,
reinstall and interrupted retirement. Assertions require no palette-specific deploy
journal fields. Mounted persistence tests cover missing-mod cleanup with/without a
sidecar and without SDK files; the same installed-state planner handles all paths. Other shared fixture files come from the current build;
it is not claimed as a byte-faithful historical distribution. Rollback restores
intent through guarded refresh, never by replaying an old native main.js.

These tests do not prove actual native event dispatch, focus or pixels; those
remain separately authorized live/disposable-native validation. No suite installs
into the person's app, activates migration variables, restarts a process or runs
live SSH/Core operations. See [ownership and limits](PALETTE.md).

### Merged 0.1.18 stop-gap reference

The 0.1.18 stop-gap extends the same real-stock suite to pinned LF and independently
verified Windows CRLF originals, release-specific selection, 0.1.17-to-0.1.18
masked/reset upgrades and current-original restoration. Real native and Custom
manifest readers/catalogs are compared on sorted/hidden/unreadable/malformed
metadata, missing targets, canonical duplicates, argument validation, Mod grouping,
object/index hotkeys, explicit/default clones and targeted dispatch. Usage is
checked enabled/disabled/default in the new variant. All three replacement
payloads run the shared UI VM fixture, including fixed 408px/57px geometry,
command-only paging, native wheel ownership, scrollbar ranges and complete
search/clear resets. Read-only installed Windows byte evidence and absent live
interaction proof are in HERDR-0.1.18-PALETTE-REVIEW.md.

## Managed Git stages

The four managed stages are Build, Review, Approved and Ready; case-insensitive
current/legacy aliases and conservative conflict selection use the existing PR
label payload, never CI/reviewDecision inference. Page/target fixtures additionally
check colour-only refresh, failed-refresh retention and remote cache isolation.

Disposable native colour proof (released host, no credentials or real transports):
`HERDR_APP_BIN=<verified-exe> node tests/features/pr-stage-native.mjs --run --colors --zoom 1 --output <crew-task-short-path>`;
repeat at `--zoom 1.3`, and add `--baseline <pre-change-revision>` for paired before
pictures. Colour mode uses that revision's parser and renderer together. It shows
Build `9a6700`, Review `840479`, synthetic lime Approved `a3be00`, Ready `1a7f37`,
then recolours Review to `0969da` using replacement label facts. Synthetic lime is
not a claim about a live upstream palette. Ordinary and coordinator rows share the
same 18px stage box/raised fill; pinned and recoloured frames are retained too.
Keep output paths short enough for the native socket; its limit also applies to
the generated disposable-home suffix.
Receipts record checksum provenance, measured sizes and confirmed App/Core stop;
proof images and scratch stay outside the source checkout. Stage-colour proofs do
not mutate live GitHub labels. Four-stage mapping and same-name recolour inputs
also run in the native fixture contract test without starting an app.

`node --experimental-vm-modules tests/git-stage-colors.test.mjs` checks label-derived
stage text against independent tint expectations and a WCAG contrast oracle,
including four workflow hues, arbitrary recolours, black/white extremes, invalid
colours, light/dark palettes and translucent raised fills. Shared ordinary,
coordinator and ghost renderers retain the same raised fill and control geometry.
Enabled text meets 4.5:1 before existing unavailable-target dimming; separate
verdicts and ordinary label pills keep their existing colours.

`node --experimental-vm-modules tests/git-stages.test.mjs` covers the
MyWorkflows stable-role compatibility snapshot: Build / Rework / Changes needed,
Review / Under review, and Approved, with plain and robot-prefixed names. Array
and connection results share parsing; null, unknown and removed labels clear the
stage, narrow check reads preserve it, and CI/reviewDecision never invent a stage.
Existing list and target reads already include labels; stage adds no label request.
`tests/pr-agent-links.test.mjs` additionally exercises role-specific ship/fix
PR-or-branch links, reviewers on the base branch matched by crew.pr only,
repository isolation, optional round/finding/approval labels, disconnected and
ended targets, reconnect and captured scope/role checks. Its actual aggregate
boundary permits a freshly verified same-home reviewer task without its own PR,
but rejects missing membership and stale context. Legacy robot/footer/branch
callers retain their no-role behavior. These are synthetic facts and host snapshots,
not live label mutation, remote focus or approval verification.

`tests/pr-agent-links.test.mjs` renders the actual stage controls and checks
Build/Review focus, Approved/Ready build-owner navigation regardless of displayed CI, visible Build rounds without stage hover,
missing metadata, accessible inert ended/disconnected chips, stale captured roles and scopes,
and ghost noninteraction. `tests/git-stage-chips.test.mjs` checks all captions and
plain stage styling with 6px side padding, no tooltip/emoji/outline or title reservation across ordinary, pinned, scrolling, coordinator and
ghost Open/Closed/merged rows, 280–480px and 75–200% zoom including 130%. Existing
geometry/right-edge fixtures retain the 74px blocks, lower-line allocation,
Spaces-derived trailing anchor and fallback robot's 24px target. The no-label
main-relative tree/probe budget removes exactly one obsolete absent-control node per row without adding probes. These are render-tree assertions,
not native pointer dispatch, pixel layout or real-agent focus proof.

No-label regressions cover unlabelled Open/Draft and planning-only ship/fix owners
through exact PR and verified head-branch matching: neither missing/invalid rounds
nor later rounds synthesize a stage. Existing guarded robot navigation remains;
Build 2/Build 3 require an assigned Build label. `tests/git-no-label-stage.test.mjs`
exercises 1680 same-object retained-cache transitions (managed label removal and
re-addition, null/empty labels, ordinary-only labels and invalid/missing managed
colours), across states, live/no-owner rows, widths, 100%/130% and ordinary,
pinned, held-context, coordinator and ghost projections. It asserts no stale
stage semantics, unchanged 74px height, no empty strip and the distinct ordinary
pill/stage trailing anchors. Agent-link tests retain stale/historical coordinator
and captured identity refusals. GitHub stage facts stay null without a label;
this is not an assignment or implementation-phase detector. Stage-only aliases,
agent names and findings cannot leak through label-strip/metadata hover. Mixed
stage strips put unrelated-label hints on existing unrelated pills only, not the
shared strip or metadata parent; hidden-item summaries use a surviving left-run
item. The stage has no tooltip-bearing ancestor. Regressions check the 390px
coordinator case, narrow rows, ghosts and 100%/130%, with unchanged probes and
unrelated clipped-label/title recovery.

Opt-in `tests/features/pr-stage-native.mjs --run --pointer --output <outside> --zoom 1|1.3`
verifies the supplied App 0.1.18 archive and executable checksum, then mounts the
production ordinary/pinned/coordinator row renderers and role resolvers against
synthetic ship/fix/review identities. It captures assigned initial Build, assigned planning-owner Build,
Build 2/Build 3, Review, Approved and unavailable controls. PID-bound native pointer
messages hover checked stage hit targets, capture after the hover delay and exercise
real click handlers with intercepted focus/browser actions; no live agent or terminal
input is used. The mixed-strip phase limits rows to 390 logical pixels and compares
hovering Review with hovering its clipped/omitted unrelated labels, in ordinary and
coordinator views. It restores the pointer and stops its isolated app/Core in finally,
then shared `temporaryMod` disposal removes exactly the claimed mod/data paths,
including partial setup failures. `cleanup.json` records and asserts that removal.

For label-only stage proof use `HERDR_APP_BIN=<verified-exe> node tests/features/pr-stage-native.mjs --run --no-label --zoom 1 --output <outside>`
and repeat at `--zoom 1.3`, with and without `--baseline <before-revision>`.
Identical synthetic rows include the person's PR #166 no-label/live-owner case,
each assigned stage, ordinary-only labels, no labels/no agent and invalid-colour
assigned Build. Ordinary, pinned and next-label-bearing-refresh phases show no
invented chip after the fix and the real ochre Build after assignment. Receipts
assert the before/after stage projections in ordinary/coordinator views and
confirm app/Core shutdown; screenshots remain synthetic proof, not a live desktop
update or live GitHub label mutation. The exact generated native fixture contract
covers these inputs without starting an app.
The temporary-mod entrypoint guard counts 29 adopters, including the sidebar
loading proof helper. That helper claims `custom-proof-note` before copying the
Settings reference and disposes its mod/data only after the asynchronous App/Core
run stops, including callback or setup failure. `temporary-mod.test.mjs` exercises
those paths, existing-mod refusal and preservation of unrelated installed fixtures;
the guard still covers every mod-copy/facade caller rather than exempting the helper.
Pixel proof is separate from the existing synthetic pin-motion controller matrix;
this fixture does not claim live-agent navigation or motion acceptance.

The same `pr-agent-links` fixture now prints `REASON_MATRIX` for 80 combinations:
ordinary/coordinator, Open/Closed, row/ghost, local/pc2, and ship/fix matched by
PR or branch plus PR-linked reviewers. Ended and disconnected reasons survive
live-cache pruning and historical/stale coordinator membership. Reconnection
without verification stays disabled; a fresh binding restores the plain stage.
It also checks Approved's agent-free action and legacy robot absence/restoration.

`PIN_MATRIX` covers 96 real-controller navigation sequences: Build/Review,
chip/robot, ordinary/coordinator, Open/Closed, local/remote destinations and
100%/130% zoom, including ordinary lists with and without a prior pin. Each
acknowledges a different space/worktree through the production refresh path,
checks immediate focus, waits for destination PR selection, drives the native
320ms overlay phases, and asserts final pin settlement without another focus.
Coordinator lists hand off a bounded inert source snapshot, not a permanent pin.
`tests/pin-swap.test.mjs` exercises both initial pin states, intermediate rows,
scroll/zoom, one-shot timing and coordinator arrival, including context/tab,
wrong selection/PR, scroll and three-second timeout cancellation. The entry
point for initially unpinned lists remains `PinSwap.start()`; no second animator
is introduced. These are fixture transitions, not live native paint proof.

## Git PR label facts

Pull facts, pagination, fleet and webhook fixtures cover assigned label names/colours
in both GraphQL connection and targeted gh array results, including exact emoji names,
empty/null labels and malformed-colour fallback. Labeled/unlabeled events refresh
loaded Open/Closed pages and older active or coordinator PRs using the existing reads;
bursts coalesce and stale contexts cannot repopulate labels. These use synthetic
GitHub data, not real label mutations, credentials or relay deployments.

`tests/git-row-labels.test.mjs` loads the real shared row and facts with synthetic
host/elements. It covers ordinary/coordinator Open/Closed/merged and ghost rows,
Owner removal, tasks/checks/labels ordering with missing groups, exact emoji names,
light/dark/fallback colours, bounded strip/pill sizes, truncation and full-name
individual/strip/metadata tooltips. Colour cases replace the former solid-fill assertions:
18 independent samples cover green, amber, purple, red, blue, yellow, black/near-black,
white/near-white and both sides of the label lightness/border thresholds. The expected
HSL results were derived with Python colorsys and the three reference hues cross-checked
against Primer CSS in Chrome; no test computes its oracle using the production helper.
RGB conversion allows one byte of rounding; alpha bytes are exact (18% becomes `2e`,
30% becomes `4d`). The real row runs through dark → light → dark palettes at each zoom,
state and ordinary/coordinator/ghost combination. Border plus padding preserves the
original 5px content inset and 18px outer height; neutral fallback retains exact names.

`src/plugins/git/mod/label-colors.js` adapts the MIT-licensed
[Primer IssueLabelToken CSS](https://github.com/primer/react/blob/2128032dca65a1bd565fe382c2e91c638c6473a4/packages/react/src/Token/IssueLabelToken.module.css)
and its [rounded HSL inputs](https://github.com/primer/react/blob/2128032dca65a1bd565fe382c2e91c638c6473a4/packages/react/src/Token/IssueLabelToken.tsx),
with attribution preserved in the helper. Perceived lightness is the weighted encoded
RGB sum divided by 255, not gamma-corrected WCAG luminance. Dark text adds
`(0.6 - perceived) * 100 * clamp(1 / (0.6 - perceived), 0, 1)` to rounded HSL lightness;
background/border alpha are 0.18/0.3. Light text switches at 0.453; the border uses
HSL lightness minus 25 with alpha `clamp((perceived - 0.96) * 100, 0, 1)`.
Effective panel backgrounds below weighted RGB lightness 0.5 use dark rules, others
use light; unavailable/invalid backgrounds default dark. This classification and
invalid label colours are covered separately from the upstream formula.

The same fixture checks 3px muted round separators with a one-logical-pixel downward
paint offset to centre on adjacent lowercase x-height, and equal 6px gaps in bylines
and between left-status groups, never before the right-anchored label group. Zoom
cases from 75% to 200%, including 130%, retain that offset; comparison with the
line-box-centred separator tree protects neighbouring text, icons, pills and row
geometry. Independently measured native ink on both lower lines selected the same
1px offset: zero screenshot-pixel error at 130% and 0.5px at 100% on the measured
1.5x display scale. The geometry suite rejects both zero and the former 1.5px dot
offsets on each line and retains the one-logical-pixel downward paint offset for every
task-progress and checks-state icon, including ordinary/coordinator and ghost rows. Missing-group combinations have no leading/trailing
or orphan painted dots; only present groups and separators occupy horizontal space.
The status line itself remains mounted at 18px even when empty.
Pagination/fleet fixtures also assert labels
in actual pinned/scrolling and coordinator render paths; existing menu and pin-swap
fixtures protect captured URLs, callbacks and measured motion. These prove render-tree
constraints, not GPUI pixel layout, tooltip hit-testing or native animation appearance.
No deployment or live label mutation is performed.

## Informative Git row tooltips

`tests/git-row-tooltips.test.mjs` settles ordinary/coordinator live/ghost rows at
75–200% zoom, including 100%/130%. Complete visible number, author, task, check,
review and label wording has no repeat-only item or parent tooltip. Compact,
clipped and omitted values remain recoverable. Exact UTC timestamps, failing or
pending check names and known agent identities add facts without hover reads.
Titles keep native truncation, inherited font and full-title hover unchanged;
same-ID edits at 200px also run with changed-size-only callbacks.

The tooltip layer reuses `RowPresentations.layout` and main's existing intrinsic
measurements. It adds no measurement, width cache, scheduler or native element.
Cached time/check tooltip facts invalidate with timestamps and check details.
Main's dot/icon geometry, mounted reveal/caps, native scrolling, fades, anchors,
quiet rate refusals and batched reads stay intact.

| Item | Tooltip policy |
| --- | --- |
| Title | Unchanged complete-title hover, whether fitting or truncated |
| Number | Full original only if hidden; normally none |
| Author | Full login when clipped |
| Time | Full compact/clipped wording, or known exact UTC timestamp |
| Tasks | Full progress phrase when compact/clipped |
| Checks | Known failing/pending job names; no count-only repeat |
| Label pills/group | Complete assigned names when clipped or omitted; no per-pill probe |
| Review | Full clipped/hidden decision, including surviving metadata recovery |
| State/robot | Unstated state/conflict or known agent name, without changed action authority |
| Combined strips/row | Only hidden/omitted values; no summary repeating visible items |

`tests/git-row-render-budget.test.mjs` compares the actual ordinary renderer and
coordinator renderer after full reveal with frozen main `f3fe341` counts. At
30/60 rows every requested row mounts; 100/200 coordinator inventories retain
main's 60-row/100-item cap. Both tabs and 100%/130% are covered. Element and probe
counts must equal main, with at most two additional decoration operations per row;
negative controls add a subtree/probe and must fail. This complements, rather than
replaces, the existing reveal/cap/scroll budget fixtures.

`tools/measure-git-row-budget.mjs --run` compares fresh native main/current checks
at 30/60 fully mounted ordinary/coordinator rows, five paired cold samples each,
using the same #56 reveal model and unchanged production caps. Main's renderer
and pure presentation helper are substituted together. Every sample completes and
each paired sample and median must stay within main +2ms. These are build-only
JS/native-element timings, not GPU paint or real input latency. The disposable
checker never contacts the live app/Core; see GIT-RENDER-BUDGET.md for results.

`tests/git-repository-counts.test.mjs` checks the actual aggregate/header renderer
for full-inventory 1/10/100 counts in both tabs and fold states, including unrevealed
rows. Git and Agents headers use the same centred 24px count/disclosure columns
and shared adjacent-tool gap. The Agents column suite additionally protects
unchanged non-header time/status geometry.

## Global Git repository disclosure

`node --experimental-vm-modules tests/git-header-disclosure.test.mjs` checks the
versioned local disclosure policy with fake localStorage: legacy fold migration,
initial expanded default, canonical individual exceptions, bulk reset including
hidden/unseen repositories, malformed/unknown versions, storage refusal, retained
writers and restart. It also drives the actual ordinary/coordinator button and
chevron callbacks with synthetic PRs, proving Enter/Space behavior, unchanged
pins/counts/cursors, fold-selection epochs, incompatible motion cancellation,
coordinator reveal/caps, headerless failures and cold feedback. Retained/recreated
views and disable/re-enable adopt saved disclosure before target content paints.
At 100%/130% and 280/390/480px, the geometry fixture checks one right-aligned 24px
control in the unchanged 40px strip with existing 8px tab-label padding and no
count badges, repeat tooltip or extra messages. There is no real transport,
installed preference read, worker navigation or live app interaction. These are
deterministic render-tree/geometry assertions, not native pixel or hit-test proof.
Existing Closed-fold, section-reveal, entry-cache, safety-paging, label-only-tab
and loading-line fixtures guard their respective unchanged contracts. The older
hand-linked menu, pinned-refresh and sidebar-refresh VMs load the real disclosure
helper through `git-scroll-modules.mjs`. Pinned refresh checks the finite native
line entrance/exit lifecycle rather than the retired instantaneous-line contract.
The mounted-row budget accounts separately for exactly three fixed disclosure
chrome elements (spacer/button/SVG), 29 subtree builder operations and two strip
attachment calls. These costs stay constant across row counts, tabs and zoom.
The frozen row/probe baseline and two-decoration-operations-per-row ceiling are
unchanged; mutation checks reject extra row/chrome/probe subtrees and additional
row or chrome builder operations.

Use `delivery openspec validate <change> --type change --strict --no-interactive`
for the workflow-pinned validator, rather than a potentially older global CLI;
strict CI also checks the length of modified requirement paragraphs.

## Closed-section fold exploration

`node --experimental-vm-modules tests/git-closed-folds.test.mjs` exercises the
actual coordinator fold handlers, reveal and scroll projection for 41, 60, 100
and 200 known Closed PRs at 100%/130%. Each case runs 60 fold/reveal/scroll
transitions with scoped notices, unchanged totals and no reads. It passes on the
pre-change source: **it does not reproduce or fix the reported native interruption**.

Opt-in `tests/features/interface-native.mjs --run --output <outside-checkout-dir>`
uses a supplied `HERDR_APP_BIN`, isolated app/Core session and synthetic facts.
It drives the exact production fold callback outside render, captures native
frames/status and stops its own session. It is not a mouse-hit-test or real-agent
proof. The 41-item pre-change App 0.1.18 run at 130% completed 20 fold callbacks
without native errors (0–13 ms JS/native tree construction); no cause for the
reported `interrupted` banner was established. Native deadlines and error handling
are unchanged. The combined `--spaces` fixture mounts actual Spaces, Agents and
Git together at 100%/130%, and captures counted headers, expanded/folded child
spaces, compact badges, production drag preview and acknowledged fake-model paired
reorder, panel Loading/failure and same-home stale return. It drives production
callbacks/domain APIs with synthetic events rather than pointer/key injection;
remote identity and keyboard-selection guards are deterministic fixtures, not a
live SSH or OS input claim. The final 41-item native runs had no errors and built
in 0–14 ms; timings exclude later layout/paint. The four-row failure fixture makes
the scoped notice visible without needing to scroll; long-list anchor retention
may correctly keep a newly inserted notice above the current viewport. Downloaded proof executables must match the official release
archive checksum; never install them or alter PATH.

## Coordinator render error diagnostics

`node --experimental-vm-modules tests/git-panel-errors.test.mjs` exercises the
packaged controller, aggregate reader, real notices and UI with 100 Closed rows
across two repositories, a history read notice, merged/closed-unmerged states and
live/historical agent variants. A 20,000-builder-operation / 8,000-element mounted
batch ceiling accompanies the measured 60-PR/100-item cap; every row is reachable,
even a 100-label PR builds fewer than 125 elements, and reveal/batch changes add no inventory reads. Distinct-string probes,
cache reuse across pages, zoom invalidation and stale measurement refusal have
regressions. The disposable native 30/60/100/200-row measurements and their exact scope
are recorded in [GIT-RENDER-BUDGET.md](GIT-RENDER-BUDGET.md). It uses inline spawn and render-side-effect guards.
A synchronous notice transport failure previously reached fallback `notify` during
render; yielding before request work fixes that proven path (present since import
PR #1). This is **not** a reproduction of the screenshot's native `interrupted`
error, and no introducing merged change for that error has been established.

Herdr 0.1.17/0.1.18's unchanged QuickJS sandbox has a 50 ms render/layout deadline and an
uncatchable interrupt. Node fixture timing is not evidence of native budget safety.
Caught render errors now log `[custom-changes] render failed` with exact error,
stack and innermost row/section/notice component, then rethrow so native last-frame
fallback remains. An uncatchable abort can leave an in-memory component marker:
the next render logs `previous render did not complete` with that component. Its
message explicitly defers the exact native error to the host banner/log; it does
not invent an exception or claim that the prior frame timed out. If no later
render occurs, JS cannot emit that next-attempt diagnostic. No live app is changed
or restarted by this fixture.

## Git repository routing and access refusals

`node --experimental-vm-modules tests/git-repository-routing.test.mjs` executes the
actual per-child environment script with synthetic process/CLI IO. Panel API and
GraphQL reads use `GH_REPO=owner/name` only in that child; the public host exec API
has no environment option and `gh api` does not accept `-R`. The fixture covers
absent, empty and wrong ambient GH_REPO, unrelated cwd, remote options, explicit
token/host preservation, invalid repository rejection and validated account output.
PR reads keep their explicit `--repo` flag. Root discovery before a repository is
known remains cwd-based. No global login or process environment is changed.

Authoritative targeted task-PR missing-resource/HTTP 404 replies are silent,
including unfinished tasks, with **no** login-problem wording or account lookup.
Uncertain repository resolution retains its scoped not-found error. Real permission/auth
refusals share one bounded `gh api user --jq .login` diagnostic per repository in
the current refresh, using the same routing/credential rather than the global
active account. Notices name the effective account or explicitly `(unknown)`;
the cohort cache is discarded afterward and the next refresh re-verifies it.
No token is returned to UI JS, put in argv, logged or shared. The ordinary reader
captures its original repository and checks request freshness before diagnosis,
not only before publication. Pagination regressions cover disabled/hidden Git,
changed folder/machine and replaced or mutated repository responses (404 and 403).

The reported crew history notice was reproduced read-only for recorded PRs #36,
#37 and #38: the explicitly targeted reads return `Could not resolve to a
PullRequest` as timurproko, while crew #1–#9 and herdr-app #41/#43 succeed. The
old red history notice described those missing records; confirmed task-PR absence
now contributes nothing to the interface and is diagnosed once per identity in the
customization log. This does not establish a wrapper defect and no record, account
or MyConfigs file is changed.
Local native exec defaults to user home and inherits the desktop environment.
The Core reproduction matched the documented command/cwd and had GH_REPO/GH_HOST
unset and no explicit tokens, but it cannot prove the already-running desktop's
inherited environment. Existing pagination, full-panel and read-notice fixtures
also cover the scoped notice and preserve healthy rows/history eligibility.

### Environment carrier process and latency budget

Read-only user-home/Core measurements on this Windows installation: bare Node
startup median **36.8 ms** (9 samples); paired `gh --version` runs add median
**49.6 ms** (9 pairs), and paired `gh api user` runs add median **45.8 ms**
(5 pairs). Network variance means the API difference is not a precise startup
estimate. The extra process is therefore not treated as free.

A normal coordinator refresh with two repositories launches **zero extra Node
carriers** for targeted PR reads: `gh pr view --repo` is direct. The reported
three missing history items formerly caused three Node + three identity-gh reads;
they now cause none. Real permission refusals reuse a diagnostic across the whole
refresh: at most **two Node carriers + two identity-gh calls** for two repositories,
regardless of how many PRs fail. These counts exclude existing setup/enrollment
workers and the gh wrapper's own unchanged internal processes. The safety reader uses the same repository-scoped transport: one carrier per
thin state/summary batch (up to 40 PRs), with full-context batches (up to 20)
only for changed heads/summaries, never a carrier per row. Coordinator safety
selection follows the revealed unfolded mounted batch, including offscreen rows,
while unrevealed history stays in inventory without widening its safety reads.

Ordinary list and webhook-page reads now include both totals in the same GraphQL
snapshot, avoiding the count-only carrier/gh call. Three real paired crew
list/count reads measured **2966→2383 ms, 2398→1977 ms, 2360→1751 ms**, reducing
two Node carriers to one (421–609 ms saved in these samples). This measures the
transport only, not native UI timing. `git-repository-routing` asserts two identity
children for twelve permission failures over two repositories, zero for missing
items and fresh diagnoses on the next refresh. Pagination asserts a complete
page applies both counts with one API request; partial responses retain fallback.

## Pending Git checks fallback

`tests/git-checks-fallback.test.mjs` drives the actual ordinary/coordinator snapshot,
repository-batched reader and scheduler with fake clocks and GitHub transport. It
covers pending 3/10 to 11/11 settlement with continued open-state reads, preserved render values
while in flight, hidden/offline cancellation, native remote `machines()` layout
readiness without an `hc` state field (and refusal for loading/missing/unrelated
layouts), failure retention and 90/180-second
backoff, the 15-minute rate-limit floor, 120-second enrolled safety reads, existing-queue
contention, authoritative empty rollups and late hidden/replaced-context replies.
The 120-row ordinary expanded-list case uses three thin state/summary chunks and,
only on changed heads/summaries, six 20-PR detail chunks. The same-sized coordinator
inventory reads its full 60-row revealed batch in two thin and three detail chunks,
including offscreen rows, and preserves unrevealed facts. They actually launch a
harmless Node child with generated arguments, retain all rows on a failed second
chunk, then retry successfully and continue while Open. Five- and thirty-row
steady cycles require exactly one thin request with no per-context list; changed
head/summary cases fetch only that row's contexts. Held probes refuse a competing
cycle. Secondary failures with positive hourly quota retain values and honor a
30-minute Retry-After; ordinary quota headers cannot misclassify auth failures.
`tests/git-checks-order.test.mjs` injects newer publications while replies are held
and asserts the single epoch/generation guard is wired into list, related/older,
event, fallback and aggregate paths. Pagination also covers selecting an older PR
during a held webhook snapshot (no competing read), an older lookup before a failed
replacement (no stranded key/pin), and bounded retry after a failed lookup.
Pagination and fleet fixtures also assert complete pending/success/failure and
rerun counts through in-flight event follow-ups. These do not measure live GitHub
latency, enroll hooks or use native UI/credentials.

`tests/git-state-refresh.test.mjs` drives the actual ordinary/coordinator readers
with fake GitHub state and held replies for merge, close, reopen and draft
conversion through event and safety paths. It checks both totals, current state
wording, completion timestamps, history without a robot, unchanged labels/tasks/
review, unaffected order and no clear-to-empty intermediate frame. Pagination
also covers a merge at the eleven-row/two-page boundary: the original depth and
cursor repair survive removal, the unopened destination stays lazy, and its older
merged pin appears once when loaded. These are packaged synthetic fixtures, not
live delivery or native pixel evidence.

`tests/git-safety-paging.test.mjs` composes the real coordinator mounted renderer,
aggregate, safety scheduler and repository-scoped carrier. A 25-Open/5-Closed,
two-repository inventory exercises offscreen revealed selection, merge/close tab
totals, unrevealed/fold exclusion, stable viewport-only scrolling, stale in-flight
replies after reveal/fold/tab/home changes and both 45/120s cadences. Scroll events themselves start no reads. Existing fallback/state tests also assert GH_REPO on every probe/detail
API invocation. Pagination distinguishes its selected-state filter from the new
combined totals fields, applies both totals on append and retains cursor-depth
repair. The 100-row render operation budget remains separately enforced.

## Label-only Git tabs

`tests/git-count-badges.test.mjs` renders actual ordinary/coordinator chrome with
unknown, zero, cached subset and authoritative internal totals. It requires only
Open/Closed labels and accessible names, no badge subtree or reserved slot, no
count tooltip, symmetric 8px label padding, stable geometry and real tab callbacks.
The 1,920 complete-panel comparisons cover both selected states at 280–480px and
75–200% zoom including 130%. Repository-count and entry regressions independently
retain scoped totals, folding and remaining-row pin counts. These are synthetic
boxes, not native pixels; the opt-in Git loading fixture supplies native screenshots.

## Stable Git row geometry

The layout model memoizes natural subtree sizes by node and effective font/line
height within a single layout call only. It never reuses geometry across native
callbacks, tree mutations, widths or zooms. `tests/git-row-geometry-cache.test.mjs`
compares every box, natural width and text receipt against the same uncached
algorithm, including aliased subtrees under different styles and real row modes.
This removes redundant traversal without reducing the existing geometry matrix
or raising its 180-second hosted timeout.

`node --experimental-vm-modules tests/git-row-geometry.test.mjs` resolves the actual
shared row trees using a deterministic flex/absolute layout model with real `U`
metrics and content-dependent text widths. It dispatches the actual native-size
callbacks after layout (including clipped invisible natural-width probes), rerenders
until changed-only measurements converge, and excludes invisible probe text from
paint assertions. At 280/320/360/390/480 logical-pixel widths and 75/100/125/130/150/200%
zoom, 56,700 comparisons protect title right edges, state/robot and whole-line
boxes, line heights, 74px row heights and following-row positions across ordinary,
pinned, scrolling, coordinator and ghost paths in Open/Closed/merged states.
Optional agent transitions, untouched/partial/done and multi-digit tasks/checks,
pending/success/failure icons, absent/long/multiple labels, review decisions and
missing authors preserve those vertical/title boxes, not obsolete horizontal cell
reservations. Separate assertions require natural left-group widths, constant 6px
gaps beside 3px dots, absent-group removal and unchanged byline flow. Assigned
labels instead share the outer robot-control/content right edge, with spare space
before them and no joining dot. Cross-row Review/Rework/Approved cases compare
actual pill edges across task progress and missing/one-/two-/three-digit checks,
including 130% zoom. Both group and trailing-pill edges remain anchored when a
multi-label strip clips. Mutation tests reject left-aligned pills and a restored
joining dot. Separate review-decision text yields before label words after task
compaction; checks and compact fractions remain complete.
Full probe widths independently determine when the complete line fits: every fitting
value must remain full and unshortened. Screenshot-shaped 390px cases retain both
2 tasks done and opened 4 hours ago at every zoom. Exact fit thresholds assert
whole task fractions or compact times appear only on overflow and before label or
author clipping. Empty robot slots remain inert and ghost robots cannot navigate.
Removing the title reservation, stretching a group or restoring a fixed task budget
must fail the corresponding oracle.
The model preserves inherited line-height tokens and resolves numbers as effective
font-size multipliers, while `px` strings remain absolute lengths; numeric `size`
remains pixels. Independent oracles cover 20 × 13 = 260px and 18 × 11 = 198px,
child font-size changes, fractional multipliers, explicit pixel strings and zoom.
Every loaded row's measured text line must fit its containing title/byline/metadata
cell, not merely retain a stable outer box. Sixty mutation cases reintroduce each
numeric line-height defect in ordinary/coordinator live/ghost rows at every zoom
and require that containment check to fail. The production rows use `20px`/`18px`
strings explicitly. This closes the earlier fixture blind spot that treated all
line heights as pixels and missed invisible/clipped text inside stable cells.
Existing label-colour/tooltip, PR-action and pin-motion regressions remain intact.
Horizontal assertions also compare the full natural count width against every
ancestor, reject any check truncation, and cover one/two-digit totals through
99/99 in success/failure/pending states, plus the existing 101-check case. A tiny
checks-width mutation must fail even with stable outer boxes. Whole task/time
shortening replaces mid-word clipping only when necessary; metadata/pill text never
uses ellipsis-only values. These are synthetic resolved-box comparisons, not native
GPUI pixels or visual interaction evidence; no app, session, credential or deployment
is used.

The same fixture checks natural Open/Closed label widths and symmetric padding with no badge reservations.
`tests/git-location.test.mjs` now samples actual rendered row identities through
pending/rejected/timed-out/signaled/abnormal/permission-denied/empty root replies,
checks root/repository/count/page and native pin-size retention, then verifies
successful recovery and explicit non-repository clearing. Root reads yield out of
render even with inline spawn. `tests/pulls-pagination.test.mjs` samples manual
and staged webhook refreshes, including a targeted older active PR after page-one
replacement and a failed reread; the pin stays mounted until its facts are ready.
Synchronous transport throws cannot notify or allocate focus during render.
`tests/fleet-git.test.mjs` renders with inline-spawn guards during deferred same-home
refresh, partial PR failure and reconnect recovery, preserving prior rows/counts
until their individual replacements arrive. It also exercises real off/on
invalidation with slow/failed first reads: enabled verification never renders
Not a git repository and old inventory never returns across off/on. It covers a
negative completing before any Git render followed by off/on (Loading then only
fresh rows), and a previous owner's negative followed by a changed labelled owner
with a pending read (Loading, not ordinary Git). Existing same-context Stale
retention is unchanged; no additional presentation cache exists. Cold waiting
uses the actual standard panelMessage Loading bulb, with no Verifying header;
leaving a cold waiting context without any cache is covered too.

`tests/git-right-edge.test.mjs` additionally compares complete ordinary and
coordinator Git render trees (including the panel border, pinned/list padding and
motion overlays) against the actual Spaces chrome, sidebar scroll and Crew-tagged
row renderers. Across 280/320/360/390/480px and 75/100/125/130/150/200% zoom,
1,440 row comparisons require robot slots, header chevron slots and actual label
pills to share the actual Spaces Crew pill's inset from its own row highlight,
not its sidebar edge: 8px row padding minus the final pill's 5px negative margin
leaves 3px. Both actual Spaces rows supply the oracle. Separate assertions retain
Spaces' 8px sidebar-to-highlight inset and Git's 5px panel-to-highlight inset;
Git's controls now end 8px from its panel versus Spaces' unchanged 11px.
Renderer measurements at 100% / 130% zoom give Spaces highlight-to-pill gaps of
3px / 3.9px, unchanged, and Git highlight-to-robot-hover-box/pill gaps changing
from 6px / 7.8px to 3px / 3.9px. Neither row highlight moves. Negative Spaces
pill margins have an independent geometry oracle. Robot/chevron glyph centres align despite their
16px/14px SVG sizes; 24px hit targets, inert missing-agent reservations, fixed
line positions and 74px rows remain. Expanded/folded header slots stay aligned.
Mutations restoring 6px row/header insets, shrinking the chevron slot or adding
an unaccounted border fail; the latter is checked against the highlight-to-panel
inset because a row-relative-only oracle cannot detect a shifted highlight.
Title truncation boundaries stay identical with and without an agent.
Existing row/fold/menu fixtures retain callbacks and tooltip coverage. Another
9,740 comparisons exercise the actual mounted-scroll renderer with 25 PRs,
stable native list IDs and warm distinct-string measurements in both tabs across
the same width/zoom matrix. The extended 100-row panel regression scrolls to reveal
every row across measured capped batches while enforcing per-row/mounted-batch ceilings. These are synthetic
resolved-box checks, not live GPUI pixel or deployment evidence.

## Mounted Git scroll fixtures

`tests/git-measurement-lifecycle.test.mjs` models native size-change-only events
with a retained element-ID/dimension cache, not unconditional layout callbacks.
It covers equal-height wrapped-notice replacement, ordinary tab/context changes,
live ordinary/coordinator zoom with an unchanged physical viewport, coordinator
home-away-home, recreated header caches and pin body/reveal lifetimes. Its `anchor`
cases cover equal-height 30-row refreshes in the middle and at the end through a
yielded anchor correction, with both native size callbacks suppressed and exactly
one repaint requested even when both fades remain unchanged. `tests/scroll-metrics.test.mjs` separately checks the pure
geometry projection, getter-only fields and atomic notifications across 240 cases.
See the
[measurement audit](GIT-RENDER-BUDGET.md#measurement-lifetime-audit) for the full
cache ownership inventory and unchanged paths checked.

`tests/git-section-reveal.test.mjs` checks the actual rendered-section invariant
after every reveal and state transition, including the tenth-item header boundary,
headerless notice-only sections (including 140 settled failures across the 100-item
cap and saved folds), tab moves, history expiry, missing rows, notice resolution,
folds, refreshes and 200-row capped batch cycles. The same invariant wraps every
real renderer frame in `fleet-read-notices`, including authoritative 404s and
mixed failure/recovery transitions. Intentionally folded eligible headers are
exempt; every unfolded header must have a row or visible notice beneath it.

`tests/git-scroll-window.test.mjs` now checks the mounted prefix, ten-item reveal,
60-PR/100-item cap, 200-row reachability, cycling Show more, insertion anchors,
folds and notice-height updates. `tests/git-row-presentation.test.mjs` checks pure
memoisation/invalidation and fresh native callbacks. `tests/git-native-scroll.test.mjs`
changes only the actual native-handle model for thumb/track/keyboard movements,
without fake content/frame events. It checks truthful render-time fades, next-event
reveal, finite post-layout underflow fill and accepted middle/end anchor repaints.
`tests/git-scroll-anchor.test.mjs` exercises yielded native scroll-handle requests,
retired-handle release and obsolete-scope refusal without render effects.
`tests/git-scroll-fades.test.mjs` checks both views at 75/100/130/200% zoom using
actual shared `SidebarScrollState` and passive `topFade`/`bottomFade`: start, middle,
end, fitting content, scrollbar motion, resize and folds, plus byte-identical shared
packaging. `tools/measure-git-render.mjs` records five disposable native render-build
samples for complete 30/60/100/200 mounted trees, deliberately bypassing the runtime
cap; warm mode warms only pure caches, never native callbacks. It records native
interruptions honestly. These are not live desktop paint/input timings or deployment evidence.

## Global Crew worker-space fixtures

`node --experimental-vm-modules tests/crew-worker-space.test.mjs` exercises the
production registry and Spaces contribution: default/off, on/off, saved intent,
restart/export/import, disabled callbacks and effect-free rendering.
`node --experimental-vm-modules tests/crew-worker-policy.test.mjs` drives the
production Crew transport and policy with **fake Crew only** for the seven cases:
on, off, capability missing, one refused home, offline then reachable, a later home
and restart persistence. These include several homes per machine, strict v1
success/refusal parsing, superseded intent serialization, committed-but-lost reply
readback, bounded catalog overflow and no disabled follow-ups. Held capability,
discovery, read, set and readback phases assert quiet progress and eventual completion;
a lost read continuation is replaced after its command lease and its late reply
cannot write. No permanent stall is reproduced in these cases. No installed Crew,
real registry, coordinator or credential is used.

`node --experimental-vm-modules tests/crew-worker-discovery.test.mjs` reproduces
completed discovery exit-2 refusals, invalid JSON, missing homes and relative
paths over 120 simulated seconds. The actual registry row must show one plain
machine-named failure, retry exactly on the existing cadence, and clear after
recovery. Healthy peers and known custom roots continue reconciling; held
in-flight discovery stays quiet. No real Crew or machine is used.

`node --experimental-vm-modules tests/crew-worker-review.test.mjs` covers both
blocking review findings through production plugin/lifecycle paths. Existing
validated display roots and status observations must join a distinct default home
with attachment off, remain pending until scoped reads, and survive display pruning.
Real successful inspection/preparation paths must feed observations without direct
test calls to the observer. Combined supersession/timeout cases hold an old setter,
change intent, return timeout at 15 seconds, publish its old value at 17 seconds,
and forbid new reads/writes/confirmation until its 18-second bound, including
plugin disable/re-enable. All six cases fail on the pre-fix implementation.

`node tests/crew-worker-command.test.mjs` checks fixed command grammar everywhere;
on Windows it also runs the actual PowerShell wrappers against a disposable fake
Node CLI, including cached capability and both modes. Targeted fleet-toggle and
fleet-refresh suites preserve the existing sidebar lifecycle and identity guards;
`workspace.settings.refresh` reuses that lifecycle, not another timer.

The opt-in `tests/features/worker-space-native.mjs --run --output <outside-checkout>
--zoom 1|1.3` requires `HERDR_APP_BIN` to name the provided verified App 0.1.18 copy.
It checks release metadata/archive SHA-256, extracted executable byte equality and
version, installs nothing, deploys only a disposable app home, and blocks all real
Crew/Core control and unrelated subprocesses. It captures off, applying, on and machine-named
refusal, completed discovery failure and recovery with the real plain Settings
row/toggle, registry and policy, using synthetic
in-memory home modes. A disposable controller invokes the production callback;
these are native-rendering proofs, not physical pointer/keyboard or live SSH proof.
Receipts include zoom, hashes, errors and desktop/Core stop acknowledgements. Every
started disposable instance is stopped in finally; no real setting is changed.

## Connected fleet fixtures

`node tests/fleet-reorder.test.mjs` covers sibling-only moves in both directions,
singletons, parent-block moves, cross-parent/machine refusals, noncontiguous native
slots, selection/index/connector projection after model recreation, delayed and
missing acknowledgements, changed membership and concurrent native ordering.
The actual Spaces caller is covered by `tests/spaces-worktree-layout.test.mjs`
(including relationship loss after capture but before another render/release,
with no independent-move fallback, plus a new detached gesture that still works)
and `tests/fleet-toggle-live.test.mjs`, including remembered-only parent movement.
`tests/features/space-order-native.mjs --run --output <outside-checkout> --zoom 1|1.3`
uses the supplied checksum-verified release for before/during/after child drags
in both directions, collapsed coordinator dragging and compact rail screenshots.
Its production drag/commit controller operates a synthetic acknowledged model,
not live terminals or real native-space persistence; receipts assert desktop/Core
shutdown. Native persistence relies on the existing public space.move contract.

`node --experimental-vm-modules tests/git-space-order.test.mjs` exercises the real
aggregate and controller section/reveal projection: canonical verified task-child
associations, current native sibling order, duplicate links, multiple children for
one repository, combined/history unmatched tails, stale/warm/recreated contexts,
machine/home/generation isolation, both tabs and stable folds/counts/PR order.
It asserts no subprocess, GitHub or native-write operation. The real Crew source's
exact task-to-child propagation is covered by `tests/fleet-project-spaces.test.mjs`.
Add `--git` to the native space-order fixture to capture both actual panels before
and after reorder in Open and Closed at both zooms; counts stay 5/5 and the saved
finished-repository fold stays closed. All membership/PR facts remain synthetic.


`tests/fleet-diagnostics.test.mjs` loads the packaged Crew provider/transport and
uses disposable supported read/CAS log IO. It distinguishes transport, timeout,
status exit, malformed status, layout/membership uncertainty, authoritative absence
and generation/identity/lease discards; checks reason/time/generation, duplicate
mod deduplication, fixed bounds and logging-failure isolation; and rejects raw
secret-bearing process output in facts/logs. Render inspection is effect-free.
The real Git fixture exercises Stale/Loading tooltip details and cold Loading
without display history, PR inventory, folder probes or worker authority.
Preference round trips explicitly exclude the diagnostic key. These are synthetic
failures, not evidence that the original recovered incident was a timeout or any
other particular cause; no live installation, settings or process is changed.

`tests/fleet-missing-pulls.test.mjs` covers silent confirmed absence for live and
historical tasks, exact repository/number cache reuse across refresh, hide/show,
context changes and panel recreation, one sanitized log line per session, mixed
found/missing rows and removal of previously loaded missing facts. A synthetic
clock checks live misses immediately before/at the five-minute recheck boundary,
shared live/history links, task completion, corrected URLs, later creation at the
same number and no duplicate pending rechecks. It also checks explicit access/auth,
network, rate-limit, timeout and uncertain repository errors remain visible and
retryable, including refusals quoting missing-resource text. Hidden, disabled,
stale, removed-link and superseded replies cannot publish absence or log it. A new
module session reads again; no persistent negative inventory or timer is introduced.
The real renderer fixture additionally checks both tabs contain no missing-task
row, notice, hint, tooltip or empty header/enrollment footer while found rows remain.
These are synthetic responses and native-element fixtures, not live desktop proof.

`tests/fleet-read-failures.test.mjs` and `tests/fleet-read-notices.test.mjs`
exercise the actual targeted-reader and panel renderer with one live draft and
three finished-task merged PRs in the same repository. They preserve Open 1 /
Closed 3, the three-read concurrency limit, GitHub timestamp bounds and last-good
facts. Fixtures cover rejected spawns, signed/unsigned Windows 0xC0000142 exits
with empty stderr, command timeouts, account/resource refusals, rate limits,
malformed responses and real DNS/connection failures. Local command failures say
**Could not read pull requests; refresh to retry**; only genuine connectivity
failures say **GitHub is unreachable**. A known Closed failure never appears in
Open; each applicable repository section gets at most one notice, including mixed
causes and partial recovery. Cold historical failures use a Closed history-load
notice without inventing state/counts. Expired history cannot leave error-only
headers. Notice-only sections remain visible without an empty state; other-tab
rows/errors cannot keep empty headers, and settled empty tabs reuse ordinary Git's
wording. Folds, unenrolled repositories and hidden/stale/disabled contexts retain
the existing read and refresh boundaries. Folder-Git pagination tests also preserve
execution result facts and healthy rows on these failures. These are synthetic
process/provider responses, not proof that the original installed-app incident was
caused by Windows load or an account switch; the real-provider four-PR diagnostic
succeeded and no original failing process result was recovered.

`tests/fleet-toggle-live.test.mjs` mounts separate Settings-page and Spaces sandboxes
with the real registry, Crew reader, sidebar lifecycle, row renderer, badge colours
and shared-state invalidation queue. Local/remote assertions cover both toggle
directions without advancing a timer or closing Settings, pending verification,
transport/negative results, enable-disable-enable with obsolete replies and sibling
switch writes. Both expanded-row chains appear immediately before their Crew pills
after verification and disappear on disable. Expanded rows, compact rails and drag
chips retain native shortcut indices, and rails/chips never render chains. Render guards reject notifications, focus allocation, IO and shared
writes. The original toggle source fails because it starts zero reads until a
later Spaces lifecycle event. Additional fake-clock cases start with the preference
already enabled: rejected/timed-out first reads recover using only the actual
Spaces 250 ms timer, with no click or unrelated interaction. They pin completion-
based 2/5/10-second backoff with a ten-second cap for every retryable reason,
no early lifecycle retries, no new timer, immediate
disable, authoritative absence, module replacement, first-frame retained display,
expired abandoned readers and obsolete completion refusal. The pre-backoff source
fails the two-second timer-only recovery assertion (2 status reads instead of 4).
The previous 15/60-second policy fails the new ten-second deadline-cap assertion;
local/remote transport failures and timeouts exercise repeated ten-second recovery.
Replacement graphs also reject persisted old-policy deadlines. Strict Git
context recovers only after witnessed verification on both machines. These fixtures
prove scheduling and rendered rows, not native pixel timing. A read-only-state/native screenshot baseline on
0.1.17 showed verification pending at one second and attachment by seven seconds
with Settings still open; it did not reproduce a hard close-only repaint freeze.

The repeated-toggle regression now covers selected coordinator/fleet, one/seven
workers, 0/1/15-second off intervals, old success/failure replies in both orders,
local/ready-remote groups, supported one-MiB status replies and a lost decoder turn.
A two-second raw-response processing deadline recovers both cold and warm readers
without finally or the old successful-attempt TTL, and resumed obsolete work cannot
overwrite recovered state. Resume-before-replacement is covered separately: after
Spaces witnesses warm verification, a withheld decoder resumes at 2100 ms without
a lifecycle tick; the next tick at 2250 ms starts both local and remote reads rather
than waiting for the old ten-second TTL. Cold verification uses the same ordering. `src/plugins/crew/base64.test.mjs` checks bounded string
calls, real-turn yield boundaries, cancellation, split UTF-8 and 4096-task validation.
`fleet-command.test.mjs` executes the actual Windows PowerShell projection against a
disposable CLI, including advertised view/legacy branches, exact stderr/exit codes,
large unused fields, old Open history and malformed-shape preservation. Pretty
legacy fixtures scale together from 5k/400 tasks to 20k/1600 and 50k/4096 lines/tasks;
whole-wrapper wall-time ratios reject superlinear collection/projection growth.
The original growing-array collector times out on this regression.

The opt-in `tests/features/fleet-toggle-native.mjs --run` creates only a disposable
app/Core session with eight inert Node terminals, selects the actual seven-tab
fleet and focuses a worker before opening packaged Settings. Synthetic Crew output
alone replaces transport. The pre-fix App 0.1.17 reproduction interrupted the old
decoder on a valid approximately 925 KiB reply and left on plus independent rows;
PR 44 recorded expired-read with attempted/current generation 2 after 45 seconds.
The fixed native matrix attaches one-MiB replies (including 4096 tasks) in
1322–1486 ms for a 750 ms command, with decoder pieces at most 24 ms and status
parse/validation at most 16 ms. A deliberately uncatchable interruption was replaced
after 2084 ms, independent of finally. This proves the reproduced watchdog mechanism,
not the original person's exact response/load. No real A1, Crew/GitHub/SSH transport
or user installation is exercised. See [full evidence and the expected separate
Crew capability](FLEET-STATUS.md).

The additional opt-in `tests/features/fleet-transport-native.mjs --run --git-preview`
uses the **real Core exec / Windows PowerShell / projection / hc Base64 / native
decoder** path, not a synthetic transport. Only its legacy Crew CLI's data is fake;
10 KiB, 400 KiB/237 tasks and one MiB/4096-task replies are pretty-printed. It records
command wall time, projected UTF-8 bytes, whole decoder turns (including setup/final
join, excluding waits), and actual Settings-on-to-display publication. Its child
PowerShell pins and guards the disposable Crew path explicitly because Core exec
constructs its own environment. A final three-second read produces the native
Custom-theme Loading screenshot with no Settings/What's New overlay covering it.
It never targets the person's app/Core session. See the measured table in
[FLEET-STATUS.md](FLEET-STATUS.md#whole-path-windows-measurement).

`tests/fleet-preferences.test.mjs` covers the actual Spaces preference and Settings
switch, explicit durable-identity clearing on disable, old/new snapshot round trips
and durable/runtime-identity exclusion in disposable
checkout artifacts. `src/plugins/crew/fleet.test.mjs` loads packaged plugin sources
with fake status/Core snapshots: exact owner/task joins, moved/conflicting/remote
identities, TTL/coalescing, order-independent binding, expiry and disable generations.
`src/plugins/crew/fleet-refresh.test.mjs` drives the real provider/registry with
fake clocks and deferred status reads. Every sampled Spaces projection and Crew
tag frame remains attached through Git/Spaces refresh, focus/unrelated topology
changes and the old expiry boundary. Adding/removing/renaming/reordering/selecting
unrelated spaces/tabs/panes on either machine does not even invalidate the pair's
fingerprint. Errors/malformed responses/timeouts preserve successful verification
age and the identity-lifetime display through long outages; retries back off while
actions expire independently. Fresh module graphs exercise first-frame cold/hot/
layout restoration, no render writes/IO, completed crash leases, corruption, remote
layout loading/pruning and explicit disablement. Persisted raw timestamps/tokens
never authorize a new runtime, and negative/expired/obsolete completions cannot
resurrect old bindings. Spaces drop fixtures refuse standalone
moves on retained unverified pairs; the real Git aggregate/relay refresh fixture
also samples actual sidebar projection across its in-flight status read.
`tests/fleet-reorder.test.mjs` exercises pure display blocks and queued public move
acknowledgements, either grabbed member, pair edges, timeout and no replay. Shared
reorder and Spaces render fixtures cover both-source dimming, a single ordinary
grabbed-row chip (`2 crew` or `1 coordinator`) with its own number/name and shared
coordinator fill from either grabbed member (including arm/return/fade), no stacked
preview or floating chain icon, and each expanded/compact row's own numbered badge
while preserving ordinary worktree order. The packaged Spaces layout regression
now compares the actual Agents branch/disclosure helpers: indented 16px numbered
child badges, 1.5px rounded connector, parent-only Crew and collapsed child count.
It covers both machine groups, truthful native indices, local fold restoration,
selection-transition disclosure, compact rail membership, unrelated child tags,
colour inheritance, previews, metadata/rename and independent cross-machine rows.
These are render-tree/geometry checks, not native hit-testing or pixels. Existing
Crew provider tests still assert its generic tag contributions; Spaces filters
only the attached child's Crew tag at presentation, with ordinary rules restored
on detach. No provider discovery or state write is added by tag rendering.
The existing colour-menu suites retain fresh-authority, Automatic, remote and
stale-target coverage; the shared right-edge suite uses the coordinator's actual
Crew pill as its reference now that attached children intentionally have none.
The packaged `tests/regression/space-colors.test.mjs` fixture covers coordinator and
fleet palette origins, selected swatches, mouse/keyboard and Automatic choices,
unchanged saved fleet colour/Automatic flags and unrelated-space preferences.
Rename/close/worktree targets remain the clicked space. Stale/changed/ambiguous,
disabled, missing, cross-machine or presentation-only unverified bindings refuse writes;
reopening a detached fleet restores independent controls. Actual detached row/rail
projections restore its own colour without copying preferences.
`tests/fleet-color-menu.test.mjs` uses separate packaged `custom-spaces` and
`custom-menu` instances with the real registry, Crew provider, menu and colour
state. Sidebar verification alone cannot authorize menu writes: opening an
attached palette starts or witnesses verification through the generic lifecycle,
yielding before shared writes or IO. The success matrix explicitly enumerates live
workers, closed tasks with a still-live terminal, a retained fleet after the last
worker exits, and a retained fleet with no tasks. Each runs locally and remotely,
from both menu origins, with mouse colour and keyboard Automatic choices, before
and after cold module restoration with persisted runtime facts or display identity
alone. Every state refuses a pre-verification click, then accepts the unchanged
binding after successful verification; retained fleets still have no live move links.
Shared in-flight witnessing/coalescing, reopening, failed/expired verification,
changed home/adoption/owner, missing members, unready/cross-machine layouts and
explicit disablement remain guarded. An empty fleet with no verified display
history stays independent instead of being inferred from names. Fleet saved colour
and Automatic flags stay untouched. No real Core or network is used.

`tests/fleet-git.test.mjs` loads the actual Git controller, aggregate source and Crew
provider through the package harness. Synthetic tasks/gh results cover coordinator
non-repo routing, recorded working/reported links, missing/new links, duplicate
cross-repository PR numbers, shared PR deduplication, scoped counts/errors, exact
worker robots, absent extra task heading/incomplete notice, repository enrollment
links, webhook burst coalescing, no membership-triggered GitHub reads, hide/show catch-up and
stale completions. It loads the real shared UI header and covers machine-style
chevron geometry, default expansion, independent repository folds, localStorage
restore after panel recreation, temporary repository absence, tab/refresh changes,
selected-tab counted expanded/collapsed headers, unchanged top-level totals while folded,
hidden/restored scoped body errors, fixed enrollment visibility, stale toggle
guards, no fold-triggered reads and no false empty state when all sections fold.
Open/Closed switches omit other-tab-only headers, restore saved folds on reappearance,
and retain unchanged totals. Enrollment fixtures keep hidden-tab repositories in
full-inventory picker order, independent of section visibility.
The merged fixture retains the real shared-relay deferred-delivery/render guards,
PR label add/remove assertions and new shared row/separators. The enrollment fixture
also feeds header available/intrinsic layout widths across 75–200% scales: fitting
names have no tooltip, overflowing names do, widening removes it, repeated callbacks
never loop notifications and old-scope measurements are ignored. The invisible
probe is clipped and absolute so no count-width placeholder or extra row remains.
Long outages retain rows/counts/folds with Stale and no robot,
read or live-consumer authority; cold controllers render standard Loading without
persisted PR inventory or folder fallback. Fresh verification restores controls.
Immediate-spawn guards reject synchronous notify, shared writes and new IO.
No fixture uses real Core, credentials, GitHub, terminals, native input or deployment.
`tests/fleet-history.test.mjs` drives the actual --all reader, Crew join, Git
controller/aggregate and UI with fake GitHub facts. It covers same-home finished
Open/Draft rows without robots, live/history duplicate precedence and one read per
PR, Core-first worker exit before the closed record (even with another live
worker preserving adoption), last-worker-exit scope continuity,
recent/old/undated/invalid/future and exact
24-hour Closed boundaries, unchanged live-task eligibility, accurate counts,
excluded empty history headers, webhook reopen/close, three-read concurrency and
stale robot refusal. It additionally drives the actual relay consumer with settled
Open-to-Merged, close, reopen and draft transitions, including a merge during a held
read, checking current totals and unaffected row order. The delivered-event case
passes on the pre-fix source; this is not proof of the screenshot's missed-event
cause or live relay delivery. Finished-task rows use the merged shared row's labels, absent
Owner badge and centred metadata separators rather than a separate historical renderer. The provider also checks source size/task bounds and rejects
another owner/home or machine. No fixture reads real task reports or GitHub.
Recorded links deliberately do not guarantee pre-report PR discovery. Native pixels,
actual drag motion and real remote execution remain unverified without separate
authorization; fixture success is not deployment evidence.

## Compact Spaces machine creation

`node --experimental-vm-modules tests/spaces-new-hover.test.mjs` covers local-only
and remote populated/empty/folded/loading/disconnected/rebuilt groups. Connected
machines each retain one plus immediately below their icon, with a 12px glyph,
28px target, dim foreground, machine-specific tooltip and explicit creation route.
Disconnected availability matches the expanded header. The global plus/header is
absent, empty groups do not duplicate creation and drag guards suppress actions.
Drag-scroll spans contain only shown space rows, excluding added plus/loading rows.
`spaces-worktree-layout.test.mjs` and `tab-arrival.test.mjs` retain badge geometry,
connected-space actions and folded-machine feedback coverage. These are targeted
synthetic tests, not live space creation.

## Single collapsed Agents group status precedence

The earlier multi-indicator approach in PR 169 was withdrawn at the person's
request. A collapsed Space/Pinned group keeps exactly one indicator with
**Needs you > Working > Done > Idle** precedence. Working beats Done, but the existing
Needs you tile still wins over both. All Done and Done+Idle remain green;
Idle-only and Idle+unknown show the same static grey dot as agent rows. Empty and
unknown-only groups stay silent. Priority and expanded headers remain indicator-free.
`agents-grouping`, `agents-dot-column` and `header-trailing-column` exercise
all 125 three-member permutations of the four states plus unknown, Pinned,
remote/merged membership, empty membership and normalized live descendants under
parent folds (including child Done-to-Idle fallback). The original single 16px slot,
4px gap, count/chevron axes and name width remain unchanged even under shared
inset/gap mutation at 100%/130%, long/narrow names and 1/10/100 counts. The tests
reject multi-slot wrappers or a second bulb. Working uses the exact shared native
1100ms opacity loop; no new timers or motion-policy changes are introduced.

## Agents group dot columns

`node --experimental-vm-modules tests/agents-grouping.test.mjs` exercises each
space/status/pinned group header as one focusable button. Label, count and chevron
clicks bubble to the row's sole toggle; native button-role Enter/Space activation
folds once without navigation, and its accessible name announces expanded/collapsed
state. A custom key handler is rejected because GPUI also dispatches the activation
click, even when key propagation is stopped. Descendants have no
separate action, focus stop, hover or pressed treatment. The passive chevron keeps
its 24px slot. `node --experimental-vm-modules tests/header-trailing-column.test.mjs`
also retains Spaces' independent square-hover fold controls and separate row
selection route at 100%/130%, with machine headers deliberately unchanged.

`node --experimental-vm-modules tests/agents-dot-column.test.mjs` resolves the real
Agents renderer and shared status helpers at 220–390px widths and 75–200% zoom,
including 130%. Mixed Working/Done/Idle states and 1/10/100 counts share a dot column;
9/10 and 99/100 transitions retain it. Expanded and folded header counts keep the
same centred 24px slot on the shared adjacent-control column; non-header time and
status rails stay unchanged. Resolving Done's horizontal
margins is essential: the regression fails on the original mixed-state renderer.
Compact Agents indices 1–12 additionally use one 10px text size at 100%/130%,
with the existing 8px/12px number slots, 2px gap and 14px status rail unchanged in
both sorting modes and 44px/76px sidebars. `spaces-worktree-layout.test.mjs` checks
actual compact Spaces badges 1/9/10/11/12: they already share a fixed 10px font and
16px centred badge; compact row placement follows the shared inner-edge axis.
Idle header/row dot attributes match exactly, including the neutral colour token,
7px size, margins, rounding and absence of an animation loop. Unknown-only headers
remain slot-free without shifting counts or chevrons. These are synthetic box
assertions, not native pixels.

The opt-in Windows command requires `HERDR_APP_BIN` pointing to the checksum-verified
0.1.18 executable and its release archive:
`node tests/features/agents-dot-native.mjs --run --zoom 1 --output <outside-checkout>`.
Repeat with `--zoom 1.3` and with `--baseline d4f46729ddc90aa2f91916c3e0332141cc140b55`
for the preceding renderer without the Idle fallback. Current GroupDisclosure seeding folds the actual
production groups. Production Spaces remains above Agents, with synthetic local/pc2
membership, Pinned, Working+Done, repeated single states, three states, a single
Idle agent and an unknown-only group, long names, explicit All Done and Done+Idle
groups, live normalized nested children
and expanded neighbors. A separate nested-working phase acknowledges the blocked
child, exposing its remaining live Working descendant as a single blue header bulb. No real terminals,
credentials, live SSH or installed-home preferences are used.

Historical PR 169 proof (before the Idle fallback): four paired runs passed at
100%/130%. Native observed count/chevron centres remain
220/248 at 100% and 286.5/322.5 at 130% (host raster rounding), matching Spaces' plus and
disclosure columns. Both baseline and current keep one 16px status slot and 4px gap (raster-rounded
21px/5px at 130%). Working+Done changes from one green bulb to one pulsing blue
bulb. Pixel comparisons of All Done, Done+Idle, single Done, Needs you-only and
Needs you mixtures, Idle-only, the long-name row, expanded headers, Spaces machine
rows and its child count have zero changed pixels at both zooms. In particular,
the original name width/truncation is restored; nothing grows left. Three Working
blue-channel samples vary 243/93/202 at 100% and 91/238/119 at 130%, observing the
native pulse; deterministic tests assert its unchanged 1100ms loop. The OS reduced-motion setting was not toggled: delegation to
the unchanged shared bulb/motion path is covered, not a separate native accessibility
acceptance claim. Screenshots, native bounds, hashes, pulse samples and App/Core
shutdown receipts stay outside the checkout; every disposable process was stopped.
The personal app, installed customizations and preferences remain untouched.

Idle-fallback proof: current and parent-baseline disposable runs passed at both
100% and 130%. The single Idle agent now has one grey dot; three separated native
frames retain exactly RGB 163/163/163 (the shared `dim` token). Done+Idle stays
RGB 53/194/100 green. Working blue samples vary across the same frames, retaining
its existing native pulse. Unknown-only and expanded headers stay dot-free.
Idle's single status slot measures 16px at 100% and raster-rounded 21px at 130%;
count/chevron bounds match the parent baseline exactly at both zooms. All four
App/Core shutdown receipts report stopped. Proof stays in the crew task folder,
not the checkout; reduced-motion settings and the personal desktop were not changed.

## Tab-move compatibility and menu regressions

`node tests/tab-move.test.mjs` builds only customization output and uses a synthetic
Core. It covers reviewed and unknown newer App/Core releases, local routing and
remote targets, minimum-version/generation/method/identity refusals, opaque
payload preservation, CAS conflicts, failed document persistence and uncertain
replies. Label-unavailable cases both before and after in-memory application must
remain partial success with explicit repair and no layout rollback.

`node --experimental-vm-modules tests/tab-move-ui.test.mjs` connects real menu,
bridge and worker preflight through synthetic RPC. Newer unreviewed App/Core
versions expose destinations and hand off captured requests; missing methods or
App preparation commands yield complete inert refusals before layout reads.
Command availability is rechecked when the mounted owner consumes the request. Render assertions cover the leading 14px muted
SVG chevron in Back's 16px slot, absent trailing glyph, retained badges and ordinary
rows, wrapping explanation text, initial height reservation, measured multiline
height/resize, 320px scrolling bound, stale measurement callbacks and Back/Left/Escape.
These are render-tree and simulated native-layout callback checks, not proof of
GPUI pixels or actual scroll gestures. No installed mod, live layout, label,
terminal or process is changed. The pinned Core review and outstanding disposable
native continuity/concurrency checks are in `TAB-MOVE-CORE-0.1.22-REVIEW.md`.

## Terminal copy-on-select controller

`node --experimental-vm-modules tests/copy-toast.test.mjs` loads the actual observer
and real selection model with synthetic host snapshots, a fake clipboard and
one-shot timers. It covers initially null/undefined/empty window facts followed by
Windows publication, simulated mouse selection and release-time clipboard updates,
custom centered terminal-font popup rendering, same-text selection inference,
eligibility changes, clearing/focus switches/close, stale callbacks, Unicode counts
and bounded failed reads. The recorded popup tree checks the original bottom-center
anchor, zero-size layout block, terminal-font fallback, white text, theme colors,
geometry and wording. Deterministic timers check the 16ms arming delay, 180ms
fade/6px slide, 2000ms hold, repeated-copy renewal, source-tab suppression and
animation cleanup, including already-queued callbacks after disable or close.
Standard notifications, clipboard writes and process launches fail the fixture.
It never accesses real clipboard contents, sends terminal input or starts processes.
This is controller/render-tree coverage, not proof of a real mouse release or native
popup pixels; explicit/repeated shortcut detection remains outside the best-effort scope.

## Exclusions (whole suites, not rewritten assertions)

| Entry | Runner | Reason |
|---|---|---|
| `tests/regression/directory.test.mjs` | Both | Executes installed hc schema and reads the user's real .bashrc; requires native/private environment. |
| `tests/file-delete.test.mjs` | Windows | Original Git-sh Darwin-backend mock returned exit 7 instead of 0 at line 77 in run 44947261103, before the real recycle-bin branch. Whole suite left unchanged; its Linux lane remains. |
| `tests/a1-api-candidate.test.mjs` | Both | Requires a separately built external A1 checkout and tsx. Normal A1 client/color tests remain included. |
| `tests/regression/test.mjs` / test:integration | Both | Installed Herdr binary, stock baseline/layout and real host files. Mock UI cases remain inside this original integration file, not extracted. Its historical theme-selection assertion is not claimed fixed or rerun. |
| tools/validate-native.mjs / test:native | Both | Native Herdr checks, even though its app home is disposable. |
| 21 scripts under tests/features/ outside new-menu | Both | Native rendering/checks, preview UI or actual click/screenshot handling. The two new-menu unit tests remain included. |
| Live smoke/inspection/Core/relay/provider/deploy/preference tools | Both | Operational effects, real services, sessions, credentials or native installation; not invoked. |

Any additional unsupported unmodified suite discovered on hosted runners is listed
here with its concrete failure, not rewritten or silently skipped. Passing hosted
checks establishes only this documented subset, not GPUI interactions, private
shell wiring, live SSH/core permissions, provider refreshes or relay hardening.

`tests/git-relay-lifecycle.test.mjs` (also included by git-webhooks) uses fake
native sockets for main-only notice filtering, one leased chrome owner, bounded
public revisions, hidden/other-repository subscribers, reconnect, missing/invalid
keys, disabled Git and close during queued startup or credential/connect promises.
`tests/update-hint-check.test.mjs` combines the real check worker and UI controller
with a disposable home and fake Git/time: deferred rate/lease hints, authoritative
availability, burst backoff, manual bypass and Git-independent polling. A running
deployment spanning the check deadline keeps worker retries at a bounded 30-second
cadence, retains one pending hint and performs one authoritative check on completion.
The fleet fixture also uses the real relay consumer and pending-CI sweep under an
immediate-spawn render guard. Ordinary/fleet notifications coalesce after a
microtask, and disabled, hidden or replaced scopes cancel pending delivery. Relay
lifecycle, update-row and update-markers fixtures guard notify/shared publication
and new I/O against synchronous render work, including the chrome broker,
update subscription, idle activation and already-mounted marker roots. Existing
update-markers now covers a real registry subscriber through chrome publication
into already-mounted Settings/footer/menu markers without Check now. These are
fixture contracts, not live delivery, pixel or installed-host evidence; they never
deploy, enroll hooks, authorize accounts or send to real agents.

## Capability coverage

- Lifecycle: checkout build; full/scoped/shell-only deployment and guarded rollback; installed shell reload/export and preference-home fixtures; ownership-report; preferences/frame-registry/frame-palette; host-facade and tab-move compatibility. Architecture verifies single-source packaging and the native boundary.
- Workspace: close-space, rename-selection, panel-state/pin, profile-workflow/Firstmate-role, new-menu, tab-move and tab-move-ui fixtures. Real native interactions remain excluded.
- Sidebar hold: `tests/panel-state.test.mjs` covers session-only storage, legacy migration, restart, stale controls and native acknowledgements. `tests/panel-context.test.mjs` joins real packaged Files/Git location adapters with independent mod graphs, coordinator scope/authority and all availability combinations. Built `dist/scripts/files-location.test.mjs` and `tests/git-location.test.mjs` exercise the unchanged panel consumers through held navigation, refresh and release races; Files also covers captured remote file actions and file-viewer origin. Review regressions additionally cover queued creation followed by later native acknowledgement and repeat-open without fixture-published routes (including lease expiry and browser recreation), remote-open into a local space followed by unpin/local-same-path open, ambiguous/unknown routes, and coordinator replacement at the same parent. `tests/panel-cold-coordinator.test.mjs` uses the actual Crew provider, registry, pin capture and aggregate to refuse provisional capture, complete initial verification and successfully pin its canonical scope. Same-scope owner/home/provider/tab/pane changes, folder-to-coordinator refusal and stale-only retention remain covered. These are fake-data tests, not live native interaction proof.
- Plugins: plugin lifecycle/UI, file viewer/recycle policy, Git/PR/CI policy and webhook mocks, Usage/Claude/account fixtures, A1 adapters and Crew fixtures. External service correctness is not inferred from mocks.

The scaffold package contract and scripts/ci-required.test.mjs also run in each lane.
`CI required` retains its exact name and fails on a failed/cancelled/missing required
dependency. Drafts skip app suites; the finalized ready head is the integration gate.
The same fixture checks `.github/workflows/review-labels.yml` against the shared
label-only caller, keeps delivery/test triggers label-free, and preserves the
required-check set in `.github/protection.json`. The separate workflow publishes
only `review-labels / Reconcile managed review labels (advisory)`, never a required
gate. Its declared Actions-policy path still needs live authorization after merge;
a declaration or local fixture pass does not prove the advisory job ran.

## Observed hosted failures

Run 44946866722 on finalized head 6f87f962 failed on both lanes: Ubuntu's original
previews suite crashed with SIGSEGV after seven passing subtests; Windows' original
Claude-refresh suite failed its real credential-file ACL-save branch with
ClaudeRefreshError(storage), whose helper suppresses the native stderr. The
required aggregator correctly failed with the matrix. Ubuntu initially excluded
that whole crashing suite; it is restored unchanged with the Node 24 runtime. Windows first retries with its native PowerShell module environment
rather than rewriting the test/helper; the precise original native error is not
claimed established from the suppressed diagnostic. It passed unchanged in run
44947261103 after the CI module-path correction.

Run 44947261103 exercised all selected entries instead of stopping at the first
failure. Ubuntu failed usage-accounts and Cloudflare prerequisites; Windows failed
those plus file-delete and file-tab-reuse. The usage helper failure was a CI wiring
defect: temporary .js CommonJS helpers inherited the checkout's ESM package type.
A temporary CommonJS package boundary restores normal OS-temp semantics without
changing the helper or test. It passed on both runners in run 44947787876. That run
passed all 119 selected Ubuntu entries, but Windows hit a further Node 20 access
violation in a different original VM suite, usage-plugin. Rather than successively
exclude otherwise portable VM tests, the hosted runtime moves to Node 24. The
previews, file-tab-reuse and Cloudflare prerequisite suites are re-enabled unchanged;
only the demonstrated Windows Git-sh fixture remains an observed suite exclusion.

## Exact selected source entries

The list below is generated from CI selection, not inferred from naming. On Node
24 the current selection is **178 Ubuntu / 177 Windows entries**, with two/three
explicit exclusions respectively. The installed directory-loader fixture now runs
on both; the preference-home and four runtime-contract suites are included. It includes scaffold/aggregator tests. Earlier Node 20 attempts selected
122/121 and then 119/119 entries while diagnosing the crashes; those temporary
Node-20-only exclusions no longer apply.

### Both runners

```text
tests/regression/claude-refresh.test.mjs
tests/regression/core-control.test.mjs
tests/regression/dialog-scroll.test.mjs
tests/regression/directory-loader.test.mjs
tests/regression/feedback-draft.test.mjs
tests/regression/feedback.test.mjs
tests/regression/file-icons.test.mjs
tests/regression/files-location.test.mjs
tests/regression/frame-palette.test.mjs
tests/regression/frame-registry.test.mjs
tests/regression/machine-add.test.mjs
tests/regression/modal-layout.test.mjs
tests/regression/palette-ui.test.mjs
tests/regression/palette.test.mjs
tests/regression/pane-folder.test.mjs
tests/regression/permission-launcher.test.mjs
tests/regression/permissions.test.mjs
tests/regression/picker-labels.test.mjs
tests/regression/preferences.test.mjs
tests/regression/preview-font.test.mjs
tests/regression/previews.test.mjs
tests/regression/profile-cache.test.mjs
tests/regression/profile-launch.test.mjs
tests/regression/profiles.test.mjs
tests/regression/pulls.test.mjs
tests/regression/readline-paste.test.mjs
tests/regression/rename-keys.test.mjs
tests/regression/shells.test.mjs
tests/regression/sidebar-scroll.test.mjs
tests/regression/sidebar-usage.test.mjs
tests/regression/space-colors.test.mjs
tests/regression/space-rename.test.mjs
tests/regression/spaces-branch.test.mjs
tests/regression/startup-frames.test.mjs
tests/regression/terminal-drag.test.mjs
tests/regression/terminal-input.test.mjs
tests/regression/terminal-spacing.test.mjs
tests/regression/terminals.test.mjs
tests/regression/usage-accounts.test.mjs
tests/regression/usage-summary.test.mjs
tests/regression/usage.test.mjs
tests/regression/workspace-labels.test.mjs
tests/regression/workspace-status.test.mjs
tests/features/new-menu/shell-switch.test.mjs
tests/features/new-menu/panel-switch.test.mjs
tests/a1-client.test.mjs
tests/a1-startup-color.test.mjs
tests/accessibility-roles.test.mjs
tests/agent-context.test.mjs
tests/agent-rename.test.mjs
tests/agents-grouping.test.mjs
tests/architecture.test.mjs
tests/choice-menu.test.mjs
tests/ci-message.test.mjs
tests/claude-isolation.test.mjs
tests/claude-session-account.test.mjs
tests/close-space.test.mjs
tests/cloudflare-prerequisites.test.mjs
tests/copy-toast.test.mjs
tests/crew-projects-ui.test.mjs
tests/deploy-all-options.test.mjs
tests/deploy-all-pipeline.test.mjs
tests/deploy-all-remote.test.mjs
tests/deploy-all-result.test.mjs
tests/deploy-all.test.mjs
tests/deploy-failure.test.mjs
tests/deploy-gate-pipeline.test.mjs
tests/deployment.test.mjs
tests/empty-state.test.mjs
tests/feedback-native-stock.test.mjs
tests/file-refresh.test.mjs
tests/file-tab-reuse.test.mjs
tests/files-plugin-tabs.test.mjs
tests/files-refresh-policy.test.mjs
tests/firstmate-profile-role.test.mjs
tests/fleet-color-menu.test.mjs
tests/fleet-diagnostics.test.mjs
tests/fleet-discovery.test.mjs
tests/fleet-enrollment.test.mjs
tests/fleet-git.test.mjs
tests/fleet-history.test.mjs
tests/fleet-preferences.test.mjs
tests/fleet-read-failures.test.mjs
tests/fleet-read-notices.test.mjs
tests/fleet-reorder.test.mjs
tests/fleet-toggle-live.test.mjs
tests/folder-browser-multi.test.mjs
tests/folder-content.test.mjs
tests/frame-upgrade.test.mjs
tests/git-checks-fallback.test.mjs
tests/git-checks-order.test.mjs
tests/git-ci-fix.test.mjs
tests/git-context-menu.test.mjs
tests/git-core-monitor.test.mjs
tests/git-count-badges.test.mjs
tests/git-github-accounts.test.mjs
tests/git-location.test.mjs
tests/git-monitor-settings.test.mjs
tests/git-notices.test.mjs
tests/git-panel-errors.test.mjs
tests/git-relay-lifecycle.test.mjs
tests/git-repository-checkboxes.test.mjs
tests/git-repository-cli.test.mjs
tests/git-repository-routing.test.mjs
tests/git-row-geometry.test.mjs
tests/git-row-labels.test.mjs
tests/git-webhooks.test.mjs
tests/herdr-upgrade-evaluate.test.mjs
tests/herdr-upgrade-publish.test.mjs
tests/herdr-upgrade-refresh.test.mjs
tests/herdr-upgrade-releases.test.mjs
tests/herdr-upgrade-report.test.mjs
tests/host-facade.test.mjs
tests/host-gate.test.mjs
tests/installed-export.test.mjs
tests/native-selection.test.mjs
tests/ownership-report.test.mjs
tests/pane-crew-role.test.mjs
tests/panel-kit.test.mjs
tests/panel-context.test.mjs
tests/panel-cold-coordinator.test.mjs
tests/panel-pin-ui.test.mjs
tests/panel-state.test.mjs
tests/palette-native-stock.test.mjs
tests/pin-swap.test.mjs
tests/pinned-pr-refresh.test.mjs
tests/plugin-prerequisite-ui.test.mjs
tests/plugin-update-row.test.mjs
tests/plugin-updates.test.mjs
tests/plugin-section-geometry.test.mjs
tests/plugin-ui-contract.test.mjs
tests/plugins.test.mjs
tests/pr-agent-links.test.mjs
tests/preferences-home.test.mjs
tests/profile-workflow.test.mjs
tests/pulls-pagination.test.mjs
tests/refresh-feedback.test.mjs
tests/rename-selection.test.mjs
tests/reorder.test.mjs
tests/runtime-contract.test.mjs
tests/scaffold.test.mjs
tests/scoped-deployment.test.mjs
tests/settings-back-button.test.mjs
tests/settings-catalog.test.mjs
tests/settings-refresh.test.mjs
tests/shell-deployment.test.mjs
tests/shell-only.test.mjs
tests/sidebar-footer.test.mjs
tests/sidebar-plugins.test.mjs
tests/sidebar-refresh.test.mjs
tests/space-start.test.mjs
tests/spaces-settings.test.mjs
tests/spaces-startup.test.mjs
tests/spaces-worktree-layout.test.mjs
tests/status-reveal.test.mjs
tests/stock-baseline.test.mjs
tests/tab-arrival.test.mjs
tests/tab-move-compatibility.test.mjs
tests/tab-move-ui.test.mjs
tests/tab-move.test.mjs
tests/temporary-mod.test.mjs
tests/terminal-labels.test.mjs
tests/update-check.test.mjs
tests/update-detach.test.mjs
tests/update-hint-check.test.mjs
tests/update-row.test.mjs
tests/update-marker-inspection.test.mjs
tests/update-markers.test.mjs
tests/update-runner.test.mjs
tests/usage-plugin.test.mjs
src/plugins/a1-colors/session-name.test.mjs
src/plugins/a1-colors/session-sync.test.mjs
src/plugins/a1-colors/settings.test.mjs
src/plugins/crew/base64.test.mjs
src/plugins/crew/fleet-command.test.mjs
src/plugins/crew/fleet-discovery.test.mjs
src/plugins/crew/fleet-refresh.test.mjs
src/plugins/crew/fleet-transport.test.mjs
src/plugins/crew/fleet.test.mjs
src/plugins/crew/plugin.test.mjs
scripts/ci-required.test.mjs
```

### Ubuntu only

```text
tests/file-delete.test.mjs
```
