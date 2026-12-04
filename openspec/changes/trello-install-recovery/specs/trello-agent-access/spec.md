## ADDED Requirements

### Requirement: Actionable target-bound runtime installation
Explicit Trello runtime installation SHALL succeed for safe fresh or verified-owned supported outputs on the captured execution machine. Genuine ownership, permission, launcher or installer-lock blockers SHALL retain their protections and give fixed plain-language next steps instead of an unexplained ownership-conflict message. Installation SHALL preserve private setup and unrelated state.

#### Scenario: Existing owned runtime on a remote-selected machine
- **WHEN** the owner selects a safely identified remote machine and installs or updates a fresh or verified-owned supported runtime
- **THEN** only that machine's runtime and owned launchers are installed or updated and an authoritative recheck reflects the resulting runtime state
- **AND** credentials, account names, board grants, access policy and unrelated files are preserved, without consulting the desktop's private setup

#### Scenario: Launcher owned by another installation or manager
- **WHEN** a selected execution host already has a launcher whose ownership belongs to another home or manager or cannot be verified
- **THEN** installation refuses without adopting, overwriting or deleting it and explains that the existing installation's owner must remove or relocate its launcher before retrying
- **AND** the refusal does not claim that installing the desktop's account or weakening permissions would repair ownership

#### Scenario: Modified runtime or unsafe output
- **WHEN** runtime contents are modified or unknown, or output ownership, permissions or path safety cannot be verified
- **THEN** installation refuses without repairing refused files and explains whether the person must inspect modified installation files or correct storage ownership or permissions on the selected machine
- **AND** raw exceptions, private paths, secrets and stacks are absent from public feedback

#### Scenario: Busy or uncertain installation
- **WHEN** an installer lock is active or the reply is lost after installation may have committed
- **THEN** feedback distinguishes an active installer from an unknown outcome and directs the person to wait for that installer or check the selected machine before explicit retry respectively
- **AND** no automatic install replay, transport fallback retry or deletion of an unrelated or unverified lock occurs

### Requirement: Bounded install-only execution
Explicit runtime installation SHALL have a finite, measured execution allowance with cleanup headroom, separate from credential-action limits. Installing SHALL remain visible until dispatch, cleanup and settling finish. Timeout feedback SHALL explain that the selected machine must be checked before explicit retry. Extending an install handoff SHALL NOT extend secret-bearing operations.

#### Scenario: Slow protected fresh install
- **WHEN** a fresh install takes longer than the ordinary setup-action allowance but finishes within its measured install allowance
- **THEN** the captured host completes installation and Settings rechecks its resulting state without a premature setup timeout
- **AND** ownership, ACL, link and identity checks remain enabled throughout

#### Scenario: Install handoff cannot carry credentials
- **WHEN** a caller uses the longer install handoff for another action or extra credential fields
- **THEN** the bridge and worker refuse it before dispatch without extending credential-action limits

### Requirement: Explicit recovery of interrupted owned installation
After a timed-out or interrupted installation, a later explicit Install SHALL recover or cleanly restart its validated owned transaction without adopting unknown files. Recovery SHALL require a protected home/bin-bound journal, a positively dead writer, the unchanged transaction lock and matching before/after hashes. Unrelated locks, live writers, unsafe storage and later edits SHALL remain refusals.

#### Scenario: Deadline expires during installation
- **WHEN** installation reaches its soft deadline while runtime or launcher outputs have been partially written
- **THEN** bounded cleanup restores safe owned before-images or retains validated recovery metadata
- **AND** a later explicit Install can recover that transaction and install successfully without a fabricated ownership conflict

#### Scenario: Worker is interrupted after public transaction publication
- **WHEN** an installer dies after publishing its protected recovery record and before completing its transaction
- **THEN** a later explicit Install recovers only recorded targets whose contents and lock identity are still verified
- **AND** no check or reconnection automatically starts installation or recovery

#### Scenario: Recovery proof fails
- **WHEN** the recorded writer may still be alive, ownership or lock identity cannot be proved, or a target has later edits
- **THEN** recovery refuses without deleting the lock, overwriting that target or changing private setup and gives plain local inspection guidance
