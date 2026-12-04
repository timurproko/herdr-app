# Design

## Context

See proposal.md for motivation and specs/lavish-review/spec.md for the observable contract. The review, native Annotate/image controls and Conversation header menu are implemented. Disposable real-protocol/native evidence and limitations are recorded in the task report.

### Inspected evidence

Installed `lavish-axi` is **0.1.96**. References below are relative to its installed package, not proposed edits:

| Evidence | Source |
| --- | --- |
| CLI open/no-open, agent poll/reply, user-ended reopen rules | `lavish-axi --help`, `README.md:200–227,263–267` |
| Prompts, terminal feedback, export and share APIs | `dist/cli.mjs:10986–11044,11124–11243` |
| Reviewer handoff and token-bound artifact route | `dist/cli.mjs:11257–11362` |
| Raw image upload and WebSocket origin checks | `dist/cli.mjs:11589–11742` |
| Session JSON, full chrome, iframe sandbox and classic client script | `dist/cli.mjs:12495–12565` |
| Queue/draft owner and attachment limits | `dist/chrome-client.js:1–67,1772–1864,2024–2300` |
| Snapshot correlation and frame message guards | `dist/chrome-client.js:1776–1829,4336–4426` |
| Annotate toggle and handlers | `dist/chrome-client.js:4553–4581,4667–4682,4749–4827` |

Reference images: the two provided screenshots show a full Lavish editor and the Editing overflow menu. The earlier feasibility report correctly described Herdr's lack of a native webview; Browser now supplies the reusable CDP stream. Do not revive the native-fork or second-renderer proposals from that earlier study.

Existing Herdr hook: `src/features/workspace-status/main.js` reads `custom.preview.url/label/open`, resolves local/SSH transport in `openPreview`, then calls `cx.open_url` in **both cached and newly resolved paths**. Automatic `crew show` requests and status-link clicks reach this method; Reconnect calls it too. `preview-link.js` accepts loopback HTTP(S) and validates stamps. Crew already runs Lavish with `--no-open` inside Herdr and sets these labels. A direct `lavish-axi file.html` without `--no-open` launches externally in Lavish itself and cannot be intercepted here.

Browser owns one GUI-local page per pane in `src/services/browser/service.cjs`, with authenticated bounded operations, separate read/input/ACK handling, private CDP pipe, hidden-pane leases and ordinary file-picker/download restrictions. The integration negotiates protocol 3; pre-integration companions used protocol 2. Integration changes require compatible negotiation, not adoption of an unknown old companion.

## Goals / Non-Goals

**Goals:** reuse the Browser page and service; keep exactly one reviewer and queue owner; make native conversation state authoritative only after matching the live page; preserve agent polling; use the same sidebar reconciler as Bookmarks.

**Non-goals:** browser-headed launch, browser-30fps frame/capture changes, browser-menu-polish, a native webview, general CDP/eval exposure, rewrites or local patches of Lavish/Crew, all-system URL interception, broad annotation UI parity, accessible DOM/IME parity for a pixel stream, arbitrary network hosts, automatic publishing or installation.

## Decisions

### 1. Content-only presentation is an adapter, not an available embed URL

`GET /session/:key` is the only complete review owner. It returns DENY/frame-ancestors-none, which do not block top-level Browser loading; retain these headers. `/artifact/:key` redirects to `index.html`, whose GET requires an expiring `artifact_load_token` and revision. Loading it alone loses chrome's queue, presence, reload, upload mediation and annotation feedback. Export is a static copy, not a review surface.

Use **one full `/session/:key` document** in the existing Browser page. A narrowly packaged, reviewed adapter hides `.bar` and `#panel`, removes their desktop/mobile layout allocation and expands `.frame`/`#artifact` to the page viewport. Keep the iframe element, sandbox and vendor client alive. Do not crop a screenshot or offset input coordinates. Browser toolbar remains unchanged. Keep layout-gate, takeover, ended and other safety overlays functional; project hidden-column errors/presence into native Conversation. Do not hide a compatibility failure under an empty page.

First establish a known-compatible health/version plus structural/function contract (session JSON, current key, expected iframe/client functions); URL/brand text alone is insufficient. Support the audited 0.1.96 contract initially, then explicit reviewed contracts, not blindly every newer release. Add style before publishing the adapted surface and reapply only to the same guarded document after reload. Unknown contracts stay full editor with a clear native integration-unavailable state. A disposable Browser proof after approval is a go/no-go for hiding/resizing without breaking the vendor's mobile sheet or load gate; failure is reported, not worked around with a second reviewer.

