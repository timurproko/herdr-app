# Spec Delta

## MODIFIED Requirements

### Requirement: Verifiable Windows storage checks
Windows private-store checks SHALL fail closed and use ACL tooling independent of the caller's PowerShell module path. Private directories and records SHALL be owned by the current user SID, have protected inheritance and an explicit effective user FullControl grant, contain no deny ACEs and grant access only to that user, SYSTEM or Administrators. Unsafe existing ACLs SHALL be refused without repair; caller state SHALL remain unchanged.

#### Scenario: PowerShell 7 inherited environment
- **WHEN** the CLI or owner worker reads valid protected fake setup from a PowerShell 7 process
- **THEN** the legacy PowerShell ACL child uses its own module discovery rather than inherited case-insensitive PSModulePath entries, without mutating the caller's environment
- **AND** valid setup reads succeed while wrong-owner and overbroad ACL stores remain refused

#### Scenario: Permission tooling fails
- **WHEN** the ACL executable, security module or permission query cannot run or exceeds its deadline
- **THEN** access is refused as an unverifiable permission check, not missing credentials or a successful check

#### Scenario: Every private record and replacement
- **WHEN** the normal execution user creates or rotates credentials, policy, cooldown, display, control or controller records
- **THEN** the private directory, empty lock and empty replacement receive the required ACL before record contents are written, and the published file is checked again
- **AND** permissions and authority remain execution-host-local, without dependence on another computer being online

#### Scenario: Unsafe existing private ACL
- **WHEN** existing storage has a wrong owner, unprotected inheritance, insufficient or inherit-only user rights, a deny ACE or a grant outside the trusted principals
- **THEN** private access refuses without rewriting bytes, repairing that ACL or selecting another store
- **AND** existing link, checkout and deadline refusals remain enforced

## ADDED Requirements

### Requirement: Protected Trello installation output
On Windows, Trello-only installation and owned launcher transactions SHALL apply the private-store owner and ACL rules to new output directories, runtime/help, launchers, ownership records, locks, replacements and journals/backups. Content and later-edit safeguards SHALL remain enforced. Unsafe existing target ACLs SHALL be refused, not repaired, even for matching owned bytes.

#### Scenario: Install, update and rollback
- **WHEN** a normal user installs, updates or rolls back a disposable Trello-only runtime and its owned launchers
- **THEN** its created output directories and files retain current-user ownership and protected access, and locks/replacements are protected before content is written
- **AND** private account/policy bytes are not deployment payloads and remain unchanged

#### Scenario: Unsafe target or shared ancestor
- **WHEN** an existing target fails the protected ACL, ownership, link or content checks
- **THEN** installation refuses before publishing its runtime transaction or backup and does not repair the target
- **AND** shared existing ancestor directories retain their ACLs and inheritance but require verified current-user ownership and trusted effective access

#### Scenario: No implied legacy migration or elevated support
- **WHEN** a full customization installation predates these Trello-only output checks
- **THEN** its earlier runtime files are not assumed to satisfy the stricter checks and unsafe targets require explicit local inspection
- **AND** normal-token regression success neither changes elevated-SSH refusal nor claims an elevated-writer/non-elevated-reader lifecycle result
