# Browser plugin

Browser is optional and **off by default**. Install this customization normally,
then enable **Settings → Plugins → Browser**. Node.js 20+ and a local Edge or Chrome
are required. No browser is installed automatically.

Requirements lists **Node.js** and **Edge or Chrome** separately under one
local-computer note, always checking the GUI computer rather than the Settings
machine selection. Both rows must be ready for **All ready**. The browser check
launches a new disposable profile, verifies the private debugging connection, and
confirms that exact child stopped before reporting launch-ready. It never opens
the saved profile or replaces an existing companion. Finding the executable
without a successful probe is not launch-ready; older payloads without launch
evidence remain **Not checked**.

This adapts [noxire-dev/herdr-browser](https://github.com/noxire-dev/herdr-browser) at `2d7e2471f9c23985c097078543b9f5510addcc76`, Copyright (c) 2026 Sina Dilek, MIT. The original license and attribution ship beside the adapted code in `custom-browser`. It retains CDP screencast image rendering, not a native webview. No upstream installer, MCP/agent tools or Claude configuration changes are included.

## Headed launch status

Production retains the contained **headless** companion and explicit **Open in
system browser** action. PR 167 ships the eight capture/input/chrome improvements;
headed launch is deferred to a separate follow-up pending the person's choice,
not an unfinished outcome or merge dependency of that pull request. No experimental
headed launcher ships.

The [headed Browser follow-up](planning/browser-headed-follow-up.md) preserves the
viable separate-desktop Chrome/Edge prototype, normal/crash cleanup evidence,
20-start taskbar measurements (40 peers, about 21–131 ms), the three choices and
remaining production qualification. Prototype success is not a site-acceptance or
blanket containment guarantee; create-then-style still fails the no-blip requirement.

## Contextual Bookmarks sidebar

An active Browser pane selects **Bookmarks** in the right sidebar through the
normal plugin registry and layout reconciler. Returning to terminal work restores
the prior Files/Git view, visibility and exact held source; opening Browser does
not release a terminal sidebar pin. Bookmarks starts open and remembers its own
Close/toggle choice for this app session. Its visibility is independent of Files
and Git being enabled. No space or Browser disabled means no bookmark actions.
In mixed/split tabs the active Browser pane is the target; focusing the sidebar
retains that exact pane instead of arbitrarily picking a neighbor. A cold collection
read canceled by leaving its context retries automatically on return; an actual
current read failure stays visible until Refresh instead of repeatedly retrying.

### Finding and organizing bookmarks

The first row of the Browser three-dots menu offers **Add bookmark** for the
current supported page and **Remove bookmark** when that URL exists in any folder.
Blank/unsupported pages are disabled; a stale page/menu cannot toggle a newer URL.
Clicking a bookmark navigates the exact current Browser pane. New-tab and split
choices create independent Browser pages using Herdr's normal native commands.

The Bookmarks header has a **New folder** options action, Refresh and Close. The
search strip matches title or URL case-insensitively across every folder, including
folded ones; matching sections temporarily expand and clearing search restores
folds. Unfiled bookmarks appear first. Folder headers show name, count and the
standard disclosure chevron. Rows use the standard globe without favicon requests.
Empty and no-match collections use Herdr's shared empty-state presentation.

Right-click a bookmark for **Open in new tab · Open in split view · Rename · Move
to folder · Delete**. Move lists existing folders, **Top level** and **New folder**;
creating a folder while moving commits both together. Folder menus offer **Rename
· Delete**. **Deleting a folder preserves all its bookmarks at top level**. Cancel,
Escape and invalid blank names do not save changes; stale captured contexts
refuse actions instead of retargeting another pane. The shared menus retain keyboard navigation/dismissal. A bookmark request to a
live empty/nonready Browser uses the same address-navigation route; the Browser
pane owns launch failures, not a second sidebar readiness notice. Failed startup
republishes the live nonready identity, and Browser's existing 500ms safety lifecycle
renews it even after disconnect or lease expiry. Leading action icons reuse
the exact terminal split-right, pencil, folder and trash glyphs; New folder uses
folder-plus. Delete keeps Files' standard neutral context-menu styling.

Bookmarks uses a star for its panel identity, while site fallback icons remain globes.
Its search text and caret share Git's Open label column; the options button occupies
the same strip's trailing axis. Header tools reveal on hover as in Files/Git and use
the shared two-arrow refresh glyph. Panel tool order is Pin, Refresh, Close; Bookmarks
deliberately omits Pin because a contextual Browser view has no terminal source to hold.

Current-pane navigation uses a transient native mod command containing only a
bookmark ID and exact live space/tab/pane/instance identity; the Browser resolves
its URL privately from the collection. Commands expire, consume once and never
replay. A delayed private read cannot override a newer toolbar action, page-link
navigation, reload or same-document URL change, even if the URL changes back
before the read finishes.
Passive shared readiness and invalidation records contain only bounded native
identity, expiry/revision and visibility facts, not URLs, page titles or transport
capabilities. App 0.1.18 isolates mod sessionStorage; it is not used as a cross-mod
navigation bus. Contextual focus/Close caches are qualified by the current Browser
instance so old instance choices cannot authorize its replacement. No browser
companion startup, frame protocol, publication cadence or headed launch is changed.

## Bookmark data

Bookmarks use one GUI-local `<appHome>/data/browser/bookmarks.json`, shared by all
Browser tabs, not the mod's props-specific storage or your real browser profile.
The versioned collection contains folders and title/URL entries; it is private
runtime data, not a portable preference or deployment output. Updates, restarts
and disabling Browser do not delete it. No browser-profile import occurs.

Writes take an exclusive lock, check the last-read revision and atomically replace
the file. A conflict, unsafe linked file, unknown schema or uncertain write keeps
last-good content and requires a fresh read before an explicit retry; mutations
never replay automatically. An unproven leftover lock is not deleted automatically.
Limits are 4096 bookmarks, 256 one-level folders, 256-character names, 8192-character
credential-free HTTP(S) URLs and a 1 MiB collection. The same OS account is trusted;
this is not encryption or a sandbox against same-user programs.

## Open a tab

With a space open, choose **Open Browser** in the command palette or the **+** menu. Each invocation opens a new central tab. Type an HTTP(S) URL, a bare domain, a search, or a localhost port such as `3000` into the address bar and press Enter. Back, Forward and Reload affect only that tab. Ordinary browsing is always on the GUI client: a remote space does not turn localhost into the remote machine, and Browser alone changes no preview route. The separately enabled [Lavish plugin](LAVISH.md) routes its validated review links and owns their source-machine forwarding; ordinary Browser navigation remains GUI-local.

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

## Browsing-data controls

Under **Settings → Plugins → Browser → Settings**, beside Default search engine:

- **Keep cookies and site data** defaults to **on**. It is an acknowledged,
  computer-local policy, not portable browsing data or a per-remote-machine choice.
  Changing it asks first and disconnects all Browser pages in this app home, including
  other windows. Submit an address explicitly to reconnect; input is never replayed.
- **Off** uses one new disposable profile for the current companion session. Tabs
  share its data while that session runs, but final-tab shutdown removes it after
  Chromium is proven stopped. The next session starts empty. Previously saved data
  remains dormant: off does not open or modify it, and on uses it again.
- **Clear browsing data** asks for confirmation, disconnects Browser pages, waits
  for the exact companion/browser to stop, and removes Browser cookies, logins,
  site storage, history and cache from its saved/disposable profiles. Cancel or Escape
  changes nothing. It preserves the keep-data mode, search engine, display choices
  and plugin enablement. Personal Edge/Chrome profiles and unrelated files are untouched.

Neither a retention-policy read nor an inactive clear starts a browser. The separate
Requirements Check uses only its new disposable launch-probe profile. Operations always run on
this computer, even when Settings shows a remote machine. Only one privacy/start
transaction can run at once; new page acquisition is refused during clear/change.
A stale revision, unknown policy, redirected directory or uncertain owner refuses
without deleting data or automatically retrying. Clear requires a valid owner token
and both worker/browser PIDs when an ownership record exists: a dead worker plus
missing browser PID is still uncertain, because startup may already have spawned
Chromium before recording that PID. An interrupted privacy transaction remains conservatively retained for inspection.
Startup-only controls can be retired automatically when their process is proven gone
or their recorded executable/creation identity no longer matches a reused PID.
An old companion must first be closed through all Browser tabs and allowed up to
45 seconds to stop. Clearing is ordinary deletion, not forensic secure erase.

The local policy is `<appHome>/data/browser/profile-settings.json`; disposable profiles
are `data/browser/sessions/<owned-session>/`. No cookies, URLs, history or browsing
data enter plugin preferences, logs or exports. Proven-dead disposable remnants are
cleaned conservatively; unknown files/ownership are preserved or refused.

## Cookies, site data and ordinary session restore

Browser already used **one shared persistent profile**, not an incognito or per-tab
profile: `<appHome>/data/browser/profile`. Closing pages never deleted it. However,
closing the final Browser tab stops Chromium; previously that normal browser restart
lost **session cookies** (cookies without Expires/Max-Age), even though persistent
cookies and localStorage survived. Browser now uses Chromium's normal session restore
to retain unexpired session cookies too. It does not keep an idle browser process
alive. One inert startup blank window preserves the restored session until acquisition;
other restored page targets are closed before they are exposed as Browser pages.
Crash-restored pages may briefly load inside Chromium before that cleanup.

Disposable Edge 158.0.4370.45, loopback-only evidence (no personal app home or Google):

| Transition | Persistent cookie | Session cookie | localStorage |
| --- | --- | --- | --- |
| New tab while another remains | retained before/after | retained before/after | retained before/after |
| Final tab closed; exact browser/worker exit and restart | retained before/after | lost before, retained now | retained before/after |
| App lifecycle shutdown/service restart | retained before/after | lost before, retained now | retained before/after |
| All four Quality tiers and 75–150% page zoom | retained | retained | retained |
| Off, next companion session | absent | absent | absent |
| On again, without clear | saved data retained | saved data retained | saved data retained |
| Confirmed clear, next explicit open | absent | absent | absent |

The restart row tests the actual companion, not a new real desktop instance. The
update/revision claim is a source audit: deployment permits only generated runtime,
mod, layout/theme and scripts outputs, not `data/browser/`; Quality/zoom change
capture/emulation and display preferences, not profile selection. No native desktop
update/restart is implied by that audit. Updates preserve the existing profile path.

Ordinary **128 MiB disk cache / 32 MiB media cache** budgets are requested from
Chromium. These are not a hard whole-profile limit: site storage, offline data and
implementation caches can grow. Cookie expiry, a site's own invalidation and forced
crash data loss remain normal browser limits. No personal-browser cookies are imported.

This does **not** guarantee verification disappears. No storage loss was reproduced
for a new tab while another tab remains. Sites can still challenge based on cookie
expiry, network/IP reputation, headless/automation detection or other site policy;
retaining storage cannot fix those signals. Google's particular abuse-exemption cookie,
its lifetime/session status and the cause of the person's challenge were not inspected
or established. No challenge was solved and no Google request was automated.

## Open a refused page externally

Choose **Open in system browser** after Show FPS in the three-dots menu. Genuine
browser errors also offer that button. It works even when the companion is not
connected, provided the current address is a valid credential-free HTTP(S) URL.
This explicit click uses the GUI client's normal external-open action; a remote
space does not launch a browser remotely. It never opens automatically, transfers
cookies/clearances or retries uncertain navigation. File/data/javascript URLs,
embedded credentials, stale menu URLs and retired tab callbacks are refused.
A site can still refuse the headless stream; this is an honest alternative, not a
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
a slow start. A good frame stays visible during navigation. A bounded overall startup deadline retires stale connection attempts; old attempts
cannot replace a newer explicit retry. Failed startup shows one plain cause message,
**Retry**, and a short `BROWSER code=... step=...` line with **Copy diagnostic**.
The diagnostic contains only allowlisted stage/reason and optional OS/exit codes,
not paths, raw stderr, transport capabilities, cookies or history. Share that line
when reporting a failure; executable availability alone does not explain profile
ownership, restore, permission or debugging-pipe failures. Retry starts a fresh
attempt for this pane without replaying dispatched input. Genuine errors stay visible. Startup, navigation and reload use Git's exact shared 1-unit accent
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

The running companion captures a source-revision fingerprint as well as protocol
and profile versions. On a new startup, the current CLI verifies the recorded
worker's executable, exact app-home/owner arguments and creation identity when
available. A proven old worker, including pre-180 workers without profile-version
metadata, is retired through its authenticated lifecycle channel and replaced.
The App need not restart; existing pages disconnect, and uncertain input is never
replayed. A future protocol/profile version is not silently downgraded. The view
also compares the authenticated revision with its startup reply, allowing one
bounded pre-acquire reconnect for a replacement race.

Startup uses a 40-second service budget inside the view's 50-second deadline.
Owned browser launch has at most three attempts with 250/750 ms backoff and a
30-second worker budget. Restore/pipe startup failures fall back to a normal start
only after the preceding child is proven stopped, using the **same profile**.
A debugging-command refusal during restoration (including a restored target
vanishing before it can be closed) also takes that one normal-start fallback.
A refusal outside restoration, or unconfirmed child shutdown, does not.
Persistent cookies/site data and bookmarks remain; session-only cookies may be
lost during this exceptional normal-start fallback. Routine clean session restore
still retains them. No profile reset, cookie injection or personal-browser access
is involved.

If safe replacement is impossible or the desktop is still running incompatible
cached mod code, the message explicitly asks to **restart Herdr**, not to check
already-satisfied requirements. The supported host exposes no reviewed safe restart
action here, so no guessed restart command or forced desktop termination is added.
A restart keeps bookmarks and saved cookies; unsaved page memory is not promised.

### Immediate nondestructive workaround

Close every Browser tab/pane in every window of this app, wait **45 seconds**, then
open Browser and submit the address once. This preserves bookmarks and the saved
profile/cookies (normal cookie expiry still applies). It may release an old companion,
but it did **not** solve the reported failure. The person confirmed that quitting and
relaunching **Herdr itself** immediately restored Browser and kept the bookmark.
Use that verified workaround if cached pre-fix code is still running; it does not
require Clear browsing data or deleting any files. Saved cookies are kept, but
session-only cookies/site expiry are not guaranteed during an exceptional restart.
Do not delete locks/profile files, use Clear browsing data, or kill Edge/Chrome by
name. If still blocked, copy the diagnostic. Open in system browser offers immediate
external browsing with that browser's separate cookies, without deleting bookmarks.

## Browser chrome

Open Browser is grouped below both worktree actions in the + menu. Browser tabs
and pane headers use the same globe glyph and native icon slot as other programs;
the pane title is Browser, not its internal mod ID. Blank pages leave navigation
instructions in the address placeholder only. **Show FPS**, under Other in the
menu, is off by default, including on upgrade. When on, the active Browser's
view-delivery readout appears in the bottom status bar **immediately after the
machine item**, with a small outline activity icon and the bar's normal muted
metadata styling. The numeric/suffix slot is fixed at 64 units; numeric ticks do
not reset status reveal animations or move neighboring items. Switching Browser
tabs selects that tab's rate; non-Browser tabs, off and disabled Browser reclaim
the entire status item/gap. The toolbar never reserves FPS space.

The boolean remains client-local, shared across Browser tabs and remembered across
restart; it is not portable. A bounded `custom.browser.fps` presentation projection
contains only pane/tab/instance/generation, rate or unavailable text/meaning, and freshness, never browsing data.
A new status instance rejects pre-mount facts until a live Browser renews them.
The existing 500 ms Browser safety callback handles changed values/idle decay and
one-second lease renewal; there is no per-frame cross-mod write or new repeating
FPS timer. One replaceable status expiry wake removes an abandoned fact after
2.5 seconds. Hidden FPS does no rate-refresh work; cheap frame accounting and the
existing disable/focus safety callback remain. The current policy counts distinct
current images in returned Herdr view snapshots **after coalescing**, not received
files, decode-ready preloads, overwritten promotions, retained fallback layers,
repeated renders, ACKs or layout callbacks. A separate bounded two-second window
supplies the numeric readout (for example **`11.3 fps`**), decaying to **`0.0 fps`**
while the source is idle. Only absence of a Browser frame source shows **`— fps`**.
The tooltip and accessible label say **“Frames delivered to the view; on-screen
rate may be lower.”** This is not compositor FPS: the host still has no supported
frame-correlated presentation API. `displayText()` / `displayLabel()` carry these
semantics through the existing status adapter; numeric `rate` is view delivery,
while publication diagnostics remain private. Older policy models without these
methods retain an explicitly labelled published-rate fallback.

Disabled plugin cards show the shared muted Disabled badge in their Requirements
status column (or beside the switch when a plugin has no Requirements).

## Page titles and names

New unnamed Browser tabs show the main page's title; only genuinely empty pages
show Browser. Bookmark/address/link/history/reload navigation retains the established
title while loading, until a confirmed new title or committed untitled page's hostname
replaces it. An untitled source keeps its established hostname through pending
cross-host URLs and redirects, rather than adopting the destination host early.
A superseded title read cannot overwrite the new navigation. Title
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
heading style; the leading star-marked Add bookmark / Remove bookmark row uses
Spaces' shared row and divider, then Zoom, Quality and Other with Show FPS and
Open in system browser. Quality rows read only **Low, Medium, High, Max**, with
the shared reserved check column at the right edge. There is no DPI/cap hint text
or hidden hint-width reservation. Unavailable controls remain disabled; usable
capped tiers and conservative DPI fallbacks retain their existing behavior.
Menu width stays content-fit without a Browser-specific fixed width. Below it, left-aligned standard 24-unit icon buttons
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
Quality menu adds no hint text. Other platforms retain the conservative startup 2x.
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
4096×4096, 64 MiB RGBA); existing file/layer bounds remain. Those limits can
reduce Max's effective refinement, for example to 1.60x for a 2560-pixel physical
pane; the Quality row intentionally contains no cap text. Enforcement is unchanged.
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

