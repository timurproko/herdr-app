# Lavish review plugin

Enable **Settings → Plugins → Browser**, then **Lavish**. Both are off by default;
Lavish never enables or installs Browser for you. The reviewed integration currently
supports **lavish-axi 0.1.96**. An unrecognized editor remains a full editor rather
than receiving native mutation controls.

## Delivered review and annotation controls

Inside Herdr, `crew show page.html` already publishes a preview label without opening
a system browser. With both plugins enabled, its exact loopback
`http://127.0.0.1:4387/session/<16-hex-key>` link opens a normal **Browser** tab.
Status-bar reopening focuses that same proven page, including across spaces on this
GUI client. Remote direct-SSH previews use a review-owned tunnel lease; no remote
browser launches. Command/via connections remain unsupported, never local fallbacks.

The Browser pane header shows a centered **Lavish** role chip, using the same
component as Crew/Ship/Scout/Review headers. Ordinary Browser panes have no chip.
The artifact occupies the streamed page area, without Lavish's own header or
Conversation column. Herdr's right sidebar temporarily shows **Conversation**:

- Agent/person history, with Earlier/Later controls and More/Previous text for long messages, keeping each read and native render bounded.
- A native message field (16,000 characters per draft) and the first 20 queued items, with an explicit full-editor notice for larger queues. The complete vendor queue, not only its displayed subset, is sent.
- Agent presence, vendor failure/takeover notices, **Send to Agent** and **Send & End**.
- **Annotate** immediately below the header, in Git's tab-row position. Its desired state and the page's Ctrl/Cmd+I shortcut stay synchronized. Click an element or select text in the streamed artifact; Lavish's inline card queues the original target context into Conversation. Queued notes can be removed explicitly.
- **Attach images** uses a GUI-local OS chooser, never the selected agent machine or Feedback's global image state. Native readiness/error/removal/explicit-retry rows reflect the retained editor's controller. PNG/JPEG/WebP signatures, regular-file reads, advertised caps (at most four images and 10 MiB each), and ordered 20 KiB chunks are checked before vendor upload. Cancellation/stale context cannot send; temporary private chunks are removed after the action.
- An uncertain operation preserves unconfirmed text separately. Read the resulting
  queue/history before deliberately restoring or resending it; Herdr never retries
  a send automatically.

Sending uses the same server and queue as the editor. The agent continues using
`lavish-axi poll` and `reply`; Herdr does not consume the agent's poll endpoint.
Send & End preserves Lavish's terminal-batch semantics and user-ended attribution.
Closing the pane or disabling Lavish does not send End or reopen a session.
Closing its owning Browser page can lose never-sent work, as in Lavish itself.

**Show full Lavish editor** restores the same retained page without reloading it,
so its local queue remains available. Disabling only Lavish does the same; Browser
keeps running until its ordinary lifecycle releases the page. Disabling Browser
retains Browser's normal close/release behavior. Generic previews and Lavish links
opened while Lavish or Browser is off retain today's external-open behavior.

## Sidebar and privacy

The shared contextual-sidebar resolver gives a verified Lavish pane priority over
Bookmarks. An ordinary Browser pane gets Bookmarks when available; leaving Browser
restores the unchanged Files/Git view, visibility and session pin. Sidebar focus
keeps its exact source pane in mixed tabs. The sidebar selection and chip are
presentation, never permission to act on a different review.

Browser owns the sole page/service. A page-scoped, authenticated control socket
allows only that review's native actions, not navigation, arbitrary evaluation,
filesystem reads or host commands. A bounded, expiring `custom.lavish.tabs` shared projection contains only pane/tab,
machine/session IDs and non-secret instance/epoch facts. Native sessionStorage
is isolated by mod context and cannot carry this cross-mod identity. Broker
credentials come from Browser's existing private service record and a live,
page-restricted handshake; they never enter that projection. Transcripts and
drafts stay in the retained browser and native view memory, not shared.json or
portable preferences.
The same OS account and local Lavish server are trusted; this is not protection
against a compromised account/server.

## Honest limits and next slices

Lavish has no supported content-only review URL: its artifact endpoint requires
expiring load tokens and omits the chrome that owns drafts and events. This
integration hides reviewed chrome through a narrow adapter while retaining its
client, iframe sandbox and safety overlays. It does not patch the installed Lavish
package, strip security headers or create a second reviewer. An external review
window can take over artifact tokens; drafts are not shared across windows.

The **Conversation header menu** remains the next open outcome in PR 177.
The native image chooser uses Windows Forms, macOS's standard chooser, or Linux's
`zenity` (single selection per opening on Linux; repeat to add more). Missing OS
support reports a refusal; use the full editor instead. Windows native proof
substitutes the chooser only, exercising actual validation/chunks/upload/send;
physical chooser interaction and other-platform dialogs are not runtime-proven.
Use the full editor for advanced Layout issues/Revisions/whiteboard drawers.
Browser's general file-picker/download restrictions, pixel-stream accessibility,
IME and latency limits still apply. No launch, frame-pipeline or Browser-menu
changes are included.

Only Herdr's existing preview-label opener is routed. A direct `lavish-axi` command
that opens its own system browser, arbitrary OS/terminal URL clicks, non-default
ports and MagicDNS-only Crew output are not intercepted. A stable versioned Lavish
embed/host API and structured Crew presentation metadata are separate follow-ups.
