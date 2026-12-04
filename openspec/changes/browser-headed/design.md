# Design

## Context

See `proposal.md` for motivation. Production in `src/services/browser/service.cjs` directly spawns headless Edge/Chrome, hands CRT descriptors 3/4 to `Pipe`, and publishes an authenticated page-scoped bridge. Each owned pane creates a top-level page window (`newWindow:true`); simply dropping headless is unsafe. The current lock tracks worker/browser PIDs, startup and authenticated replies require protocol 2, and the app lease is 45 seconds. Build/deploy already owns `lib/browser/` under `.customizations/runtime/`; CI's Windows/Ubuntu `npm run test:ci` invokes `tools/build.mjs` before test execution.

The person has selected option 1 from `docs/planning/browser-headed-follow-up.md`. No approval to implement is inferred until this plan is approved. The three-dots menu and empty-tab message remain outside this change, including incidental rewrites or new mode entries.

### Evidence boundary

The prior disposable separate-desktop prototype used CreateDesktop, suspended creation with `STARTUPINFO.lpDesktop`, restricted inherited CDP handles and a kill-on-close Job Object before resume. Chrome 158.0.8127.107 and Edge 158.0.4370.45 produced real GPU/WebGL pixels, two raw streams around 27–29 frames/s, pointer/key/text/wheel input, page windows, popup targets and alerts. Normal and forced-launcher exit repetitions left no browser processes or named desktops. `navigator.webdriver` stayed true. No new default-desktop Chrome-class HWND or taskbar UIA peer was observed, with 32–37 ms observer gaps.

Those results do NOT establish integrated Herdr presentation, Google reCAPTCHA completion, any human-solved Cloudflare/DuckDuckGo challenge, universal site acceptance, actual Alt-Tab behavior, every broker/native dialog, production DACL correctness or every crash boundary. Passive fresh-profile Pravda/DuckDuckGo content loads were sequential and do not identify the site's deciding signal. The screenshot supplied with this task shows Google's challenge, not its successful completion. Prototype file-chooser interception and a 401 navigation are limited evidence, not full dialog proof.

Create-then-style is rejected: 20 Chrome starts produced 40 actual taskbar peers lasting about 21–131 ms. A delayed polling guard exposed the creation race. Hidden/minimized windows and protocol-hidden targets stalled capture/input. These are not fallback containment mechanisms. Raw CDP FPS is not Herdr visible FPS.

## Goals / Non-Goals

**Goals:** genuine installed headed Edge/Chrome on an owned non-input Windows desktop; zero browser-window/taskbar/Alt-Tab exposure and no focus theft on the person's desktop; private pipe/profile; bounded owner-only cleanup; unchanged streamed input/capture contract; truthful unsupported-platform fallback.

**Non-goals:** stealth of any kind, UA/client-hint overrides, fingerprint patches, injected automation-hiding scripts, webdriver suppression, challenge recognition/answers/services, personal profiles or transferred clearance cookies, arbitrary CDP/eval APIs, extensions/download manager, browser installation, Herdr/Core changes, system browser automation or universal site/FPS promises. Existing fixed clipboard/cursor/title reads remain narrow operations, not an excuse for page patching.

## Decisions

### 1. Minimal built launcher, not the experimental executable

Author a small C# Win32 interop program under `src/services/browser/` and an explicit compiler/build adapter under `tools/`. It only validates launch configuration, creates the isolated desktop and browser job, forwards the inherited private CDP endpoints, reports bounded lifecycle metadata and supervises cleanup. It does not interpret CDP, inspect sites, run arbitrary shell commands, inject code or download dependencies. Use the existing in-box .NET Framework compiler, analogous to the Trello console shim, but compile this helper during the customization **build**, not first navigation. Treat interop signatures/struct packing, pointer sizes, command quoting, handle lifetimes and error paths as security-review items.

The normal Windows `npm run build` emits the helper under generated `dist/lib/browser/` with an ownership hash in `bundle.json`; guarded deployment installs it beside the worker. Map source/compiler inputs explicitly in the existing packaging model. No checked-in binary, runtime compiler, new service, elevation, PATH-based helper lookup or source-checkout dependency. Windows CI compiles and exercises the exact packaged helper; Ubuntu checks non-Windows packaging/fallback without requiring a Windows compiler. Preserve ordinary build fixtures by making platform inputs explicit and testing both manifests, not pretending a source `.cs` file is a deployable `.exe`.