Current frame-stage budgets, all-quality native matrices, rejected candidates and
limits are in [Browser pipeline performance](BROWSER-PERFORMANCE.md). The selected
bounded atomic/ordered handoff measured **26.20–27.55 coherent visible updates/s
at High on the owned noisy video**, versus 2.73–3.01 before; sustained 30 was not
reached. High restores lossless native PNG after cheaper autonomous/input motion;
aligned settled colored/black text crops matched every pixel. Scroll throughput
and median-input-latency trade-offs are disclosed, not claimed as wins. Display
choices/defaults and pointer geometry are unchanged by this policy.

New readiness-negotiated consumers use 0 ms intentional publication wait, while
legacy consumers remain at 50 ms. Readiness/layout are not presentation: the
optional FPS readout counts post-coalescing frames delivered to the view, with an
explicit warning that the on-screen rate may be lower, not a publication counter.
No production screen capture is used. Below are **historical** release notes and
measurements; their 50 ms settings and numeric readout descriptions are not current
pipeline defaults.

### Historical published-frame measurements

The earlier small `fps` label was **published distinct frames per elapsed second**, over a two-second window; it decays to zero on static pages. It is not compositor FPS and does not prove that the image was decoded or visible. The readout does not prove decode or presentation. Routine blanking was caused by writing frames into the watched mod tree; that cause is fixed by the private data cache described below. A native tab-restoration frame can still be blank, and a popup can hold the last image while publication continues.