### 2. A small trusted Browser integration, not another browser service

Proposed owned modules: `src/plugins/lavish/` for the declaration, routing/identity and Conversation mod; `src/services/lavish/` for the fixed page-adapter implementation packaged alongside Browser's worker. Extend Browser's owned-page control dispatch and view with an integration descriptor and allowlisted actions only. Packaging maps shared code once; no imports across installed mod sandboxes or peer plugin implementation files. Browser service launch, transport pipe, captures, frame files, browser menu and input geometry stay owned by Browser.

The native panel communicates with the **same Browser worker/page** through a restricted observer/control socket. It never calls acquire, which would evict the owning Browser socket. Browser's authenticated owner creates an unpredictable page-only capability after compatibility validation. Native App 0.1.18 trials established that sessionStorage is isolated between mod contexts, so cross-mod discovery instead uses `custom.lavish.tabs`: bounded, expiring pane/tab, machine/session and non-secret instance/epoch facts, with no URLs, file paths, ports or capabilities. Consumers require a current-runtime witness for presentation. The native panel reads Browser's existing private service record and authenticates a delegated observer using the exact current pane/instance/epoch; the worker also requires its owning Browser socket to be live. Only the resulting restricted connection receives a page capability, in memory. It may read/edit/send only that review and cannot navigate, acquire pages, evaluate code or issue ordinary Browser operations. Only one panel socket per review remains current. Transcripts and drafts travel directly into ephemeral native view state, never shared.json. There is no persisted send queue or automatic action replay.

Inside the authenticated worker, fixed adapter expressions read the retained chrome's lexical state and call only known functions or controls. Classic `chrome-client.js` exposes bindings in the page's main world; this is source-level feasibility, not a public Lavish SDK. Never accept caller-supplied expression text, function names, URLs or selectors to evaluate. Argument strings are data-encoded and strictly bounded, not interpolated code. Page signals only invalidate read state; no page-to-host command, file-read or clipboard-write binding is installed.

Read snapshots at a bounded cadence while the native panel is shown (target at most 2 Hz, one flight/latest demand, not per frame), coalescing change hints. Include transcript revision/ack IDs, history slices, queue, composer, terminal reservation, mode, presence, takeover/ended/error state and attachment chips. Bound payloads and page history in chunks rather than silently dropping older messages. Hidden pages keep Lavish's own WebSocket, not native history polling. Navigation, session key, page load/target, pane, source machine, broker nonce and both plugin enable generations guard dispatch and publication; stale snapshots cannot erase a newer draft or satisfy another action.

### 3. Preserve Lavish's API and local queue semantics

The retained page already owns `/events/:key`: initial/current `chat-sync` with `chat_revision` and acknowledgements, `agent-presence`, reload and ended events. Native reads observe that state; do not make a second reviewer GET and never request `/api/poll` (the agent is its sole consumer).

Native composer edits synchronize into the owning chrome's `chatInput` with change revisions, then explicit Send invokes its existing `sendQueued(false)` path. That code creates `tag:message` prompts with `prompt_id`, requests a correlated SDK DOM snapshot, posts `{prompts,domSnapshot}` to `POST /api/:key/prompts` and settles the queue from authoritative chat/ack IDs. Send & End invokes `sendQueued(true)`, which waits for preparations, reserves the terminal batch, submits `endSession:true` and retains uncertain/rejected work exactly as the editor does. Native state must show the vendor's queued/in-flight/accepted/error distinctions; returning from a click handler is not a delivery receipt. Existing vendor-defined retry behavior (notably a proven 413 retry without snapshot) remains vendor-owned; Herdr adds no automatic write retries. An explicit retry uses the same identities/terminal batch.

The real `lavish-axi poll` on a disposable session is the acceptance probe, including agent reply, reconnect, duplicate event, uncertain response and final feedback once. Never exercise live user sessions or consume their queued feedback.

### 4. Routing, identity and transport lease

Add a generic preview-destination hook **before both external-open branches** of `openPreview`; Lavish claims only credential-free HTTP loopback port 4387 URLs with exact `/session/<key>` grammar (0.1.96 keys are 16 lowercase hex characters), after resolving the captured machine's transport and validating the page. Display label Lavish is not authentication. No arbitrary private-port probing or network-host broadening.

