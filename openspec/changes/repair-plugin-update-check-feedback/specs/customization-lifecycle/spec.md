# Spec Delta

## MODIFIED Requirements

### Requirement: Connected-machine plugin updates row
Settings Updates SHALL show one `herdr-app-plugins` row directly below `herdr-app-custom` in the Herdr list, using the same row and action-slot presentation. It SHALL summarize connected-machine plugin availability, checks and batch outcomes in its status text, without a separate Plugins heading, section or machine rows. Existing Herdr update actions, explanation and notification-dot behavior SHALL remain unchanged.

#### Scenario: Crew update on another machine
- **WHEN** a connected peer's installed Crew tool has a confirmed available update
- **THEN** the row says Update available and identifies Crew and that peer in a concise one- or two-line status without machine switching
- **AND** its single action is Update for all connected pending plugin updates

#### Scenario: No pending updates or unconfirmed evidence
- **WHEN** an authoritative completed check confirms no pending plugin update on this computer or any connected machine
- **THEN** the row remains visible with `Up to date. Checked at HH:MM.` using the local completion time and a Check now action after brief button confirmation
- **AND** missing tools, optional recommendations and failed checks are not presented as pending updates
- **AND** merely opening Updates, checking or reconnecting does not install anything

#### Scenario: Unknown or failed first check
- **WHEN** there is no completed discovery, inventory fails, or no provider can be checked
- **THEN** the row uses `Not checked.` or `Check failed. Try again.` and Check now rather than inventing an up-to-date claim or successful check time
- **AND** confirmed pending facts survive uncertain rechecks and continue contributing to the existing dots

#### Scenario: Optional provider cannot be probed
- **WHEN** at least one provider can be checked but another is not installed, not set up or cannot be probed on its execution machine
- **THEN** the row reports current or available results for the checked providers with their completion time and quietly names the provider and machine that could not be checked
- **AND** it does not claim that unchecked provider is current or show an overall Check failed description
- **AND** an unavailable provider does not prevent later providers or machines from being checked

#### Scenario: Explicit check and busy feedback
- **WHEN** Check now is used
- **THEN** it requests read-only discovery across this computer and connected peers through the existing single-flight path
- **AND** only its button changes to disabled Checking feedback while the unexpired scan runs, retaining the previous description
- **AND** completion replaces the status with the authoritative result without adding controls or changing native or customization check scheduling

## ADDED Requirements

### Requirement: Verified installed plugins revision
The plugins update row SHALL show a seven-character installed bundle commit beside its name when deployment ownership evidence verifies that revision. Unknown or changed provenance SHALL omit the revision rather than borrowing a checkout HEAD, published latest commit or an individual plugin tool version.

#### Scenario: Known installed bundle
- **WHEN** the installed plugin bundle has verified revision evidence
- **THEN** the row title is `herdr-app-plugins` followed by its short installed commit, matching Custom's title format
- **AND** checking for newer tool versions does not replace the installed bundle revision with the newest available version

#### Scenario: Missing or invalidated evidence
- **WHEN** installed provenance is missing or no longer matches the deployed ownership evidence
- **THEN** the row title is only `herdr-app-plugins`
- **AND** it does not invent a version or reuse stale revision evidence

### Requirement: Consistent four-row manual-check feedback
The Herdr, herdr-core, herdr-app-custom and herdr-app-plugins rows SHALL retain their previous descriptions during checks. A successful explicit no-update check SHALL briefly show the same disabled Up to date button confirmation for three seconds from completion, then Check now. Background checks and failed or obsolete checks SHALL NOT arm successful-check confirmation.

#### Scenario: Successful explicit check
- **WHEN** an explicit check finishes successfully without finding an update
- **THEN** the affected check buttons show Up to date confirmation for three seconds from completion before returning to Check now
- **AND** a previously up-to-date description changes only its successful checked-at time
- **AND** the plugins description uses `Up to date. Checked at HH:MM.` with the local completion time

#### Scenario: Check remains in flight
- **WHEN** a check is still running, including beyond three seconds
- **THEN** its check button remains disabled with Checking feedback
- **AND** its description preserves the exact previous text, including Not checked, failure or available status, instead of substituting Checking

#### Scenario: Available updates and failed checks
- **WHEN** a check finds an update or cannot establish currency
- **THEN** it shows the existing update-available or short failure sentence pattern and appropriate action without successful-check confirmation
- **AND** confirmed availability, update failures and uncertain-write safeguards are not erased to make feedback appear successful

#### Scenario: Passive or retired check
- **WHEN** a background check completes or an old check loses ownership
- **THEN** no explicit successful-check button confirmation is invented
- **AND** retired callbacks cannot update another check's description, confirmation period or action