One `FRAME_INTERVAL_MS` constant in `src/services/browser/config.cjs` started at upstream's 250 ms. That release shipped **50 ms**: an unpaced priority-ACK stream outran native image loading, whereas paced publication preserved coherent animation. Consumer acknowledgements and one latest pending frame still bound work. Each connection owns one page and accepts no unbounded frame/event backlog. The original release used three image layers and quarter-size intrinsic SVGs; that intrinsic downsampling is no longer used. The following table describes that prior release, not the new capture tiers.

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
Cloudflare may still refuse a headless/automated browser despite correct input.
No fingerprint/user-agent spoofing or automation hiding is added. Honest options
are an external browser or a separately evaluated headed/off-screen browser mode;
headed operation is not implemented here.

An admitted press keeps its drag across repeated image exits and re-entry through
the host's window-wide move/up handlers. Each axis clamps independently to the
page edge; CSS mapping and window origin stay bound to the admitted gesture, not
a later frame's raster. One page-scoped layout-metrics read per press distinguishes
text/content edges from the scrollbar gutter: text selection stays inside content,
while a scrollbar press keeps the whole widget's travel. There is no per-move
layout query. The read has a 200 ms budget and only one may remain unresolved per
page; if unavailable or slow, the widget edge remains the fallback and input is
not replayed.
Unpressed hover still sends one off-content move and outside presses remain refused.

