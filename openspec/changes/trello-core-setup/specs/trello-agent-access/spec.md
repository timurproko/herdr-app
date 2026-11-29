# Spec Delta

## MODIFIED Requirements

### Requirement: Trello setup machine isolation
Trello Settings SHALL bind status, runtime installation and every account/board operation to the captured machine identity, Core session and execution user/home. Suitable authenticated Core connections SHALL be preferred for remote setup through stdin. Safely configured direct SSH SHALL remain a compatibility route for definitively unsupported Core stdin capability, with pre-secret READY validation and no elevated login. Headless setup SHALL remain available on each host.

#### Scenario: Core-selected machine
- **WHEN** Settings selects a configured machine with suitable Core stdin execution
- **THEN** status, runtime Install/Update, account save/rotation/verification/removal, board discovery/addition/removal, Access application and optional launch preparation operate through that Core route on that machine's private store
- **AND** an elevated independent SSH login does not prevent verified normal-user Core setup
- **AND** no local account, board inventory or private policy is substituted for the selected host

#### Scenario: SSH-selected machine
- **WHEN** Core stdin capability is definitively unsupported and a safely configured direct-SSH machine is selected
- **THEN** the existing account and board lifecycle remains target-bound through strict SSH stdin after READY
- **AND** no local store is substituted and elevated SSH remains refused before credential transmission

#### Scenario: Machine changes while action is pending
- **WHEN** the selected machine, identity/session, execution user/home or mounted view generation changes before dispatch or during an operation
- **THEN** obsolete inputs and callbacks cannot dispatch new work or publish into the replacement selection
- **AND** already-dispatched effects remain attributed to their captured target without retargeting or replay

#### Scenario: Private remote transport
- **WHEN** credentials are submitted to a remote host over Core
- **THEN** public destination validation completes before the credential-bearing stdin request is dispatched through the authenticated encrypted machine connection
- **AND** the trusted Core necessarily receives the complete input before the worker can revalidate it, rather than providing an interactive pre-secret READY guarantee
- **AND** credentials never occur in argv, environment, logs, shared state, installation payloads or temporary credential input files
- **AND** the protected final store's existing atomic replacement files remain permitted

#### Scenario: Unsupported or unavailable host
- **WHEN** a target is temporary, custom-via, identity-ambiguous, unexpectedly elevated, untrusted, disconnected or lacks supported execution prerequisites
- **THEN** Requirements names the refused arrangement or missing prerequisite with a sanitized code
- **AND** no local fallback, new host-key acceptance, password prompt or blind credential dispatch occurs
- **AND** Core connectivity, identity, permission or uncertain-dispatch failure never triggers a second attempt through SSH

#### Scenario: Missing remote runtime
- **WHEN** the selected host lacks the compatible Trello runtime
- **THEN** Requirements offers an explicit Trello-only Install or Update action in the existing prerequisite pattern
- **AND** suitable Core delivers only public owned runtime/help/launchers, preserving private setup, ownership conflicts and rollback checks
- **AND** installation grants no credentials, boards, activation or write authority and changes no persistent PATH or shell-only deployment behavior

#### Scenario: Indeterminate private change
- **WHEN** Core or SSH disconnects or times out after a private operation may have committed
- **THEN** Settings reports an unknown configuration outcome and requires a fresh destination status before an explicit retry
- **AND** it neither claims rollback nor replays the operation or changes transport to retry

### Requirement: Single actionable unsupported-host explanation
An unsupported Trello setup connection SHALL show one plain-language explanation and safe next steps instead of repeated runtime/account/board failures or a numeric fix count. Elevated or unverified SSH identities SHALL remain refused before credential dispatch. Safe Core and direct-SSH setup SHALL remain target-bound; no credential import, privilege change or automatic provisioning SHALL be introduced.

#### Scenario: Elevated SSH connection
- **WHEN** Core stdin is definitively unsupported and the remaining SSH route is refused for elevated execution
- **THEN** the card explains once that this SSH connection runs as administrator and cannot safely configure the regular user's Trello setup
- **AND** it directs the owner to use a suitable normal-user Core connection, a non-administrator connection for the Core user or local setup as the regular user
- **AND** Requirements does not show All ready or a misleading count of repairable requirements, and unusable Save, Install and board controls are absent

#### Scenario: Safe remote setup and uncertain failures
- **WHEN** a safely identified Core connection or compatible direct-SSH connection is selected
- **THEN** explicit runtime Install/Update and account/board actions remain usable and target-bound
- **AND** a transient disconnection or failed permission check remains an honest failure, not a fabricated unsupported-host or ready result

#### Scenario: Stale unsupported response
- **WHEN** the owner changes machines or disables the plugin before an unsupported-host reply arrives
- **THEN** the obsolete reply cannot replace the new selection's guidance, names or controls

