# crew-models Specification

## Purpose

Let people inspect and safely change the next coordinator and worker model choices for an existing Crew home without disturbing running work.

## Requirements

### Requirement: Read the selected home's saved settings
Settings → Intelligence SHALL use the selected machine's existing absolute home and Crew's v1 commands exclusively. Opening SHALL be passive. The shared Settings header, navigation, controls and spacing SHALL frame the plain Coordinator heading and its card above Workers, with usable narrow layouts and a draft-only Apply/Discard footer.

#### Scenario: Immediate, read-only first paint
- **WHEN** Intelligence opens before fresh data arrives
- **THEN** the Coordinator card, Workers heading and tier cards appear immediately with muted refreshing feedback, using the machine's last confirmed in-memory display or disabled placeholders on first use, never a bare loading line
- **AND** cached data cannot stage edits, reorder, publish, leak another machine's choices or supply the write revision; only a fresh consistent response enables editing in place

#### Scenario: Passive concurrent reads
- **WHEN** the selected home has been validated
- **THEN** independent reads proceed concurrently within host capacity, without duplicate inspection or catalog refresh, and inconsistent revisions do not enable editing

#### Scenario: Open the renamed page
- **WHEN** a person opens Intelligence from the Settings sidebar
- **THEN** the top-level entry and its accessible name are Intelligence, with the matching outline brain icon after Usage and before Plugins, and the page title is Crew Intelligence
- **AND** the page opens directly without a Plugins back action, the Crew plugin card no longer offers Intelligence and directions point to Settings → Intelligence without migrating saved settings

#### Scenario: Crew plugin availability
- **WHEN** the Crew plugin is missing or disabled
- **THEN** the Intelligence entry is hidden and direct or stale navigation cannot open a model session or start reads
- **AND** disabling Crew while Intelligence is open retires the page and returns Settings to Plugins without writing a draft

#### Scenario: Top-level page lifecycle
- **WHEN** a person opens Intelligence directly or switches Settings sections
- **THEN** model reads start only on entry, the machine selector and Refresh target this page, and Apply and Discard remain available for pending edits
- **AND** leaving a dirty page, closing Settings or switching machine still requires an explicit decision before discarding changes

#### Scenario: Shared page insets
- **WHEN** Intelligence is shown at the same width and zoom as Plugins, including a narrow layout
- **THEN** the plain Coordinator and Workers headings and the outer edges of their cards share the Plugins card boundaries, with Coordinator fields inset inside the card like tier content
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
- **WHEN** the section renders at any width, including with a live coordinator
- **THEN** the Coordinator heading has no Next start tag or How it works link and no running status row or live dot follows it
- **AND** a usable saved choice or profile settings alone produce no next-start line or reserved space under Fallback order

#### Scenario: Coordinator needs attention
- **WHEN** launch edits are pending or the saved plan is blocked
- **THEN** pending edits prompt the person to apply them for the next start, otherwise an account requirement prompts account selection and other unusable choices prompt review
- **AND** skipped choices still show their reasons

#### Scenario: Compact coordinator controls
- **WHEN** the Coordinator section is displayed
- **THEN** Coordinator and Workers have matching plain headings, accessible names, alignment and spacing above their cards, without a Coordinator icon
- **AND** the Coordinator heading remains outside its card, which frames the fields and Fallback order with the same border, radius, background and padding as a worker tier at every width
- **AND** Model, Account and Effort use the same compact select appearance as worker row Effort, with their labels above the controls and Fallback order below the fields
- **AND** at wide widths each field starts at its worker column: Model and Effort match their worker widths, while Account spans Account and Floor up to the shared gap before Effort
- **AND** at narrow widths Model fills the card content width from the left edge of Fallback order; Account and Effort evenly split the next line with the shared gap and no worker gutter
- **AND** the Edit order pencil occupies the same trailing column as Edit model

#### Scenario: Choose a coordinator model
- **WHEN** a person activates the coordinator field labelled and accessible as Model
- **THEN** it opens the same Add model dialog as the worker tiers, with search, scrolling results, Cancel and Accept
- **AND** neither Profile settings nor Auto · use fallback order is a picker entry; accepting a model changes the launch draft only and cancellation changes nothing

#### Scenario: Saved coordinator mode
- **WHEN** the saved choice uses the profile or automatic fallback order
- **THEN** the Model field reads “Profile settings” or “Auto · use fallback order” respectively, with no model substituted or draft created
- **AND** opening and dismissing the picker or applying worker-only changes leaves that mode and its launch behavior intact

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
- **THEN** only local-part labels with safe collision disambiguation or a known Copilot GitHub login are used, never a full address or opaque reference as a caption
- **AND** account labels, addresses and raw payloads stay out of logs, preferences and command arguments
- **AND** the page does not switch a login or change account policy