The hook captures original URL, source machine, destination space and enable generations. Automatic opens use the requesting terminal's proven native space; explicit status clicks retain their captured destination. Reuse an acknowledged exact Browser pane by source-machine/session identity before creating a new `tab.new` with `mod:custom-browser` and integration props. An open receipt records pre-open panes and waits for unique native acknowledgement; never identify a pane by title or only URL. Across same-client spaces, focus a proven existing review instead of issuing another session GET. Ambiguous split/restored panes get no action authority until witnessed. Restored source metadata must reconstruct transport before navigation, never reuse a stale forwarded port.

Use the existing preview transport implementation, but allocate/renew a **review-owned** lease for every open review, including hidden tabs; a status-bar close/reload cannot release it. Do not invent a separate SSH/browser service. Source endpoint identity remains independent of local forwarded origin. Multiple consumers use independent leases/ref-counted endpoint ownership; last review closure releases only its lease. The current direct SSH target limitation remains; command/via/offline routes fail explicitly, without local fallback. Same-origin page fetch and WebSockets naturally use the resolved origin without CORS bypass or forged general proxy.

Lavish off preserves the existing external route. Lavish on + Browser off also preserves external opening with Requirements explanation; enabling Lavish never auto-enables Browser. Once an in-app open is dispatched, failure must not silently launch an extra reviewer externally. Offer an explicit full-editor/system-browser recovery and explain takeover/draft locality.

### 5. Build on browser-bookmarks' contextual sidebar