### Requirement: Owner guidance and isolated verification
Documentation SHALL cover Settings/headless setup, token generation, authorization, commands, safe errors, revocation and remote provisioning, including same-user credential access and client-policy bypass. Regressions SHALL use fake credentials, disposable stores and injected provider/transport. Real Core proof SHALL be separately opt-in with fake inputs and disposable homes, never a routine test's live-machine dependency. Running-card evidence SHALL use an isolated disposable app.

#### Scenario: Documented security boundary
- **WHEN** the owner follows README's Trello link
- **THEN** guidance distinguishes client read-only policy from a server-issued read-only token, explains revocation and same-user limitations, and discloses offline global-access propagation limits
- **AND** it explains the trusted Core memory exposure and lack of an interactive READY-before-secret guarantee

#### Scenario: Offline regression execution
- **WHEN** ordinary Trello regressions execute
- **THEN** no real Trello request, credential discovery, user-home read, real remote machine, production deployment or live agent action occurs

#### Scenario: Card help and readiness
- **WHEN** the owner views the Trello card
- **THEN** its short description says that agents can read and update cards on chosen boards and retains the API key/token link
- **AND** concise Settings copy explains that agents running as the same user on that machine can read its token and recommends a separate token for that machine
- **AND** Requirements distinguishes missing credentials, blocked checks and ready account setup without treating zero boards as an account requirement
- **AND** cached saved status does not claim a still-valid token without successful explicit verification

#### Scenario: Disposable native proof
- **WHEN** the changed card is demonstrated in a running app
- **THEN** fake inputs, injected provider and Core/SSH responses, and disposable local/remote homes exercise the actual packaged card
- **AND** before/after evidence is outside the checkout and every started app, disposable Core and handoff server is stopped before handoff

#### Scenario: Opt-in real Core proof
- **WHEN** the authorized Core acceptance fixture runs against this machine's normal-user Core and an available selected remote Core
- **THEN** public installation and stdin canaries exercise the real transport with captured machine/session/user/home and token context, using disposable homes/bins and fake credentials only
- **AND** injected provider responses exercise successful owner lifecycle without real Trello traffic, while a plain fake credential request cannot be claimed as successful live Trello authentication
- **AND** refusal, disconnect/unknown-outcome and remote-installed CLI independence are recorded separately from mock-only proof
- **AND** no pre-existing Core or live agent is stopped or reconfigured and no real private setup is read or overwritten

#### Scenario: Installed screenshot instructions
- **WHEN** an agent reads installed help without this checkout
- **THEN** it explains reading attachment IDs, listing metadata, downloading an original/preview to a private directory and inspecting the printed local path
- **AND** it documents size/type limits, external-link refusal, no uploads/deletes and no credentials in copied URLs

## ADDED Requirements

### Requirement: Explicit authenticated Core setup trust
Before sending credentials, setup SHALL validate the captured configured machine/Core identity, session, normal execution principal, profile and resolved home using a public probe over its existing authenticated connection. The fixed destination worker SHALL recheck that binding and runtime revision before use or commit. Core SHALL be documented as a trusted secret recipient, not proof against a compromised destination.

#### Scenario: Public preflight before secret dispatch
- **WHEN** the owner saves credentials through Core
- **THEN** fresh public capability and destination evidence matches the captured selection, normal-user token, user/profile/home and Core identity/session before any secret-bearing exec is started
- **AND** mismatched, malformed, expired, unavailable or elevated evidence refuses without sending credentials
- **AND** neither machine display name nor claimed username alone proves the destination

#### Scenario: Identity changes after preflight
- **WHEN** routing, Core session, execution user/home or expected runtime changes between preflight and destination processing
- **THEN** the worker refuses use/commit for a mismatching binding and the caller does not publish replacement-host success
- **AND** documentation acknowledges that Core already received the input and a compromised trusted Core could read, retain or misuse it despite that refusal

### Requirement: Desktop-independent execution-host Trello
After explicit setup, the installed remote CLI SHALL use that host's protected credentials, board grants and last acknowledged control to contact Trello directly. Desktop shutdown SHALL NOT become a data-access dependency. Updates SHALL preserve private setup; rotation/removal SHALL conservatively clear old authority. Offline control changes SHALL remain pending without replay or claims of remote revocation.

#### Scenario: Desktop is unavailable after setup
- **WHEN** a previously configured remote CLI is invoked with no desktop bridge or connection available
- **THEN** it enforces its local activation, board and write policy and reaches Trello directly if network/token access permits
- **AND** no desktop credential broker, mounted source checkout or live setup session is required

#### Scenario: Runtime update and token replacement
- **WHEN** the owner explicitly updates the runtime or replaces/removes credentials through the captured Core route
- **THEN** update preserves private setup, while replacement/removal clears the previous board/write authority and requires fresh explicit grants
- **AND** no desktop token is searched for or copied automatically

#### Scenario: Global access cannot reach a host
- **WHEN** a global Access change cannot contact a configured Core host
- **THEN** Settings retains a named Pending/Retry state and the host keeps its last acknowledged rights, including any earlier write access
- **AND** a fresh explicit application is required; reconnect alone does not replay a write grant