Initial qualification targets Windows x64, matching the prior prototype. Unsupported architecture/OS capability is detected before browser creation and uses the disclosed headless fallback; no untested ABI is silently called. Missing/tampered packaged helpers or compiler failures are actionable build/install errors, not success disguised as fallback. No CI policy/readiness changes are needed: integrate tests into existing discovery/build.

### 2. Desktop and handle security review

- Create a cryptographically random per-owner desktop in the current interactive window station, never reuse or adopt another desktop. Use an explicit reviewed DACL limited to the current logon identity and SYSTEM with only necessary rights; verify browser sandbox children still work. Do not grant Everyone access, edit the existing input desktop/window-station DACL, disable Chromium's sandbox or request elevation. Desktop isolation prevents presentation, not compromise by the trusted same OS account.
- Set the desktop in `STARTUPINFOEX` **before** browser code executes. Never call SwitchDesktop, SetThreadDesktop on the UI, hooks, remote-thread injection, post-show styling, hiding or minimization as containment. The browser may have normal visible windows on its own desktop.
- Build a fresh browser CRT descriptor table containing only validated CDP 3/4 and required safe NUL standard handles, with `PROC_THREAD_ATTRIBUTE_HANDLE_LIST` limiting OS inheritance. Do not copy the prototype's entire inherited descriptor table. Parent sentinel/status channels, desktop/job/process handles and unrelated worker handles must not reach Chromium; job handles must never be inheritable by children. Test malformed tables and accidental extra inheritable handles explicitly.
- Accept only a bounded versioned configuration from the owned worker: absolute discovered browser executable, validated private profile location, owned launch identity and bounded display scale. Build a fixed browser-argument allowlist, with correct Windows quoting; do not accept arbitrary raw commands, browser arguments, debugger ports, extensions or initial user URLs in the helper protocol. Navigation stays in the existing validated service path after startup.
- Keep CDP descriptors end-to-end private. Preserve `Pipe`'s framing/limits and the authenticated loopback **UI bridge**, which is not a debugger listener. No DevTools TCP fallback or general-purpose native helper endpoint. Bounded status identifies owner, helper/browser PID plus process creation identity, desktop name, mode and startup/cleanup phase; never cookies, URLs, capability secrets or page content in public logs.

### 3. Crash-safe launch and cleanup, including the prototype's gap

The prototype's suspended-create then AssignProcessToJobObject ordering has an unproven crash gap: killing the launcher between those calls could strand a suspended browser. Production will use the Windows process-creation **job-list attribute** together with the restricted handle-list attribute, so the browser is born inside the already configured kill-on-close job. Create suspended, verify job/desktop association, publish owner metadata, then resume. Do not ship the non-atomic prototype ordering. If atomic job assignment is unsupported, classify separate desktop as unavailable before browser creation; an uncertain failed creation must be cleaned and proven dead before any fallback or retry.

Helper owns the only job handle, does not allow breakaway, and watches a separate private parent-liveness channel (not inherited by the browser). EOF/worker death closes the job and ends the helper even if no JS cleanup runs; launcher termination itself closes the job in the kernel. A deadline also bounds startup before the liveness channel is armed. Test parent death at every startup phase, especially around CreateProcess and resume. If nested jobs/sandbox subprocesses cannot stay contained, refuse without disabling sandbox or allowing escape.

Normal stop attempts `Browser.close`, waits boundedly, then terminates only the owned job if necessary and waits for active-process count zero. Close all process/thread/attribute/pipe handles and CloseDesktop after children exit. Windows releases the named desktop when its last handles/users disappear, including helper crash. Independently enumerate desktops and owned process identities to prove disappearance, rather than considering CloseDesktop alone sufficient. A crash can mean asynchronous teardown: retain ownership evidence until independently proven gone.

Extend lock metadata to distinguish helper from browser and include exact owner/creation identities. Never treat helper PID as browser PID, kill by executable name, adopt a random live worker, delete uncertain profiles or erase locks while an owned descendant could remain. Existing incompatible-worker recovery remains explicit close-all-tabs/wait/reopen; bump protocol if the mode/lifecycle handshake requires it. Old live workers do not become silently headed. Preserve eight pages, 45-second app lease, hidden-open-tab ownership, last-tab/disable shutdown and conservative frame/profile recovery.

### 4. Genuine browser integration and fallback

On supported Windows, remove only `--headless=new` from the headed launch; keep genuine installed browser identity, private persistent profile, private pipe and ordinary GPU selection. Use only necessary ordinary background scheduling switches if integrated capture proves they are needed (`disable-backgrounding-occluded-windows`, `disable-renderer-backgrounding`, `disable-background-timer-throttling` were tested). Do not add automation-suppression, software-renderer or GPU-blocklist overrides. Record actual launch flags and honest webdriver/browser-version diagnostics in private proof receipts; never falsify identity.

