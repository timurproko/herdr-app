# Spec Delta

## MODIFIED Requirements

### Requirement: Explicit private credential setup
Setup SHALL accept an API key and user token through protected headless input or transient owner Settings inputs, never persistent plugin settings or command arguments. Only the Node worker SHALL write the private per-machine credential file under the resolved execution-host home. Unsafe or malformed stores SHALL be refused and secrets SHALL NOT appear in output, logs, shared state, exports or deployment payloads.

#### Scenario: Protected setup and rotation
- **WHEN** the owner explicitly imports credential input through the documented headless setup mechanism
- **THEN** only the selected home's protected store receives it, and results reveal no key, token or authenticated URL
- **AND** replacement requires explicit headless rotation or confirmed Settings removal followed by a new save, never silently overwriting malformed or unrelated files

#### Scenario: Unsafe store
- **WHEN** credential storage is linked, inside a source checkout, foreign-owned, contains deny ACEs or cannot be safely verified and protected
- **THEN** setup and data commands refuse without reading or writing secrets, weakening protections or seeking another credential store
- **AND** eligible current-user-owned Windows legacy ACLs are tightened before secret access rather than treated as an unrecoverable setup failure

#### Scenario: Authentication choice
- **WHEN** an authorized data command sends a request
- **THEN** ordinary JSON metadata requests use the configured API key/user token over HTTPS, while attachment downloads and previews use only the OAuth Authorization header
- **AND** no OAuth 2.0 flow, application secret, subprocess argument or external credential discovery is used
- **AND** download credentials never appear in query strings or requests to non-approved hosts

#### Scenario: Save and verify from Settings
- **WHEN** the owner explicitly submits an API key and masked user token from the selected machine's Trello card
- **THEN** the worker on that machine verifies the token before saving and persists its bounded non-secret account identity
- **AND** the inputs and their undo state are retired without reading saved secrets back into Settings

#### Scenario: Saved verification and failed replacement
- **WHEN** the owner presses Requirements Check for saved credentials or a headless rotation fails verification
- **THEN** explicit verification returns only sanitized account/status facts and a failed verified rotation preserves the prior credentials and policy
- **AND** opening the card or changing machine reads saved status without an automatic Trello verification request

#### Scenario: Explicit replacement or removal
- **WHEN** the owner confirms removing the saved Settings account or explicitly replaces it through headless rotation
- **THEN** only the captured protected execution-host store changes and its board and write authority are cleared
- **AND** Settings removal names the selected machine and explains that deleting this copy does not revoke the token at Trello
- **AND** Settings offers a new account's inputs only after removal succeeds

### Requirement: Verifiable Windows storage checks
Windows private storage SHALL require current-user SID ownership, protected inheritance, effective explicit user FullControl, no deny ACEs and no ordinary-user grants. Verified user-owned legacy grants SHALL be tightened automatically before secret access. Foreign ownership, deny ACEs, unsafe chains, reparse points and hard links SHALL refuse without repair or secret access. SYSTEM and Administrators remain trusted. ACL tooling SHALL be independent of the caller's PowerShell module path.

#### Scenario: PowerShell 7 inherited environment
- **WHEN** the CLI or owner worker reads valid protected fake setup from a PowerShell 7 process
- **THEN** the legacy PowerShell ACL child uses its own module discovery rather than inherited case-insensitive PSModulePath entries, without mutating the caller's environment
- **AND** valid setup reads succeed while wrong-owner storage remains refused and eligible user-owned legacy ACLs are tightened first

#### Scenario: Permission tooling fails
- **WHEN** the ACL executable, security module or permission query cannot run or exceeds its deadline
- **THEN** access is refused as an unverifiable permission check, not missing credentials or a successful check

#### Scenario: Every private record and replacement
- **WHEN** the normal execution user creates or rotates credentials, policy, cooldown, display, control or controller records
- **THEN** the private directory, empty lock and empty replacement receive the required ACL before record contents are written, and the published file is checked again
- **AND** permissions and authority remain execution-host-local, without dependence on another computer being online