Coordinated directly with terminal **t1vn**, draft [browser-bookmarks PR 176](https://github.com/timurproko/herdr-app/pull/176), branch `feature/browser-bookmarks`, plan head `e8ffb079237e1811b6f428a13742b514cde73006`; rebase after that mechanism lands and resolve only the narrow integration overlap. The dependency's contextual resolver was subsequently implemented at `9f084b3`; first-slice development builds against that branch interface while its PR remains unmerged. The agreed provisional registry descriptor is `sidebar.context:{priority,matches:({pane,tab,space})=>boolean}` and `contextualSidebarPanel(context)` selects the highest-priority enabled match without IO. Bookmarks is the `custom-browser` fallback at priority 0. Lavish is higher priority only for its current verified Browser identity. Unknown/stale Lavish identity returns false, yielding ordinary Bookmarks; a native unavailable banner belongs in the Browser view, not a falsely authorized Conversation.

`src/shared/panel-state.js` remains the only layout projection/reconciliation owner (`layout.select/show/hide`). Register a Conversation child in Custom's panel stack and package its native mod. The temporary override outranks a Files/Git hold while reviewing, then restores that unchanged hold/default when leaving. Conversation has no terminal/cwd pin and does not overwrite Files/Git storage. The person's approved first-slice addition labels a verified review's Browser pane with Lavish through the existing centered `rolePill` used by Crew/Ship/Scout/Review headers; a generic pure plugin pane-role contribution leaves ordinary Browser headers unlabelled. Use `src/ui/panel-kit.js` and shared title/control/menu helpers, not Git's implementation. Hidden native conversation does not initiate new reads. Context resolution grants presentation, not action authority; every handler rechecks the full live binding.

### 6. Annotation and attachment feasibility (second slice)

**Feasible through the existing stream:** pointer click/drag/text selection reaches Lavish's sandboxed artifact; its SDK renders the annotation card inside the page. Keep those cards web-rendered. Native Annotate sits immediately below Conversation's header, in the same row position as Git's Open/Closed tabs, with a standard native switch. Desired-state dispatch checks `annotation`/`aria-pressed` before invoking `toggleAnnotationMode`, avoiding toggle races; the vendor sends `lavish:setAnnotationMode` to the iframe and retains hotkey/default reconciliation. Mode changes from the page/hotkey update the native switch.

Element/text annotations emit `lavish:queuePrompt`, accepted by the vendor only from `frame.contentWindow` with the current artifact token; native Conversation mirrors that queue. Send uses the same queue as freeform messages and images. Reveal/edit/remove queued notes must use validated vendor operations and preserve prompt identity. Do not create another iframe, scrape arbitrary artifact DOM in a privileged world, or move all inline annotation editing into GPUI.

Attach images is an explicit GUI-local picker, independent of the selected agent machine. Use an owned OS picker service if the supported host exposes no standalone picker; never borrow/clear global Feedback attachment state. Read only paths returned to that native request, restrict regular image files and revalidate MIME/signatures/size/count. Transfer bounded chunks through the owned broker (the current Browser WebSocket caps messages at 128 KiB), with per-session one-upload work and owned temporary-file cleanup. Build `File` objects only in the trusted chrome and invoke its attachment controller, which uploads raw bytes to `POST /api/:key/attachments` and queues server-vetted references. Inspected defaults are PNG/JPEG/WebP, 10 MiB/file and four images/prompt; honor advertised lower server caps. Removal drops local references, not unsafe eager deletion of server files possibly shared by other notes.

**Not promised:** pixel-stream native DOM accessibility/IME composition, drag files into arbitrary page pickers, a fully native annotation-card editor, clipboard image parity everywhere, or every whiteboard/layout-issues/revisions drawer. The hidden header makes those drawers unavailable in this initial scope; preserve their underlying protocol, expose explicit full-editor recovery for them, and document the limitation. Existing safety/failure messages must not become invisible.

### 7. Conversation header menu action map (third slice)

Use `panel-kit.optionsPopover/optionsMenu` and shared menu rows/separators. The menu belongs in Conversation's **header**, not Browser's three dots and not the Annotate row. Add the small shared destructive-row styling capability if needed; do not hand-build another menu. Capture one session/menu generation and dismiss on navigation/context change.

| Requested item | Driver and feasibility |
| --- | --- |
| Editing path + Copy | Read authoritative `sessionData.file` from the single retained chrome; native shortened path + Copy row, full path accessible. Explicit native `cx.write_to_clipboard`, never the remote machine clipboard. Feasible; don't infer path from agent cwd. |
| Reload artifact | Fixed trusted-page invocation of `reloadArtifact()`/`resetFrame()`, using `POST /api/:key/artifact-loads/begin` and its token/revision lifecycle. There is no independent reload REST endpoint. Feasible; do not reload `/session` and hand off ownership just to refresh artifact. |
| Copy DOM snapshot | Fixed `lavish:requestSnapshot` sent by trusted chrome to the existing iframe; read back only a matching `snapshot_request_id`, frame source and load token. Return bounded snapshot text to native clipboard; timeout is failure, not empty-success. No snapshot REST endpoint exists. Feasible via page adapter, not a plain HTTP read. |
| Export standalone HTML | Same-origin `GET /api/:key/export`; obtain exact HTML bytes and warning headers, return bounded chunks to the private adapter/export sink and save at explicit GUI-local destination with overwrite confirmation. Do not click its hidden download link: Browser blocks downloads. Feasible via dedicated API save path without changing Browser's download policy. Show unresolved-local-asset/notices counts and CDN/network caveat. |
| Publish link | Native Conversation confirmation sheet (shared dialog controls; Herdr's root lacks GPUI ShellRoot/open_dialog support) reproduces vendor disclosure: sends artifact plus inlined local assets to **third-party ht-ml.app**; public with no password, or password/generated-password private. Then same-origin `POST /api/:key/share` with `password` or `generate_password`; return URL/site ID/update key and generated password. Keep one-time secrets visible/copyable only in transient native result state, never logs/shared preferences. Preserve `rejected`, `indeterminate`, `published-incomplete` and complete outcomes; no retries on uncertainty or silent second public page. Feasible; test with stub hosting, never publish real data during trials. |
| End session (destructive) | Native destructive style and explicit warning/confirmation if unsent work exists; invoke vendor `endSession()` → `POST /api/:key/end` (user attribution). Feasible and distinct from Send & End; never use agent `/api/end`, auto-send drafts or auto-reopen. |

No requested menu action is fundamentally unavailable in 0.1.96, **provided** the compatibility-checked page adapter is working. There is no supported stable vendor host API for mode/reload/snapshot/unsent queue: these items are intentionally refused on unrecognized chrome rather than simulated by blind coordinates. General Browser file inputs/downloads remain unsupported; image attach/export are narrow native integration actions, not a blanket claim of Browser support.

## Delivery slices and tests

Three Implementation outcomes, with matching task groups:

1. **First usable slice:** Settings plugin + exact routed Browser reuse + hidden editor chrome + contextual native history/composer/Send/Send & End. Include routing, lifecycle/tunnel identity, compatibility and poll/reply proof; concise docs of the subset. No annotation/images/menu claim yet.
2. **Later within this change:** native Annotate top row and image attachment/queue parity, with stream-selection, upload cap, token/reload and saturation regressions; update docs and native evidence.
3. **Later within this change:** complete Conversation header menu, export save and explicitly confirmed publish, with wrong-session/clipboard/save/secret/uncertainty tests and final docs.

Targeted commands will select new Lavish protocol/adapter/routing tests, the affected registry/panel-state and Browser control tests, plugin packaging/UI-contract tests and strict OpenSpec validation. No full local suite. A disposable Lavish server on a random loopback port, private state and temporary artifact is sufficient to prove send→real CLI poll; fixture tests may opt into that owned random port while production recognition stays port 4387. Ensure server/app/browser/picker processes started by a trial are stopped in finally and record receipts. No global `lavish-axi stop` against the person's shared server.

Native foreground validation must first coordinate with **t1vc (browser-30fps)** and reserve exclusive screen time. Initial coordination was sent during planning; no foreground work is required to publish this plan. After approval, use a disposable app home and owned local fixture: inspect content-only layout, native text input, two sessions, agent/Browser/Lavish sidebar switches with pinned Files/Git, annotate element/text queue, attach/send/end, and every menu action. Use stub share responses. Record App/browser versions, scale and screenshots outside the checkout in the crew task folder. Browser's pixel/IME/latency limitations are inherited, not a frame-pipeline task.

## Risks / Trade-offs

- **Private vendor frontend drift** → exact reviewed contract + structure/function checks + unsupported/full-editor recovery. This is more maintenance than a stable upstream bridge; don't describe source audit as end-to-end proof.
- **Competing external reviewer takeover** → one in-app owner, no duplicate GET, surface takeover, never steal unsent drafts from another tab or silently reload. External browser opening can invalidate artifact tokens and is explicit recovery only.
- **Invisible hidden-column errors or mobile layout** → project errors/presence/read-only state, keep safety overlays, test narrow/wide sizes and fail back to full editor on adapter failure.
- **Uncertain writes and queue loss** → vendor prompt IDs/ack revisions/terminal reservation retained; no Herdr automatic retries; closing an owning page can still lose unsent work as in Lavish, with clear warning before destructive integration actions.
- **Session restore and tunnel expiry** → original machine/session stored separately, review-owned leases and witnessed page binding, no status-bar-only ownership or local fallback.
- **Bookmarked sidebar/parallel browser work** → wait/rebase on the generic resolver, keep dispatch additions outside frame/launch/menu logic, coordinate merge order; tests cover Bookmarks fallback and pin restoration.
- **File/export/publish security** → explicit native selections/destinations, bounded transport/private cleanup, same-origin API, no page-chosen host filesystem paths; preserve one-time publish credentials and ambiguity. Same OS account remains trusted; no claim of sandboxing a compromised local server/account.

## Migration Plan

Ship through normal plugin/package generation after approval; enable Lavish explicitly, with Browser separately enabled. Keep Lavish off by default and preserve all current routes/preferences until enabled. Disabling while Browser stays enabled detaches native control, removes hiding style and restores the **same retained page** to full editor without a session reload/end; preserve its queue and revoke native callbacks. Browser off retains Browser's existing close/release behavior. Never stop the Lavish server or agent on disable. Source rollback/disable restores the old external opener and removes only owned integration resources; no Crew/Lavish installation edit to undo.

## Follow-ups outside this change

- **Lavish upstream:** versioned artifact-only/embed presentation and host bridge for transcript/queue/drafts/mode/snapshot/reload/receipts, plus explicit reviewer attach/ownership. That removes reliance on private lexical bindings. No upstream change is required for the proposed audited-version adapter.
- **Crew:** optional versioned presentation-kind/session/source hint rather than display-label inference, accurate in-app/fallback help, and structured URL publication for custom ports/MagicDNS. Current `crew show` loopback-label relay needs no change for the requested 4387 route; direct Lavish CLI external opens and MagicDNS-only output are not interceptable through it.
- **Herdr native:** system-wide/terminal arbitrary URL interception, full webview accessibility/IME, remote command/via forwarding and missing general file-dialog APIs are separate product/platform work; do not patch native code to satisfy this plugin.