Held movement has one active and one latest pending point. Queue settlement wakes
the latest point without a retry timer; release seals the final retained point
before its up, using separate bounded headroom so neither can consume the other's
reservation. No old held point follows release or borrows a new viewport. A stopped
thumb has no accumulating movement backlog; CDP acknowledgements can precede the
browser's next compositor scroll update and are not visible-settling proof.

These host handlers are **passive observers, not exclusive pointer capture**.
Other Herdr elements can still react to hover/click, and OS-global moves/releases
outside the window are not guaranteed. No native patch, global hook or modal
workaround is installed. A later move reporting no held button (the audited host
omits that field) and the existing focus-loss safety check clean up a missed up;
held re-entry continues the existing drag instead of starting another.

Disposable App 0.1.18 / Edge 158 / Windows DPI 2 native trials at 100% and 130%
app zoom retained full text selection and a 100% slider value after release over
an adjacent Herdr element. Sampled scrollbar offsets were respectively
256 → 548 → 840.5 → 1133 and 272 → 583 → 894 → 1205, settling without queued
continuation. Native screenshots include those endpoints; these discrete samples
are not continuous frame-coherence or latency proof. The neighbor received hover
in both trials, directly demonstrating the passive-observer limit above.

After deploying this input update, close all Browser tabs, allow up to 45 seconds
for the old compatible companion to stop, then reopen to load its new content-edge
clamping. The wire protocol is unchanged, so an already-running companion is not
forcibly replaced. No desktop restart or profile deletion is needed.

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