### Requirement: Ordered worker editing
Worker models SHALL support Normal, Hard, Simple, On demand and existing global numbered rules while preserving saved coordinator, project and role overrides. Editing SHALL preserve unmodified fields, scoped inheritance, rule numbers and on-demand positions. Local drafts SHALL support the approved pointer and keyboard interactions.

#### Scenario: Navigate worker cards
- **WHEN** a person views worker lists or navigates them by keyboard or drag
- **THEN** the default order is On demand, Hard, Normal, Simple, Not in use; a saved display order replaces that default, with numbered rules always grouped immediately after Normal
- **AND** Not in use presents its heading, hint and chips in the same bordered card layout as the tiers
- **AND** the display order alone changes neither saved configuration nor dispatch or fallback order

#### Scenario: Tier and rule headings
- **WHEN** a person views a worker tier or numbered rule, including empty or collapsed cards
- **THEN** the header keeps its title and applicable controls without a description beside the title or space reserved for one
- **AND** rule titles, saved conditions, editing and dispatch semantics are unchanged

#### Scenario: Empty tier
- **WHEN** a tier has no models
- **THEN** only its header row is shown, without filler or reserved space, with Add model and drag targets still available
- **AND** inheritance and the manual-only nature of On demand are unchanged

#### Scenario: Read a worker list
- **WHEN** a worker list has rows
- **THEN** the wide table shows #, Model, Account, Floor and Effort in order, with account values left-aligned to the Account heading
- **AND** the visible gap from column labels to the first model controls matches the Coordinator label-to-dropdown gap in every populated table, including numbered rules
- **AND** neither wide nor narrow rows display Agent or Quota left cells, their Next marker or space for those columns; the remaining values and controls stay aligned with their fields
- **AND** new model choices retain the resolved agent internally and editing settings without changing the model preserves its configured agent for dispatch

#### Scenario: Worker provider login captions
- **WHEN** an existing fresh Usage report identifies the selected machine's provider account for a worker tier or rule row
- **THEN** Account displays the Codex email local part or Copilot GitHub login, never a full address, without new requests or login changes
- **AND** disabled Usage, stale reports and unknown or ambiguous provider identities display Provider login, while Claude Auto remains Auto and specific Claude accounts retain their catalog captions

#### Scenario: Edit a numbered rule
- **WHEN** a person opens the pencil immediately after a rule title
- **THEN** Edit rule has secondary Cancel and primary Apply on the right; only the last rule offers secondary Delete with red text on the left
- **AND** Delete opens the existing confirmation, Cancel stages nothing and Apply stages the edit without publishing it until page Apply

#### Scenario: Space and actions in worker rows
- **WHEN** a populated tier or numbered rule renders at wide or narrow width
- **THEN** the Model field including × is separated from Account by the same gap as Floor from Effort, including when controls wrap to the next line
- **AND** the tier or rule header icon starts at the row grip at both widths; only the wrapped controls line starts at Model, leaving the grip and number in their own gutter
- **AND** one plain outline Edit model pencil matching Edit rule occupies a narrow aligned column at the far right after Effort, with no other row edit affordance for that dialog
- **AND** the pencil opens Edit model for applicable account, reasoning effort and quota floor settings, while × removes the row and Effort remains directly adjustable

#### Scenario: Replace a worker model in place
- **WHEN** the person accepts a different model from a tier or numbered rule row's Model field
- **THEN** only that draft row changes, retaining its list, position, supported effort and floor and using the selected model's normal dispatch binding
- **AND** if the replacement does not support the previous effort, effort falls back to Auto
- **AND** a saved account valid for the new choice is kept; otherwise the row uses the same account default as a fresh add (Auto for Claude workers, provider login for managed choices)
- **AND** a rejected duplicate or invalid model leaves the original row intact and explains the problem without closing the picker

#### Scenario: Not in use spacing
- **WHEN** Not in use has models
- **THEN** its hint sits the same distance above the first chip row as Coordinator labels above their controls, without adding table columns

#### Scenario: Edit and move rows
- **WHEN** a person adds, edits, removes, drags, Alt-copies, reorders with Alt plus arrows or uses the grip menu to move or copy a row
- **THEN** the target list and position reflect the action, copies are independent, and invalid duplicate insertions do not lose the source
- **AND** Claude workers retain Auto or a specific account, row Auto inherits list effort and no floor is distinct from a numeric floor

