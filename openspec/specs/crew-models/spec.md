# crew-models Specification

## Purpose

Let people inspect and safely change the next coordinator and worker model choices for an existing Crew home without disturbing running work.

## Requirements

### Requirement: Read the selected home's saved settings
Settings → Plugins → Crew → Models SHALL use the selected machine's existing absolute home and Crew's v1 commands exclusively. Opening SHALL be passive. The shared Settings header, navigation, controls and spacing SHALL frame the approved Coordinator card above Worker models, with usable narrow layouts and a draft-only Apply/Discard footer.

#### Scenario: Configured home
- **WHEN** the person opens Models on a supported machine
- **THEN** the saved preference, backups, effort, all explicit lists, scoped overrides, rules and row fields are accessible in their stored order, including unlisted choices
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
The editor SHALL keep the home-wide launch preference independent of worker scopes. It SHALL show inspected running facts and Crew's saved-policy plan separately from draft edits, including next choice, skipped reasons, blocked remedies and How it works. Unknown values SHALL remain unknown.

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
- **AND** account details and sign-in options hand off to Usage without switching a login or changing policy

### Requirement: Ordered worker editing
Worker models SHALL support Normal, Hard, Simple, On demand, numbered rules and coordinator, project and role overrides. Editing SHALL preserve unmodified fields, scoped inheritance, rule numbers and on-demand positions. Local drafts SHALL support the approved pointer and keyboard interactions.

#### Scenario: Edit and move rows
- **WHEN** a person adds, edits, removes, drags, Alt-copies, reorders with Alt plus arrows or uses the grip menu to move or copy a row
- **THEN** the target list and position reflect the action, copies are independent, and invalid duplicate insertions do not lose the source
- **AND** Claude workers retain Auto or a specific account, row Auto inherits list effort and no floor is distinct from a numeric floor

#### Scenario: Find choices
- **WHEN** the person uses search, custom worker ID entry, Not in use, Jump or How Crew picks
- **THEN** results and navigation use the selected scope and local catalog without per-keystroke calls, and saved unlisted rows remain editable without claiming availability

#### Scenario: Scoped rules and overrides
- **WHEN** a person selects a scope, copies inherited choices, creates or removes an override, or edits rule text or models
- **THEN** only explicit edits change that scope, dependent removal requires confirmation, and unchanged masked text is not written back
- **AND** Creative work uses the saved first rule when present, not a second list; additions append and only the last rule can be deleted

#### Scenario: Effective order and account refresh
- **WHEN** account or model availability is displayed or explicitly refreshed
- **THEN** only recent, attributable evidence affects order; known exhausted, signed-out or unavailable choices are skipped, unknown quota retains position and below-floor choices come last in relative order
- **AND** the display never reorders stored rows, auto-selects On demand or substitutes another list when none is usable
- **AND** only explicit catalog refresh requests discovery and any available exact Usage evidence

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
- **WHEN** the person views Original setup or resets selected levels
- **THEN** the opening snapshot or retained historical backup supplies the original settings and reset changes only selected draft fields without clearing unrelated overrides or launch policy
- **AND** explicit legacy conversion uses a sole conversion edit; restore requires a Crew-provided same-home backup, confirmation and a separate current-revision-checked write, never a fabricated undo