This is a CDP screencast, not a native webview. Standard pointer/wheel, ordinary key editing and explicit clipboard shortcuts are forwarded. IME composition is not equivalent to a native browser input and is not guaranteed. File-picker/uploads and browser popups are unsupported; popup targets are closed and downloads are blocked. There is no download manager, browser extension integration or access to the person's normal browser logins. The dedicated profile can retain logins made inside Browser.

## Ownership and security

The GUI-local Node worker launches a separate headless browser with a private CDP pipe: there is no DevTools TCP port or wildcard origin flag. The UI bridge binds an OS-assigned `127.0.0.1` port, rejects web Origins and authenticates a random capability from private app-home state before accepting bounded, page-scoped operations. It is not a general CDP or evaluation endpoint. The same OS account is trusted; this does not defend against a compromised login account.

Profile and service ownership records live in `<appHome>/data/browser/`. Frame JPEGs live in `<appHome>/data/browser/frames/<random-session>/`, not the source checkout, Browser mod or any watched asset folder. Legacy `mods/custom-browser-frames` cleanup is limited to unchanged manifest-proven files of dead owners. At most 40 recent files, three protected image layers and one in-progress write per tab are retained, with an 8 MiB base64 payload limit. An additional small ownership manifest records frame hashes for conservative crash recovery: only unchanged recorded files of a dead worker are removed at a later start. Unknown/modified files, interrupted unrecorded writes, reused-live-PID records and symlinked directories are preserved or refused, never recursively deleted. Cookies/history persist in the private profile; frames are transient.

