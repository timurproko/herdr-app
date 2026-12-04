## MODIFIED Requirements

### Requirement: Quiet Browser startup
Browser SHALL omit startup text and redundant body Loading placeholders. Empty content SHALL remain blank until a frame arrives, without false frame-failure notices. Startup SHALL attempt bounded safe recovery before showing one cause-specific failure with Retry. A retained good frame SHALL remain visible during recovery. Missing dependencies SHALL be distinguished from ownership, launch, restore and companion-update failures.

#### Scenario: Fast or slow start
- **WHEN** an enabled Browser tab starts quickly or remains connecting
- **THEN** no Starting the local browser message or delayed replacement text appears; the loading line provides progress instead
- **AND** recovery exhaustion provides one plain actual-cause message and a working Retry action, not generic Check Requirements text when dependencies are available

#### Scenario: Copy startup diagnostics
- **WHEN** a cold blank tab or explicit reconnect fails before acquiring a page
- **THEN** the pane offers Copy diagnostic for a short allowlisted reason-code and step line, alongside working Retry
- **AND** that line contains no personal paths, transport credentials, cookie contents or browsing history

#### Scenario: New view encounters an old companion
- **WHEN** startup metadata or the authenticated worker reply has a missing or incompatible protocol or source revision
- **THEN** the view acquires no page and declares no readiness until safe retirement and replacement of the proven owned companion complete
- **AND** it preserves the private profile without killing a foreign or unproven worker, restarting the desktop or replaying input
- **AND** a compatible recovered worker accepts fractional viewports and the physical Quality/display/title contract before input readiness
- **AND** uncertain ownership produces one specific refusal with Retry rather than an unsafe process action
- **AND** a replacement that cannot safely load compatible code explicitly asks to restart Herdr, preserving bookmarks and the saved profile

#### Scenario: Empty-tab frame lifecycle
- **WHEN** a new tab has no requested page and its initial capture or viewport setup runs
- **THEN** it remains a usable blank page without A browser frame could not be displayed
- **AND** subsequently submitting an address can publish frames and forward input normally

#### Scenario: Consistent themed empty content
- **WHEN** a Browser tab first paints, connects and becomes ready without a requested page in a light or dark theme
- **THEN** the page area keeps the theme's standard pane/content background throughout, without a grey-to-black or hard-coded-colour transition
- **AND** a loaded page can paint its own content normally

#### Scenario: Genuine page failure
- **WHEN** an explicitly requested page has a real navigation, transport or frame failure
- **THEN** its existing error/recovery presentation remains available rather than being hidden by an empty-tab exception
- **AND** a retained good frame is preserved under existing rules

## ADDED Requirements

### Requirement: Safe automatic Browser startup recovery
Browser SHALL automatically recover recognized stale Herdr-owned startup state within a bounded startup attempt. Recovery SHALL preserve the saved profile and bookmarks, use positive ownership evidence for process termination or lock removal, and refuse ambiguous or foreign state. Recovery SHALL NOT touch personal browser profiles/processes, weaken browsing-data clear safeguards or replay uncertain navigation/input.

#### Scenario: Legacy private profile
- **WHEN** a pre-update private Herdr profile has verifiable Herdr ownership but lacks newer metadata
- **THEN** startup adopts its ownership metadata in place without deleting cookies, site data or bookmarks
- **AND** unknown or redirected profiles remain untouched and produce a specific ownership refusal

#### Scenario: Stale startup or profile lock
- **WHEN** a recognized startup-control or Chromium lock belongs to a process proven gone and its identity remains unchanged
- **THEN** startup safely retires only that stale lock and retries without requiring manual file deletion
- **AND** live, inaccessible, malformed or changed owners and interrupted privacy transactions are preserved

#### Scenario: Orphaned companion
- **WHEN** the worker is gone but its browser remains and executable, private profile and launch identity prove Herdr started that exact process
- **THEN** startup terminates only that proven orphan, waits for confirmed exit and retries with the same profile
- **AND** a reused PID, personal browser or incomplete evidence never authorizes termination

#### Scenario: Transient launch and concurrent tabs
- **WHEN** a recognized transient startup failure or another Browser startup holds serialization
- **THEN** bounded backoff allows one owned companion to become ready without duplicate uncontrolled browsers
- **AND** permanent failures, disabled plugins, retired panes and expired attempts stop follow-up work

#### Scenario: Session restore prevents readiness
- **WHEN** session restore blocks startup and the attempted child is proven stopped
- **THEN** Browser retries one normal start with the same profile, retaining persistent cookies, site data and bookmarks
- **AND** it does not promise retention of session-only cookies after that fallback or run two browsers against the profile

#### Scenario: Exhausted recovery and Retry
- **WHEN** all applicable safe recovery steps fail
- **THEN** one plain message names the actual sanitized cause and Retry starts a fresh bounded attempt for that current pane
- **AND** no transport capability, raw process error, browsing history or cookie contents enter public feedback or logs

#### Scenario: Dependency availability is not launch readiness
- **WHEN** Node and Edge or Chrome are found but no matching successful launch has been verified
- **THEN** launch status remains unknown or reports its actual failure rather than claiming successful readiness from executable presence alone
