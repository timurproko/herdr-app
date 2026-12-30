# crew-models Specification

## Purpose

Let people inspect and safely change the next coordinator and worker model choices for an existing Crew home without disturbing running work.

## Requirements

### Requirement: Read the selected home's saved settings
Settings → Plugins → Crew → Intelligence SHALL use the selected machine's existing absolute home and Crew's v1 commands exclusively. Opening SHALL be passive. The shared Settings header, navigation, controls and spacing SHALL frame the Coordinator card above Workers, with usable narrow layouts and a draft-only Apply/Discard footer.

#### Scenario: Open the renamed page
- **WHEN** a person navigates from the Crew card by pointer or keyboard
- **THEN** the row and its accessible name are Intelligence, the page title and any accessible rendering of it are Crew Intelligence and the back action still leads to Plugins
- **AND** directions to this page use Intelligence and the same saved settings remain available without migration

#### Scenario: Shared page insets
- **WHEN** Intelligence is shown at the same width and zoom as Plugins, including a narrow layout
- **THEN** the Coordinator card, Workers heading, and list cards use the same left and right content boundaries as Plugins cards
- **AND** content stays clear of the scrollbar and every list remains reachable by scrolling

#### Scenario: Configured home
- **WHEN** the person opens Intelligence on a supported machine
- **THEN** the saved preference, backups, effort, global lists and rules remain accessible, including unlisted choices, with saved row order preserved within each list; card order is presentation-only
- **AND** no effective fallback, current session, fixture or guessed default replaces saved values
- **AND** opening neither writes nor refreshes discovery, signs in, starts work or creates a home

#### Scenario: Empty or legacy setup
- **WHEN** Crew reports missing policy, no managed launch or inherited levels
- **THEN** the page shows the actual empty, legacy or inherited state without selecting a model or converting the policy

#### Scenario: Unsupported tool
- **WHEN** Crew lacks the required contract or advertises an incompatible version
- **THEN** the page body shows only “Crew needs an update.” with no model controls
- **AND** offline machines, missing homes, refused operations and failed reads have distinct feedback instead of a false empty policy or update claim

#### Scenario: Page is no longer active
- **WHEN** the page closes, changes machine or home, or Crew is disabled
- **THEN** obsolete callbacks cannot publish results or dispatch queued or follow-up work
- **AND** the closed editor runs no background work, adds no render work to other panels and never rewrites unchanged shared values

### Requirement: Coordinator choice and account safety
The editor SHALL keep the home-wide launch preference independent of worker scopes. It SHALL distinguish pending edits from saved policy and retain skipped reasons and blocked remedies without displaying routine running or next-start summaries. Unknown values SHALL remain unknown.

#### Scenario: Coordinator card without routine status
- **WHEN** the card renders at any width, including with a live coordinator
- **THEN** the Coordinator heading has no Next start tag or How it works link and no running status row or live dot follows it
- **AND** a usable saved choice or profile settings alone produce no next-start line or reserved space under Fallback order

#### Scenario: Coordinator needs attention
- **WHEN** launch edits are pending or the saved plan is blocked
- **THEN** pending edits prompt the person to apply them for the next start, otherwise an account requirement prompts account selection and other unusable choices prompt review
- **AND** skipped choices still show their reasons

#### Scenario: Compact coordinator controls
- **WHEN** the Coordinator card is displayed
- **THEN** Model, Account and Effort use the same compact select appearance as worker row Effort, with their labels above the controls

#### Scenario: Choose a coordinator model
- **WHEN** a person activates the coordinator field labelled and accessible as Model
- **THEN** it opens the same Add model dialog as the worker tiers, with search, scrolling results, Cancel and Enter model ID
- **AND** choosing a coordinator model changes the launch draft only, cancellation changes nothing and Profile settings and Auto remain available

#### Scenario: Exact accounts and ordered backups
- **WHEN** selecting a coordinator model, adding or changing backups, removing or reordering them, or setting effort
- **THEN** Claude requires an explicitly selected saved account for each row and never offers account Auto, while provider-managed choices cannot pin a login
- **AND** model Auto follows approved order and effort Auto remains independent

#### Scenario: Saved Claude Auto
- **WHEN** an existing preferred choice or backup has a Claude Auto account
- **THEN** the row stays visible as skipped with “Pick a Claude account for the coordinator” and no account is silently selected
- **AND** submitting a changed launch list requires correcting or removing invalid rows, without rewriting launch choices on unrelated worker edits

#### Scenario: Account display and remediation
- **WHEN** accounts appear in a row, menu, detail, tooltip or accessible name
- **THEN** only catalog local-part labels with safe collision disambiguation are used, never a full address or opaque reference as a caption
- **AND** account labels, addresses and raw payloads stay out of logs, preferences and command arguments
- **AND** the page does not switch a login or change account policy

