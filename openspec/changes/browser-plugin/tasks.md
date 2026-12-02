# Tasks

## 1. Browser ships as an optional licensed plugin through generated customization packages

- [x] 1.1 Add off-by-default Browser declaration, plugin-owned mod/panel mappings and GUI-local prerequisite checks; cover enable defaults and local-only checks with plugin-harness tests.
- [x] 1.2 Register the feature, plugin consumer and deployed runtime outputs in customization.json using tools/plugins.mjs generation; assert packaged entrypoints, facade boundaries and implementation isolation with focused package tests and npm run build.
- [x] 1.3 Retain upstream MIT text byte-for-byte, source URL and revision beside adapted code and in generated output; add package assertions excluding upstream installer, MCP and agent tools, and document provenance plus installation/enable prerequisites.

## 2. A guarded GUI-local companion owns private browser transport, storage and teardown

- [ ] 2.1 Implement self-contained local Node service with owned-child launch arrays, Chromium CDP pipe, authenticated random-loopback UI bridge and per-tab target restrictions; add focused pipe/protocol, Origin/authentication, payload-bound and cross-tab refusal tests.
- [ ] 2.2 Implement exclusive owner locking, private profile/state, bounded readiness and request deadlines, exact-token renewal/release and last-session shutdown following previews; add fake-process tests for startup races, timeouts, disabled generations, late replies and failure cleanup.
- [ ] 2.3 Implement bounded distinct atomic frame files under the resolved app-home frame directory with safe ownership-aware pruning; cover write failure, protected-layer rotation, reload, stale cleanup, oversized frames and path/symlink refusal in service tests.
- [ ] 2.4 Connect a mounted lifecycle owner to actual open Browser tabs so hidden tabs stay alive, normal close releases promptly, disable releases all sessions and crash lease expiry stops abandoned children; add multiple-tab/mount/reload tests and document leases, private storage and same-user security limits.

## 3. Open Browser creates central tabs with address input and screencast interaction

- [ ] 3.1 Consume generic plugin menu contributions in palette and + menu, including frozen footprint and Recent/disable/destination revalidation; add focused production-model tests without importing Browser implementation into feature consumers.
- [ ] 3.2 Implement plugin-owned tab.new opening helper, unique page identity, blank address focus and optional script url prop; cover repeated opens, unsupported URLs, missing destination and disabled/restored/script-created tabs.
- [ ] 3.3 Adapt upstream navigation, SVG/JPEG image layering and pointer/wheel/key/clipboard forwarding through the guarded transport using panel-kit UI; cover URL normalization, resize coordinates, keyboard editing, clipboard actions, disconnect deadlines and no uncertain-input replay.
- [ ] 3.4 Document exact Settings → Plugins → Browser, palette/+ opening and tab.new URL-prop steps; run only the new tab/menu/input tests and relevant existing plugin UI, palette and + menu regression tests.

## 4. Browser tabs expose measured FPS with a host-tuned interval and documented limits

- [ ] 4.1 Add one frame-interval constant starting at upstream's 250 ms and muted rolling published-frame FPS; unit tests must cover distinct-frame counts, elapsed-time math, idle zero, stale frames and navigation resets.
- [ ] 4.2 Add an opt-in disposable App 0.1.18 proof runner with deterministic animation/input workload and isolated app/profile/frame paths; assert real tab.new opening, URL/address navigation, input, resize, independent tabs, disablement, last-tab shutdown and bounded files, with cleanup receipts outside the checkout.
- [ ] 4.3 Compare the 250 ms baseline with 125 ms and a lower interval if stable in the disposable host; record versions, viewport, duration, received/published FPS, responsiveness and blanking, select the lowest demonstrated stable value of the single constant and report unavailable evidence honestly.
- [ ] 4.4 Publish measured results and evidence boundaries with IME caveats, unsupported file-picker/uploads and blocked downloads; run targeted FPS/service/UI/package regressions, preserve shutdown receipts and hand off the pushed draft without waiting for CI or marking it ready.
