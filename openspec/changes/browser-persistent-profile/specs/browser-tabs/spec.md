# Browser profile policy delta

## ADDED Requirements

### Requirement: Shared persistent Browser site data
Browser SHALL default to one Herdr-owned persistent browser profile per GUI app home, shared by every Browser tab and window. Persistent cookies and site storage SHALL survive tab closure, clean companion/app restart and customization updates. The profile SHALL remain separate from personal browsers, remote machines, portable preferences and deployment payloads.

#### Scenario: Another tab and clean restart
- **WHEN** a local site sets a persistent cookie and local storage in one Browser tab and another tab opens that site
- **THEN** the other tab sees the same ordinary profile state
- **AND** closing all Browser tabs and starting a new companion with the same app home retains both values after clean shutdown

#### Scenario: Existing layout and update
- **WHEN** an installation using the recognized existing private profile upgrades without an explicit clear
- **THEN** its profile remains in place and the missing keep-data policy defaults to on
- **AND** deployment does not overwrite or migrate its cookie databases, history or site storage

#### Scenario: Remote space and separate app home
- **WHEN** Browser opens in a remote-machine space or Settings selects a remote machine
- **THEN** Browser uses only the GUI computer's dedicated profile and localhost remains GUI-local
- **AND** no cookies are copied from a personal browser or synchronized to a remote machine or different app home

#### Scenario: Browser engine becomes unavailable
- **WHEN** the recorded browser engine cannot safely reopen the existing profile
- **THEN** Browser refuses with actionable feedback rather than silently substituting an incompatible engine, copying personal data or resetting the profile

### Requirement: Multi-window Browser profile lifetime
Browser SHALL enforce one owned companion/profile writer per app home, with independently renewed window memberships. A window SHALL release only its own pages; hidden tabs in another live window SHALL survive. Only global last-page closure, explicit global privacy operations, disablement or expired ownership SHALL stop the shared browser. Ambiguous ownership SHALL refuse replacement without deleting profile locks or killing foreign processes.

#### Scenario: Two windows share browsing
- **WHEN** two Herdr windows have Browser tabs and one window closes its tab or reports a smaller pane list
- **THEN** the other window's pages remain connected using the same profile and browser process
- **AND** the process stops only after the remaining pages are released or their own leases expire

#### Scenario: One window crashes
- **WHEN** a window stops renewing while another window keeps renewing
- **THEN** only the abandoned window's pages expire within the documented lease
- **AND** the live window retains its pages and stored site data

#### Scenario: Startup race and uncertain owner
- **WHEN** two clients start concurrently or a recorded worker/browser identity is live or cannot be proven dead
- **THEN** no second browser opens the same profile and uncertain ownership is preserved with concise recovery feedback
- **AND** cleanup never kills by executable name or removes Chromium singleton locks to force access

#### Scenario: Proven-dead owner and clean flush
- **WHEN** ownership is proven dead and Browser starts again
- **THEN** persistent profile data is retained for ordinary browser crash recovery while only proven-owned disposable remnants are eligible for cleanup
- **AND** normal shutdown grants a bounded graceful browser-exit interval before exact-owner escalation without promising last-write durability after forced termination

### Requirement: Keep cookies and site data control
Browser Settings SHALL place a default-on Keep cookies and site data switch alongside Default search engine. Its acknowledged value SHALL persist locally and apply to all Browser tabs independently of the Settings machine. Changing it SHALL require confirmation that all Browser tabs across windows close; cancellation SHALL change nothing. Off SHALL use a separate disposable profile shared only for the current companion session.

#### Scenario: Off and next session
- **WHEN** the person confirms turning Keep cookies and site data off
- **THEN** all Browser pages retire before the off policy is committed, and the next explicit open uses a fresh disposable profile
- **AND** tabs share cookies/site storage within that session but a subsequent companion session has neither, after proven shutdown and owned cleanup

#### Scenario: Dormant saved profile
- **WHEN** off mode is used and the person later confirms turning the switch on
- **THEN** off-mode browsing has neither opened nor modified the saved persistent profile, and the next explicit open uses its retained state
- **AND** the switch explanation states that off does not erase previously saved browsing data and points to Clear browsing data

#### Scenario: Cancel or uncertain mode change
- **WHEN** the person cancels confirmation or a policy update cannot be confirmed
- **THEN** cancellation preserves pages and policy, while uncertainty does not display an unacknowledged value as committed
- **AND** stale callbacks cannot reopen a retired profile or automatically replay an uncertain update, navigation or input

### Requirement: Confirmed Browser browsing-data clear
Browser Settings SHALL offer Clear browsing data with confirmation explaining sign-out and closure of all Browser tabs across this app home. Accepted clear SHALL stop owned use before removing dedicated cookies, site storage, history and cache in persistent and active disposable profiles. It SHALL preserve plugin enablement, keep-data policy, search engine and display choices and SHALL NOT affect personal-browser or unrelated app data.

#### Scenario: Cancel and accept
- **WHEN** the person cancels Clear browsing data
- **THEN** browsing state and tabs remain unchanged
- **WHEN** the person confirms clear and the operation succeeds
- **THEN** all Browser pages are retired and the next explicitly opened local fixture sees no prior cookie or local storage in either mode
- **AND** search, display and keep-data preferences are unchanged

#### Scenario: Clear while another window opens
- **WHEN** clear overlaps a new acquisition or stale callback from another window
- **THEN** no page can use or repopulate the retiring profile and stale operations are refused without replay
- **AND** a later explicit open uses the acknowledged post-clear policy epoch

#### Scenario: Inactive companion and unsafe cleanup
- **WHEN** clear is requested without a running companion or encounters an unsafe path, unknown layout, live owner or interrupted deletion
- **THEN** it does not start a browser solely to clear, follow profile links, delete foreign files or claim successful removal before completion
- **AND** an incomplete or uncertain result requires fresh status and an explicit retry rather than automatic destructive replay

### Requirement: Bounded cache and honest persistence limits
Browser SHALL configure bounded ordinary disk/media cache budgets and remove only proven-owned disposable profiles after shutdown. Documentation SHALL distinguish cache budgets from potentially growing site storage and name Clear browsing data as the explicit reset. It SHALL explain normal cookie expiry and site refusal without claiming persistence solves verification challenges or introducing identity spoofing, challenge solving or cookie injection.

#### Scenario: Long-running browsing
- **WHEN** Browser launches and accumulates site data
- **THEN** the documented disk/media cache budgets are applied without silently evicting logins or promising a strict whole-profile quota
- **AND** persistent storage is retained until normal site/browser expiry or an explicit clear

#### Scenario: Site still challenges
- **WHEN** a site requests verification despite retained cookies
- **THEN** documentation states that ordinary profile persistence does not guarantee acceptance and the system-browser alternative has separate cookies
- **AND** no user-agent, client-hint, fingerprint or automation-hiding changes, challenge answers or transferred cookies are introduced