### Requirement: Ordered worker editing
Worker models SHALL support Normal, Hard, Simple, On demand and existing global numbered rules while preserving saved coordinator, project and role overrides. Editing SHALL preserve unmodified fields, scoped inheritance, rule numbers and on-demand positions. Local drafts SHALL support the approved pointer and keyboard interactions.

#### Scenario: Navigate worker cards
- **WHEN** a person views worker lists or navigates them by keyboard or drag
- **THEN** the tiers follow On demand, Hard, Normal, Simple in that order, with numbered rules still grouped after Normal and Not in use last
- **AND** Not in use presents its heading, hint and chips in the same bordered card layout as the tiers
- **AND** the display order alone changes neither saved configuration nor dispatch or fallback order

#### Scenario: Empty tier
- **WHEN** a tier has no models
- **THEN** only its header row is shown, without filler or reserved space, with Add model and drag targets still available
- **AND** inheritance and the manual-only nature of On demand are unchanged

#### Scenario: Read a worker list
- **WHEN** a worker list has rows
- **THEN** the wide table shows #, Model, Account, Floor and Effort in order, with account values left-aligned to the Account heading
- **AND** neither wide nor narrow rows display Agent or Quota left cells, their Next marker or space for those columns; the remaining values and controls stay aligned with their fields
- **AND** adding or editing a model retains its agent information and the saved agent still determines dispatch

#### Scenario: Edit and move rows
- **WHEN** a person adds, edits, removes, drags, Alt-copies, reorders with Alt plus arrows or uses the grip menu to move or copy a row
- **THEN** the target list and position reflect the action, copies are independent, and invalid duplicate insertions do not lose the source
- **AND** Claude workers retain Auto or a specific account, row Auto inherits list effort and no floor is distinct from a numeric floor

#### Scenario: Find choices
- **WHEN** the person uses search, custom worker ID entry or Not in use
- **THEN** results and navigation use the selected scope and local catalog without per-keystroke calls, and saved unlisted rows remain editable without claiming availability
- **AND** the heading reads Workers visually and accessibly and leads directly into the lists without Accounts, Overrides, Jump to, the drag hint row, How Crew picks link or a gap for them

#### Scenario: Scroll a long Add model list
- **WHEN** a person opens Add model for a tier with more choices than fit in the dialog
- **THEN** a visible Settings scrollbar controls the list and the mouse wheel over the dialog scrolls its list rather than the page underneath
- **AND** while the modal is open the background stays fixed even at either list limit or over the backdrop, and closing restores page scrolling at the previous position

#### Scenario: Scoped rules and overrides
- **WHEN** a person edits global rule text or models with saved overrides present
- **THEN** saved overrides and accounts remain available for dispatch without an override editor or account management dialog, and unchanged masked text is not written back
- **AND** Creative work uses the saved first rule when present, not a second list; only the last rule can be deleted and the page offers no Add rule control or empty space for it

#### Scenario: Effective order and account refresh
- **WHEN** account or model availability is displayed or explicitly refreshed
- **THEN** only recent, attributable evidence affects order; known exhausted, signed-out or unavailable choices are skipped, unknown quota retains position and below-floor choices come last in relative order
- **AND** the display never reorders stored rows, auto-selects On demand or substitutes another list when none is usable
- **AND** the page uses passive evidence and offers no account discovery dialog

### Requirement: Revision-bound publication and recovery
Each draft SHALL retain its machine, home and original source revision. Apply SHALL preview the exact typed changes, require a matching source revision and apply once with that expectation, including null for absence. A successful write SHALL reread Crew. Changes SHALL affect only future selections, never running work.

#### Scenario: Refresh, leave or discard
- **WHEN** refreshing a dirty page, navigating back, switching machines, closing or pressing Escape
- **THEN** refresh preserves the draft and its revision, and leaving cannot silently discard edits or retarget them to another home
- **AND** Discard and confirmed abandonment drop local edits only

#### Scenario: Another editor or ambiguous submission
- **WHEN** preview sees another revision, Crew refuses a stale write, or the outcome of a submitted write is uncertain
- **THEN** the page explains the condition and reloads authoritative settings before further writes, without automatic rebasing, overwriting or replay
- **AND** a refused preview never proceeds to apply

#### Scenario: Original setup and recovery
- **WHEN** the person views the page or resets worker levels
- **THEN** Reset uses the opening snapshot and changes only the global worker draft without clearing overrides or launch policy
- **AND** the page provides no Original setup, conversion or restore controls and does not modify stored backups or receipts or suppress Crew’s normal backup on Apply