#### Scenario: Find choices
- **WHEN** the person uses search or Not in use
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

#### Scenario: Successful Apply
- **WHEN** Crew confirms Apply, including an unchanged result, and the authoritative reread succeeds
- **THEN** the draft footer disappears and no success message or reserved line appears under Coordinator
- **AND** errors, stale revisions and uncertain outcomes still show their recovery messages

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

### Requirement: One choice per provider and model
All model selection surfaces SHALL present a consistent provider and readable model name without a runner label or selector. Each eligible provider and model pair SHALL appear once in a choice list even when multiple agents can run it. The saved dispatch configuration SHALL retain the required agent information.

#### Scenario: Consistent model captions
- **WHEN** a person sees the Coordinator field, worker rows, Add model, Not in use, model editing or move dialogs, fallback summaries, the fallback editor or a launch choice confirmation
- **THEN** the same provider and model use the same readable naming, with no agent suffix or runner in tooltips or accessible names
- **AND** provider or model branding such as Claude remains visible, and account, effort and skipped-choice information remain distinct from the model name

#### Scenario: Multiple eligible runners
- **WHEN** more than one agent can run the same provider and model
- **THEN** search, paging and filtering still yield a single choice, and searching by hidden agent or qualified ID does not change its execution default
- **AND** only eligible variants participate for that caller, existing bindings survive unchanged, and new choices use the applicable default without asking for an agent
- **AND** separate saved rows, accounts, list order and fallback positions are never silently merged, removed or reassigned

#### Scenario: Compact unused model chips
- **WHEN** the person views Not in use
- **THEN** compact rounded pills wrap across lines in the normal app font with muted provider followed by model name, for example Claude Opus 5.6, Copilot GPT-6 Luna, Copilot Claude Haiku 5.5 or Codex GPT-6.2 Sol
- **AND** the count and pages reflect unique unused models; use by any variant in a worker list removes the chip until the last use is removed

#### Scenario: Act on an unused chip
- **WHEN** a person activates a chip or drags it onto a populated or empty tier
- **THEN** activation offers the existing destination choice and dropping targets the indicated tier and position, even after card reordering
- **AND** cancel changes nothing, adding updates just the intended list and removing the last worker occurrence makes the chip available again

### Requirement: Reorder worker cards for display
People SHALL be able to reorder On demand, Hard, Normal, Simple and Not in use with the Usage card drag interaction. A changed order SHALL persist immediately per selected machine by stable card identity, independently of Crew policy, drafts, model order and routing.

#### Scenario: Drag a card
- **WHEN** the person drags a top-right six-dot grip or a noninteractive part of a worker card, including an empty tier
- **THEN** the grip, hover emphasis, hand cursor, dimmed source, floating label and insertion line match Usage
- **AND** dropping moves the card before an earlier target or after a later target as indicated, moving Normal with its numbered rules as one unit

#### Scenario: Reopen for the same or another machine
- **WHEN** the person returns after a drop, including after restarting or discarding draft edits
- **THEN** each machine shows its own saved order without requiring Apply; unknown or duplicate keys are ignored and missing cards follow in default order
- **AND** opening alone never writes the preference

#### Scenario: Tier identity survives a move
- **WHEN** Hard is moved above On demand and Normal and Not in use change position
- **THEN** all tier contents, default efforts, pending edits and rule numbers stay attached to their original identities and the move creates no Crew edit
- **AND** adding or editing a Hard model still targets Hard, its row grip still defaults to Normal rather than On demand, and unused models still default to Normal

#### Scenario: Independent gestures
- **WHEN** the person uses a model grip, drags a row or unused chip, or operates an embedded control
- **THEN** no card reorder starts and model actions continue to target the intended tier, regardless of its position
- **AND** dragging a card never triggers a row action or opens a control

#### Scenario: Canceled or stale card drag
- **WHEN** a drag is canceled, ends without a move, or becomes stale on refresh, navigation, machine change or plugin disablement
- **THEN** no display order or Crew edit is written and no stale drop can affect another page

### Requirement: Shared catalog-only Add model picker
The Coordinator Model field, each worker Add model action and each worker row's Model field SHALL open the same bounded Add model picker offering only eligible Crew catalog models. Worker adds SHALL allow multiple checks; Coordinator and replacement SHALL remain single-choice. Selection alone SHALL NOT edit the draft. Only acceptance of valid choices SHALL update the calling draft and close the picker.