Keep Page/Target behavior narrow; do not permanently enable Runtime/Network/DOM/Debugger/Log to influence acceptance. Requalify Page.bringToFront/focus on the owned desktop with no input-desktop switch or stale-pane focus restoration. Preserve per-pane windows, resize generations, Quality/page/app zoom mapping, OOPIF root hit testing, bounded cursor reads and release/ACK lanes. Keep popup-target closure, file-chooser interception and download denial. Exercise startup/first-run/promotion, alerts/auth, print and applicable OS/broker dialogs; unsupported native dialogs must fail or be cancelled safely, never be surfaced on the person's desktop as a workaround.

Non-Windows and positively unsupported separate-desktop environments keep the existing headless browser, same private profile/pipe and explicit system-browser alternative. Only a proven pre-launch capability failure, or completed/proven cleanup before any navigation, permits Windows fallback. A security/integrity error, ambiguous ownership, leaked desktop/process, or post-navigation failure is an error requiring explicit recovery, not an automatic relaunch or replay.

Publish a bounded authenticated effective-mode/fallback reason consistent with startup metadata. Reuse existing Browser Requirements detail and existing notice/error/reconnect plumbing for concise truthful fallback text such as “Headless fallback on this platform; some sites may refuse Browser.” No new menu entry, toolbar badge, banner, empty-tab copy or layout surface. The Requirements check runs GUI-local even from remote spaces; do not claim a probe has launched/qualified the desktop if it only checks platform/helper availability.

## Validation and human site acceptance

### Automated and integrated proof

Targeted unit/model tests cover build mappings/hash ownership, platform selection, argument allowlist/no stealth/debugger port, malformed config/handle inheritance, job-list ordering, failure injection, owner/protocol/mode agreement, multi-tab lease cleanup and explicit fallback/error behavior. Add Windows native launcher tests using disposable profiles/local fixtures through the **packaged** helper, and Linux fallback tests to the existing CI plan. No external live-site challenges in unattended CI.

Add an opt-in integrated Browser native fixture, reusing existing disposable App/Core and capture/input runners. Exercise both Edge and Chrome; two panes and popup attempts; hidden Herdr tab/switching/reload/restart; last-tab and disable; browser/helper/worker/app crash; sleep/resume; startup and promotion/dialog paths. Keep one observer on the person's desktop from before helper spawn until teardown: track browser process tree and all newly appearing Chrome-class HWNDs (including broker/untracked windows), UIA taskbar peers, foreground changes, and actual taskbar/Alt-Tab recordings. Record sampling gaps and OS/browser versions. Native rendering, not only raw pipe ACKs, must work. Any observed browser window/taskbar peer/Alt-Tab entry/focus theft is a containment failure, not a tolerated blip.

Re-run all Quality and 75/100/125/150% page-zoom grid/OOPIF cases at available 100/130% app zoom, recording OS DPI and actual raster sizes; check hover/edit/wheel/drag, saturated down/up, old-frame resize and coherent-visible replacement. Unavailable physical 125/150% monitors and mixed-DPI hardware stay explicitly unverified. These checks protect existing behavior; no new FPS claim or pacing change is implied.

For cleanup, inject termination after desktop creation, job setup, atomic child creation, before/after resume and after ready; test launch denial, invalid path, failed pipe and CDP timeout. Receipts must show zero owned descendants and named desktop absent after normal and forced exits, with persistent profile marker preserved. Stop every disposable App/Core/browser/helper/observer/server before handoff; keep proof pictures, profiles and scratch in the crew task folder, not project edits or public source.

### Human acceptance session: required, not agent challenge solving

