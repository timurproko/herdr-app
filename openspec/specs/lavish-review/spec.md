# lavish-review Specification

## Purpose

Let people review Lavish artifacts inside existing Browser tabs and send feedback through a native Herdr Conversation panel without changing the agent's Lavish polling protocol.

## Requirements

### Requirement: Optional Lavish routing
Lavish SHALL be an independently switchable, initially disabled Settings plugin. With Lavish and Browser enabled, existing Herdr preview opens for validated loopback Lavish session URLs SHALL open or focus a Browser tab for that source machine/session. Disabled Lavish SHALL preserve today's external-open behavior. Browser SHALL NOT be enabled automatically.

#### Scenario: Agent publishes a review
- **WHEN** an agent publishes a valid 127.0.0.1:4387 session URL through the existing preview labels and both plugins are enabled
- **THEN** Herdr opens that review in its existing Browser plugin without a system-browser launch or another browser service
- **AND** opening that same review again focuses its proven existing tab rather than creating another reviewer owner

#### Scenario: Disabled or unrelated preview
- **WHEN** Lavish is disabled or a preview URL is not a validated Lavish session candidate
- **THEN** the existing preview opener remains unchanged, including cached links and remote forwarding
- **AND** labels naming a preview Lavish alone grant no integration authority

#### Scenario: Browser disabled
- **WHEN** Lavish is enabled but Browser is disabled
- **THEN** existing external preview opening remains available and Requirements explains that Browser must be enabled for in-app review
- **AND** no browser companion is started or plugin preference changed implicitly

### Requirement: Content-only review with retained protocol ownership
An integrated review SHALL show the artifact without Lavish's header or Conversation column while retaining one logical reviewer, the artifact sandbox, drafts and session events. Incompatible pages SHALL retain a usable full-editor recovery path rather than silently presenting a broken content-only view. Documentation SHALL distinguish adapter-hidden chrome from a vendor-supported embed URL.

#### Scenario: Compatible session loads
- **WHEN** a compatible Lavish review loads in an owned Browser page
- **THEN** only its artifact and necessary review/safety overlays occupy the streamed page area, with conversation in Herdr
- **AND** sidebar recreation and tab switching do not load a second session page or discard the original page's unsent queue

#### Scenario: Unknown page or version drift
- **WHEN** the server, session identity or chrome contract cannot be established or changes during navigation
- **THEN** native mutations stop and actionable full-editor recovery is shown
- **AND** no security headers, sandbox permissions or foreign page restrictions are weakened

### Requirement: Contextual native Conversation
A verified active Lavish Browser pane SHALL select a native Conversation sidebar using shared panel presentation and contextual-sidebar arbitration. Ordinary Browser panes SHALL retain Bookmarks when enabled. Leaving a Lavish pane SHALL restore ordinary sidebar behavior without overwriting Files/Git defaults or their session pin. Sidebar selection alone SHALL grant no session action authority.

#### Scenario: Switch between review and browsing
- **WHEN** the person switches from an integrated Lavish tab to an ordinary Browser tab and then an agent tab
- **THEN** the sidebar shows Conversation, Bookmarks when enabled, and the previous Files/Git state respectively
- **AND** stale Conversation callbacks cannot send to the new selection or another machine

#### Scenario: Multiple panes and missing identity
- **WHEN** a split tab changes its active pane or a Lavish pane loses verified identity
- **THEN** the sidebar follows only the unambiguous active pane and ordinary contextual fallback
- **AND** a cached title, URL string or remembered sidebar state cannot authorize a session operation

### Requirement: Lavish pane role chip
A verified Lavish Browser pane SHALL display a Lavish chip through the same role-pill component and centered header placement used by agent roles. Ordinary Browser panes SHALL display no Lavish chip. Missing, stale or disabled integration identity SHALL NOT label an unrelated pane.

#### Scenario: Review and ordinary Browser headers
- **WHEN** a compatible Lavish review is active and the person then opens an ordinary Browser page
- **THEN** the review's Browser pane header shows Lavish in the shared role-pill style and the ordinary Browser header has no such chip

### Requirement: Native feedback with unchanged agent delivery
Conversation SHALL show the session's agent/person history, draft field, queued feedback, presence and delivery failures, with Send to Agent and Send & End. Feedback SHALL use Lavish's ordinary session API and acknowledgement identities. Herdr SHALL NOT consume the agent poll endpoint, replay uncertain sends automatically or equate dispatch with acceptance.