#### Scenario: Settings bounds and scrolling
- **WHEN** any caller opens a long list, including in short, narrow or zoomed Settings
- **THEN** the entire picker stays inside Settings with a margin on all sides and its title, search and Cancel and Accept footer remain visible
- **AND** only the results scroll, with a visible scrollbar, keyboard focus reveal and no background scrolling

#### Scenario: Select before accepting
- **WHEN** the Coordinator picker opens or a new search clears a single selection
- **THEN** Accept is disabled and Enter cannot replace or set a model; Coordinator and replacement results have no checkboxes
- **WHEN** the person clicks or keyboard-selects a single-choice result other than the unchanged model in a replacement
- **THEN** one clearly highlighted, accessibly selected result enables Accept without closing the picker or editing the draft
- **AND** Tab, arrow navigation and Space remain usable and Show more never selects a model

#### Scenario: Check models across searches
- **WHEN** a person opens + Add model for a tier or numbered rule
- **THEN** each model result has the standard checkbox and Accept (0) is disabled; arrow keys move the highlight without checking and Show more is not a choice
- **WHEN** the person clicks a row or checkbox or presses Space on a highlighted model
- **THEN** that check toggles once, the Accept count reflects all checks and clearing the last check disables Accept and Enter
- **WHEN** two Astra models are checked and the person searches for Opus and checks another model
- **THEN** Accept (3) includes the two still-checked Astra models pinned above the results, where they can be unchecked without clearing the search
- **AND** changing or clearing search and paging retain checks without duplicating a displayed choice

#### Scenario: Add the checked models together
- **WHEN** the person presses Enter or accepts one or more checked models
- **THEN** the target tier or rule gains all new models in check order as one draft edit with normal add defaults, inheriting list effort with no floor
- **AND** provider/model pairs already present or repeated are skipped without changing existing rows, an all-duplicate selection creates no change and an invalid choice cannot partially add the others
- **AND** there is no policy write until Apply; cancelling drops all checks

#### Scenario: Start a replacement
- **WHEN** the person activates a worker Model field without dragging
- **THEN** the current provider and model are visibly preselected if offered, even beyond the initial page; an unlisted model stays in its saved field but is not a picker result
- **AND** Accept stays disabled and Enter makes no change until a different model is selected; returning to the same provider and model disables acceptance again

#### Scenario: Commit or abandon a selection
- **WHEN** the person uses Accept or presses Enter with an enabled selection
- **THEN** a valid selection sets the coordinator choice, adds the checked worker models or replaces the targeted worker model exactly once and closes the picker without another dialog or a policy write
- **AND** normal worker defaults and coordinator account requirements still apply, and a rejected choice explains the error without a partial edit
- **WHEN** the person cancels, closes or presses Escape instead
- **THEN** the draft is unchanged and a stale selection cannot be applied later

#### Scenario: Filter catalog models without creating custom IDs
- **WHEN** any single- or multi-select picker opens or the person searches by word or qualified ID
- **THEN** only eligible Crew catalog models are offered, grouped by provider; this reverses the earlier custom ID requirement: typed text never creates a choice, even beside a longer partial match
- **WHEN** no eligible model matches
- **THEN** a plain “No matching models” line follows any pinned checks, without a selectable Use or custom ID row
- **AND** previously saved unlisted models retain readable provider and model names and can be replaced or removed without becoming choices

#### Scenario: Read and search the catalog
- **WHEN** the person browses results
- **THEN** each model shows a narrow muted provider column such as Claude, Codex or Copilot, a readable name such as Claude Opus 5.5 or GPT-6.2 Sol, and muted right-aligned current worker use
- **AND** rows, chips, editors, fallback lists and launch confirmations share the provider and catalog display name or a humanized ID such as GPT-6 Astra Mini or Claude Fable 5.2; trailing date stamps are omitted unless needed to distinguish same-provider names, in which case a suffix such as (2025-05-14) identifies the dated choice
- **AND** a provider-managed start uses matching known names or a readable fallback without depending on an extra catalog read; Claude still requires validated saved account data
- **AND** use reflects the draft, including hard tasks, normal tasks, simple tasks, on demand or not in use, without hiding additional memberships or treating a rule model as unused
- **AND** the agent is not printed as part of the row but search still matches provider, readable name, raw model, agent and qualified IDs such as anthropic/claude-opus-4-7

#### Scenario: Duplicate catalog aliases
- **WHEN** an eligible concrete equivalent exists for a bare Claude opus, sonnet or haiku alias
- **THEN** model choices show the concrete entry rather than a duplicate alias, retaining different versions, providers and aliases without an eligible equivalent
- **AND** filtering the display never changes saved identities or the agent used for dispatch