1. Arrange a person at the **actual integrated Herdr Browser tab** after implementation. Use fresh owned test profiles, then restart/reuse the same profiles. Record browser/OS/build, effective headed mode, ordinary launch flags, honest webdriver, timestamp/network context and bounded before/after screenshots/receipts privately. Do not use the person's normal browser profile, copy cookies, change IP/proxy to evade a check, automate challenge choices, or infer answers from pictures.
2. In Google, the person enters a benign search and opens a result. If reCAPTCHA appears, only the person operates it via the streamed UI; success requires normal results and follow-up navigation, not a checkbox click or input ACK alone.
3. Visit a currently Cloudflare-protected page (the prior Pravda page is the initial candidate; record the actual URL and whether Cloudflare is present). The person handles any presented check through the stream; success requires the protected page's actual content and a subsequent link/reload, not just the “Verifying” page disappearing.
4. In DuckDuckGo, the person submits a search and opens a result, handling any check themselves. Record actual content/navigation and any repeated loop/refusal. Test both supported engines and keep outcomes separate; acceptance in one does not certify the other.
5. Close/restart the owned browser and repeat navigation with the same profile to measure ordinary cookie persistence separately from fresh-profile success. Do not manufacture/transfer clearance or require that a site honor it forever. A matched headless baseline may passively record refusal using another fresh owned profile; never deliberately provoke challenges or repeatedly retry to obtain favorable evidence.

If no challenge is presented, report **content/search works; human challenge completion not exercised**, not “CAPTCHA fixed.” If no person is available, a site is unreachable, or checks still loop/refuse, record the exact gap and stop claiming that part is proven; request the missing human session or a plan decision rather than substitute automated solving, stealth, or passive prototype results. The intended acceptance is usable human Google/Cloudflare/DuckDuckGo browsing without stealth, but sites retain the right to refuse webdriver/private-profile traffic. Do not tick unfinished integration tasks or claim universal compatibility.

## Risks / Trade-offs

- [Websites still reject honest pipe automation or network reputation] → No compatibility guarantee; human checks above, exact refusals recorded, existing explicit system-browser alternative retained. The change is not a bypass.
- [Native interop/handle bug or launch-time crash leaks a process/desktop] → Atomic job membership at creation, strict inheritance, parent EOF supervision, staged failure injection and independent cleanup evidence; block headed release if unresolved.
- [Desktop DACL or nested jobs break Chromium sandbox/GPU] → Qualify both engines with sandbox intact; never relax sandbox/security to obtain frames; pre-launch unsupported capability may fall back truthfully.
- [Broker/dialog escapes desktop or steals focus] → Observe default desktop/actual shell UI for each supported path, block or cancel unsupported actions, no polling-style concealment. An uncontained path is blocking, not an “unverified but safe” claim.
- [Rendering throttles, coordinates drift or GPU resource cost rises] → Ordinary scheduling controls only where justified; native matrix and two-pane capture checks, keep existing bounds/pacing and distinguish raw capture from visible updates.
- [Packaging/migration runs stale helpers or workers] → Source-built hashed deployment, paired versioned handshake, explicit incompatible-worker recovery, no replacement over uncertain live ownership.
- [Finite observer cadence misses a flash; hardware unavailable] → Desktop-before-execution is the architectural gate, recordings/sampling are supporting evidence with gaps disclosed; state untested hardware/dialog cases rather than certify them.

## Implementation qualification notes

The implementation also refuses elevated Windows tokens before desktop/browser
creation: Chromium may otherwise de-elevate through Explorer outside the owned
job/desktop. A read-only token preflight feeds the existing Requirements surface.
Elevated CI runners compile/package and test that refusal, explicitly not certifying
normal-user native isolation there; local normal-user native qualification remains
separate. No permissions, account or service configuration is changed.

Normal stop includes bounded browser/process grace before job teardown for ordinary
profile flushes. Local site-set cookies (not clearance) are tested across normal
restart. Windows metadata publication retries only its unchanged owned atomic rename,
never browser creation, navigation or input; malformed process identities and
unknown temporary files remain refusals.

Human Google/Cloudflare/DuckDuckGo challenge completion remains pending as directed
by the coordinator; its absence does not stop implementing/reporting the other work.
Physical sleep/resume and unexercised OS/broker/promotion dialogs remain unverified.
Strict native image-coherence samples are reported even when they fail; this change
must not hide image-stream rewinds by changing the existing pacing or test results.

## Migration Plan

Publish the complete plan first and stop for approval. After approval, deliver the four outcome groups in order, landing each group's tests/docs with it. Build/deploy only through existing customization tooling; do not restart the person's desktop or install a browser. Existing old live companions keep the explicit compatibility recovery, and durable private profiles/display choices remain untouched.

Update `docs/BROWSER.md` and the deferred note to distinguish the approved implementation from historical prototype evidence only when code lands. Document supported Windows architecture, fallback, retained restrictions, security review and actual qualification results. Rollback uses the prior customization payload after owned Browser tabs are explicitly closed and cleanup confirmed; preserve the profile, never downgrade over an uncertain live worker or replay navigation/input. Any change to containment, stealth prohibition, ownership or scope requires a new plan decision, not an implementation workaround.
