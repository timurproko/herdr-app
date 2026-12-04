# Browser session persistence delta

## ADDED Requirements

### Requirement: Ordinary retained Browser sessions
Browser SHALL retain the existing GUI-local private profile by default and use normal browser session restore so persistent cookies, unexpired session cookies and site storage survive clean last-tab/companion restart. It SHALL preserve bounded last-tab shutdown and cache budgets rather than keep an idle browser alive. No profile migration, personal-cookie import or browsing-data transfer to remote spaces SHALL occur.

#### Scenario: Tabs and clean restarts
- **WHEN** a loopback site sets persistent and session cookies and localStorage in A, then B opens, all Browser tabs close and a new companion starts with the same app home
- **THEN** all three values remain available after the clean restart without cookie injection
- **AND** the old companion/browser really exit, startup-restored pages are discarded before page acquisition, and user input is not replayed

#### Scenario: Updates and display changes
- **WHEN** customization revision changes or Browser Quality/page zoom changes without explicit data clear
- **THEN** the same private profile remains in place and cookie/site data is not deleted or recreated as a display/deployment artifact
- **AND** browser cache budgets are distinguished from potentially growing durable site storage

#### Scenario: Verification repeats
- **WHEN** a site still challenges despite retained cookie/site data
- **THEN** documentation states ordinary persistence does not guarantee acceptance and session-cookie evidence does not establish Google's cookie type or its decision signals
- **AND** no site challenge automation, UA/client-hint/fingerprint changes, automation-hiding scripts or cookie transfer are introduced

### Requirement: Local Browser retention control
Browser Settings SHALL offer default-on Keep cookies and site data beside Default search engine. The acknowledged local policy SHALL apply to all Browser pages independently of Settings machine selection. A confirmed change SHALL retire owned Browser work before commit; cancellation SHALL change nothing. Off SHALL use a separate disposable session-shared profile, removed only after proven shutdown, without opening the saved persistent profile.

#### Scenario: Off and next session
- **WHEN** off is confirmed and the person explicitly opens Browser
- **THEN** tabs share cookies/site data within that companion session, but after all tabs close the next session starts without either cookie kind or localStorage
- **AND** off does not read or modify the dormant saved profile

#### Scenario: Return on and local routing
- **WHEN** on is confirmed after off browsing without an explicit clear, including with a remote machine selected in Settings
- **THEN** the next Browser open uses its unchanged saved GUI-local data and no remote worker/profile is accessed
- **AND** the control explanation says off does not erase previously saved data and names Clear browsing data

#### Scenario: Cancel or uncertain update
- **WHEN** mode confirmation is cancelled or a stale/uncertain policy write cannot be acknowledged
- **THEN** cancellation preserves browsing and policy while uncertainty is not displayed as committed
- **AND** stale callbacks or new acquisitions cannot race into the retiring profile or replay an uncertain write

### Requirement: Confirmed local Browser clear
Browser Settings SHALL offer Clear browsing data with confirmation explaining sign-out and interruption of Browser pages across this app home. Accepted clear SHALL stop proven-owned browser use before deleting the dedicated persistent and disposable browsing data. It SHALL preserve mode, search/display preferences, plugin enablement, personal-browser data and unrelated files. No browser SHALL start merely to clear or read policy.

#### Scenario: Cancel and accept
- **WHEN** the person cancels Clear browsing data
- **THEN** cookies, storage and pages remain unchanged
- **WHEN** clear is confirmed and succeeds
- **THEN** the next explicit Browser open has neither previous cookie kind nor localStorage, while mode/search/display preferences remain unchanged

#### Scenario: Race and unsafe ownership
- **WHEN** clear overlaps a new acquisition or encounters stale revision, uncertain live ownership, an unsafe redirected path or failed deletion
- **THEN** new profile use is blocked during maintenance and uncertain/failed clear is not reported as success or automatically replayed
- **AND** only this app home's dedicated browsing data is eligible for deletion, never personal-browser or unrelated app files