#### Scenario: Send and receive
- **WHEN** the person sends a native message and the agent replies through Lavish
- **THEN** the agent's ordinary lavish-axi poll receives that feedback and the native history shows authoritative sent messages and replies
- **AND** reconnect or a duplicated event does not regress history or send the message twice

#### Scenario: Terminal feedback and failures
- **WHEN** the person chooses Send & End with queued feedback
- **THEN** Lavish's same terminal-batch preparation, attachment validation and user-ended attribution apply, with final feedback delivered once
- **AND** rejected or uncertain delivery keeps recoverable feedback and accurate failure state instead of claiming success or reopening the session

### Requirement: Native Annotate and image attachments
Conversation SHALL place a native Annotate switch in its top control row corresponding to Git's Open/Closed row. The switch SHALL reflect and control the active page's annotation mode. Streamed element clicks and text selections SHALL retain Lavish's annotation-card and queue behavior. Attach images SHALL use explicit GUI-local selection, Lavish's upload limits and the same session's feedback queue.

#### Scenario: Annotate an element or text
- **WHEN** the person enables Annotate, clicks an artifact element or selects text, and queues a note in its annotation card
- **THEN** that annotation appears in native Conversation and the next Send includes its original target context
- **AND** disabling Annotate restores ordinary artifact interaction without enabling privileged page access

#### Scenario: Attach supported images
- **WHEN** the person selects supported images through Attach images
- **THEN** native chips show upload/readiness or actionable failures, and sending uses server-vetted references for the captured session
- **AND** cancelled, oversized, unsupported or stale-session selections cannot send, read arbitrary page-requested files or discard the message draft

### Requirement: Standard Conversation session menu
Conversation SHALL expose Lavish's Editing path with Copy, Reload artifact, Copy DOM snapshot, Export standalone HTML, Publish link and destructive End session in its own standard header options menu. Actions SHALL target the captured verified session and surface unsupported or failed operations without false success. Browser's own menu SHALL remain unchanged.

#### Scenario: Local review actions
- **WHEN** the person chooses path Copy, Reload artifact or Copy DOM snapshot
- **THEN** Herdr copies the authoritative edited path, reloads the artifact without replacing its reviewer owner, or copies Lavish's correlated current snapshot to the GUI clipboard respectively
- **AND** stale callbacks or missing snapshot responses cannot copy another session's data or claim completion

#### Scenario: Export a standalone copy
- **WHEN** the person explicitly exports to a chosen GUI-local destination
- **THEN** Herdr saves Lavish's standalone export bytes with its asset warnings, using explicit overwrite consent
- **AND** Browser download blocking remains intact and remote references are not misrepresented as fully offline assets

#### Scenario: Publish with explicit disclosure
- **WHEN** the person chooses Publish link and confirms the artifact upload and its visibility/password choice
- **THEN** only that explicit confirmation submits to Lavish's third-party publishing API, and results preserve any returned URL, password, site ID and secret update key
- **AND** rejected, indeterminate and published-incomplete results remain distinct with no automatic publish retry, public log or preference export of secrets

#### Scenario: End without sending
- **WHEN** the person confirms the destructive End session action after an unsent-feedback warning when applicable
- **THEN** Lavish records a user-ended session without silently sending the unsent draft
- **AND** closing or disabling an integrated view alone never invokes End or an uninvited reopen

### Requirement: Session-scoped transport and lifecycle
Integrated reviews SHALL retain source machine/session identity separately from transient forwarded origins. Hidden open reviews SHALL retain their page and required tunnel lease. Closing, disabling or navigating away SHALL revoke obsolete native actions and release only owned resources. Untrusted artifacts SHALL receive no general host commands, file access or browser evaluation capability.

#### Scenario: Remote review and status-bar replacement
- **WHEN** a supported SSH-hosted review remains open while its status bar is replaced or another space is selected
- **THEN** its GUI-local Browser page retains the same review transport through a review-owned lease
- **AND** an unavailable or unsupported remote route never substitutes the GUI computer's localhost session

#### Scenario: Disable and retire
- **WHEN** Lavish is disabled or a review page is retired
- **THEN** new Lavish actions and stale callbacks stop, no session-end request is sent, and retained work is preserved where its owning page remains alive
- **AND** Browser disablement keeps Browser's existing resource-release policy without killing agents, Lavish servers or unrelated processes
