# Tasks

Each numbered group maps to the same-position PR Implementation outcome. Groups 1–3 are delivered. Group 4 retains explicit qualification gaps; native hardware/dialog and human-site proof are not inferred from code completion or prototype results.

## 1. Minimal isolated launcher built and packaged by existing CI

- [x] 1.1 Author the minimal Windows C# launcher with bounded versioned launch input, fixed browser-argument construction, explicit desktop DACL and restricted CRT/OS handle inheritance; verify malformed config, quoting, extra inheritable handles and sandbox-preserving desktop access with focused tests.
- [x] 1.2 Make browser job membership atomic at process creation, enforce non-inheritable kill-on-close ownership and private parent-EOF supervision, and close every owned native resource on failure; verify forced termination at desktop/job/create/resume/ready boundaries leaves no owned processes or named desktop, including the prototype's pre-assignment gap.
- [x] 1.3 Add the compiler adapter and normal build/ownership-manifest/deploy mappings without checked-in binaries or runtime compilation; verify `npm run build`, packaged-helper execution, failed/missing compiler cases, relocated deployment and platform-specific build fixtures.
- [x] 1.4 Register launcher/build regressions with existing Windows/Ubuntu CI discovery and document the reviewed helper protocol, DACL, handle/cleanup boundaries and supported architecture in Browser guidance; verify targeted discovered tests and generated payload hashes, without changing CI readiness policy.

## 2. Windows service owns headed browser through the private pipe

- [x] 2.1 Integrate packaged-helper startup on supported Windows with separate helper/browser identities, atomic readiness and private CDP 3/4; verify genuine headed arguments, no debugger listener or identity overrides, bounded startup and no arbitrary helper/CDP endpoint using targeted service/transport tests.
- [x] 2.2 Extend guarded ownership and mode/lifecycle handshake, bumping the companion protocol for incompatible metadata, and preserve explicit old-worker recovery; verify old live workers refuse acquisition without replacement and compatible workers preserve the private profile.
- [x] 2.3 Preserve eight-page ownership, hidden-tab leases, 45-second app abandonment and last-tab/disable shutdown with bounded job teardown; verify worker/helper/browser/app failures and uncertain/PID-reused ownership retain evidence rather than killing foreign processes or deleting profiles.
- [x] 2.4 Document actual launch flags, ordinary GPU/background scheduling behavior and updated owner recovery as this integration lands; verify both installed engines render two local fixture streams and forward input through the real packaged service, with normal/forced cleanup receipts.

## 3. Honest headless fallback through existing feedback only

- [x] 3.1 Select headless on non-Windows/unsupported separate-desktop capability before launch, allowing Windows fallback only after proven safe pre-navigation cleanup; verify unsupported platform/architecture, atomic-job capability refusal, missing/tampered helper, unsafe ownership and post-navigation failure classifications with focused tests.
- [x] 3.2 Carry authenticated effective mode and bounded fallback reason through startup and existing Requirements/notice/error surfaces, including GUI-local checks from remote spaces; verify concise fallback feedback without menu, empty-tab message, toolbar, layout or new banner changes.
- [x] 3.3 Update Browser setup/security/platform guidance and the deferred note to distinguish implemented behavior, historical prototype evidence and continuing site refusals; verify profile/pipe preservation, explicit retry/external-open behavior and no automatic navigation/input replay in targeted fallback regressions.

## 4. Integrated headed streaming and dialog restrictions retain native coverage

- [ ] 4.1 Add an opt-in integrated headed Browser native runner using disposable App/Core and both engines, with default-desktop HWND/taskbar/foreground observers and actual shell/Alt-Tab recordings from before launch through teardown; verify two panes, startup/promotion, hidden-tab switching, reload/restart, sleep/resume and crash paths with zero observed browser exposure or focus theft and disclosed observer gaps.
- [ ] 4.2 Keep capture/focus/input correct on the owned desktop and cancel/refuse unsupported native-dialog paths without exposure; verify every Quality and 75/100/125/150% page Zoom at available 100/130% app zoom, actual rasters, OOPIFs, hover/edit/wheel/drag, saturated release/ACK, old-frame resize, popup/alert/auth/print/chooser/download paths and coherent visible frame replacement using targeted existing/new fixtures.
- [ ] 4.3 Carry out the design's human-only Google search, currently Cloudflare-protected page and DuckDuckGo session in the actual streamed tab for each engine with fresh and reused owned profiles; record content/result navigation, human-completed checks when presented, honest webdriver/flags and exact refusals or missing proof privately, never automate challenge choices or claim passive visits prove completion.
- [x] 4.4 Update testing guidance and qualification limits with actual results and unavailable hardware/site/dialog proof, and verify all started App/Core/browser/helper/observer/server instances are stopped with independent zero-owned-process/desktop receipts before handoff; report unresolved human/site gaps without ticking unfinished work or weakening containment/no-stealth requirements.
