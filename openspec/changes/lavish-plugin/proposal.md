# Proposal

## Why

Lavish reviews currently leave Herdr for the system browser, separating the artifact from the agent's workspace. The existing Browser screencast tab can host the review while a native Conversation panel provides feedback without duplicating Browser's service or modifying Lavish/Crew.

## What Changes

- Add an initially disabled Lavish plugin in Settings → Plugins, requiring Browser to be enabled explicitly; never auto-enable another plugin.
- First deliverable slice: route existing Lavish preview requests/status-link clicks into one reused Browser tab per source machine/session, display artifact content through a compatibility-checked chrome-hiding adapter, and provide native conversation history, message input, Send to Agent and Send & End, with Lavish identified by the existing pane role-pill component.
- Subsequent outcomes in this change: image attachments and native Annotate switch in the row occupied by Git's Open/Closed controls; then the Conversation header's standard three-dots menu with Editing path/Copy, Reload artifact, Copy DOM snapshot, Export standalone HTML, Publish link and destructive End session.
- Reuse the browser-bookmarks contextual-sidebar mechanism with higher priority for a verified Lavish Browser pane; preserve ordinary Bookmarks and Files/Git defaults/pins.
- Keep one retained Lavish reviewer chrome as the protocol/draft owner. Hide its header and Conversation visually, not its safety overlays or iframe sandbox. No supported standalone artifact-only review URL exists in inspected Lavish 0.1.96.
- Fail closed on incompatible chrome, stale identity or navigation. Explain unsupported features and offer deliberate full-editor/system-browser recovery, rather than silently losing feedback or exposing a generic page-evaluation API.

## Capabilities

### New Capabilities

- `lavish-review`: optional routed Lavish review sessions, native conversation, annotation/attachment controls, and user-driven review menu operations using an existing Browser-owned page.

### Modified Capabilities

- `browser-tabs`: clarify the original Browser scope guarantee to permit separately enabled integrations while preserving Browser's own no-agent-tools/no-native-change boundary.

## Impact

- New `src/plugins/lavish/` declaration, native Conversation mod and packaged helpers; plugin/layout registration in `customization.json` and `src/appearance/layouts/Custom.json`.
- Narrow routing hook in `src/features/workspace-status/main.js`, including its cached open path; owned review-tab/session mapping and preview tunnel leases.
- Small, allowlisted Browser integration dispatch in `src/plugins/browser/mod/` and `src/services/browser/service.cjs`, backed by Lavish-specific adapter code outside the frame/launch/menu implementations. No second browser worker.
- Dependency: browser-bookmarks, coordinated with terminal t1vn, must establish the generic contextual resolver before implementation is rebased onto it. No launch, frame-pipeline or Browser-menu-polish scope.
- Installed Lavish 0.1.96 is the source-audited compatibility baseline, not a public SDK guarantee. No edits to lavish-axi, Crew, native Herdr/Core or installed output. Future stable embed/bridge support and broader URL publication are upstream follow-ups.
- Targeted protocol/routing/sidebar/adapter tests and disposable native UI evidence after screen-time coordination; no full local suite, deployments to the person's live app, or external publishing during validation.
