## MODIFIED Requirements

### Requirement: Quiet plugin update failure wording
The plugins update row SHALL keep genuine check failures, update failures and unknown update outcomes visible using fixed short plain sentences matching sibling update-row patterns. It SHALL NOT expose provider-specific remarks, machine names, raw host/transport errors or internal repair instructions. Positively identified ordinary missing setup SHALL NOT be treated as failure; unknown failures SHALL NOT be inferred to mean missing installation.

#### Scenario: Crew check fails on this computer
- **WHEN** Crew cannot be checked on this computer, including a host context failure
- **THEN** the description is `Check failed. Try again.`
- **AND** provider/machine remarks, exception messages and host repair instructions do not appear in the description

#### Scenario: Missing Trello runtime on a connected peer
- **WHEN** the provider supplies structured evidence that a plugin's runtime is missing on pc2 and the other providers are current or ordinarily absent
- **THEN** the completed row says exactly `Up to date. Checked at HH:MM.`
- **AND** no warning, update or installation action or notification dot is created merely because the runtime is missing

#### Scenario: Unknown failure is not missing-runtime evidence
- **WHEN** a plugin runtime cannot be probed because of an unknown, identity, permission, timeout or transport failure
- **THEN** the description is `Check failed. Try again.`
- **AND** the row does not claim the plugin is uninstalled or disclose provider/machine remarks or internal error text

#### Scenario: Explicit plugin update fails
- **WHEN** a plugin action fails or its completion cannot be verified
- **THEN** the row uses a short plain update-failure or unknown-outcome sentence without exposing the provider, machine or underlying exception
- **AND** successful outcomes on other machines remain represented in the underlying result and an uncertain write is never automatically replayed