Startup now records executable and process-creation identities for its own worker
and browser. It collects process identity before creating its exclusive control
record; concurrent startups re-read a still-initializing record for up to one
second within the existing overall wait budget, rather than failing on empty or
partial JSON. A persistently malformed or unknown record is preserved, not deleted.
It may retire a dead startup control, adopt the legacy private profile
in place, remove recognized provably stale singleton locks, or terminate a proven
orphan only after rechecking that exact process identity, dedicated profile and
headless/debugging-pipe flags. Unknown/inaccessible owners, personal profiles,
modified lock files, directory redirections and interrupted privacy controls remain
untouched. Native recovery proof is Windows-only; Linux/macOS process readers have
not had native validation here. macOS flattened process arguments do not authorize
orphan termination, so an unprovable surviving orphan is preserved with a specific
ownership refusal rather than risking a personal browser. PID reuse alone never grants termination permission. Destructive Clear
browsing data keeps its stricter ownership requirements.

The mounted workspace chrome renews the exact native Browser pane list every two seconds, including hidden tabs. Closing a tab releases its page; closing the last one stops the owned browser and bridge. Disabling closes only Browser tabs/panes (preserving neighboring work), revokes old enable-generation callbacks and stops the companion. A crash or abandoned lifecycle expires after 45 seconds, followed by bounded owned-child cleanup. Locks and exact session identities guard replacement; uncertain live ownership refuses another browser rather than killing a process by name. Re-enabling permits a fresh explicit open; no uncertain input is replayed. A normal app deployment does not restart the desktop or existing terminals.
