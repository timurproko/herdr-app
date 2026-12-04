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
- **AND** no automatic install replay, transport fallback retry or lock deletion occurs