#### Scenario: Unsafe existing private ACL
- **WHEN** existing storage has a wrong owner, deny ACE, reparse point, hard link or unsafe path chain
- **THEN** private access refuses without reading or rewriting secrets, repairing that ACL or selecting another store
- **AND** existing checkout and deadline refusals remain enforced

#### Scenario: User-owned legacy storage
- **WHEN** the complete relevant path chain is safe and existing current-user-owned private storage has only inherited or broader-than-needed grants
- **THEN** permissions are tightened in place to protected inheritance with explicit effective current-user FullControl and no untrusted grants before secret contents are accessed
- **AND** content, owner, credentials, board grants and write authority remain unchanged
- **AND** the same migration applies on the selected execution machine without copying desktop setup

### Requirement: Protected Trello installation output
On Windows, Trello-only installation and owned launcher transactions SHALL protect output directories, runtime/help, launchers, records, locks, replacements and backups. Eligible user-owned legacy ACLs SHALL migrate automatically. Foreign ownership, deny ACEs, links, unsafe chains, content conflicts and later edits SHALL remain refused without repair. Shared ancestors SHALL remain unchanged and require verified safe access.

#### Scenario: Install, update and rollback
- **WHEN** a normal user installs, updates or rolls back a disposable Trello-only runtime and its owned launchers
- **THEN** its created output directories and files retain current-user ownership and protected access, and locks/replacements are protected before content is written
- **AND** private account/policy bytes are not deployment payloads and remain unchanged

#### Scenario: Unsafe target or shared ancestor
- **WHEN** an existing target or shared ancestor fails ownership, deny, link, path-chain or content checks
- **THEN** the Trello operation refuses before publishing its runtime transaction or backup and does not repair the refused portion
- **AND** shared existing ancestor directories retain their ACLs and inheritance but require verified current-user ownership and trusted effective access

#### Scenario: No implied legacy migration or elevated support
- **WHEN** a full customization installation predates these Trello-only output checks and its owned outputs have only eligible user-owned legacy ACLs
- **THEN** the normal execution user can update those outputs after automatic tightening and complete strict verification
- **AND** normal-token regression success neither changes elevated-SSH refusal nor claims an elevated-writer/non-elevated-reader lifecycle result

## ADDED Requirements

### Requirement: Optional Trello storage cannot block customization updates
A full customization update SHALL complete when only Trello storage is unsafe or unverifiable. The refused Trello portion SHALL remain untouched with no secret access, and the result SHALL report a Trello skip rather than failure of the whole installation. Unrelated ownership and deployment conflicts SHALL remain failures.

#### Scenario: Legacy user-owned Windows installation
- **WHEN** a full update encounters only eligible user-owned inherited or broad Trello ACLs
- **THEN** automatic migration makes the relevant Trello storage strict and the full update succeeds without manual permission commands

#### Scenario: Refused optional Trello portion
- **WHEN** Trello storage has foreign ownership, deny ACEs, reparse points, hard links, an unsafe path chain or unverifiable permissions while unrelated deployment is valid
- **THEN** the full update succeeds and reports that Trello was skipped
- **AND** the refused Trello portion's contents, ownership, ACLs and links remain unchanged and secrets are neither read nor written

### Requirement: Plain update and Trello skip feedback
Settings update failure and optional Trello skip feedback SHALL be short, plain and actionable. It SHALL NOT append a rollback paragraph or log path. Detailed log locations SHALL remain available in private logs without exposing secrets.

#### Scenario: Trello skipped during update
- **WHEN** the application update succeeds but optional Trello storage cannot safely be used
- **THEN** one short line identifies the skipped Trello setup and directs the owner to inspect its ownership or permissions locally
- **AND** Settings does not label the whole update failed or claim Trello is ready

#### Scenario: Unrelated installation failure
- **WHEN** another installation error legitimately fails the update
- **THEN** Settings shows a concise failure without the Recovery or Log paragraph and detailed diagnostics remain logged
