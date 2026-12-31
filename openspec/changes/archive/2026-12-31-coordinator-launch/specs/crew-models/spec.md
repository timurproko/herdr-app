# Spec Delta

## MODIFIED Requirements

### Requirement: Read the selected home's saved settings
Settings → Intelligence SHALL use the selected machine's existing absolute home and Crew's v1 commands exclusively for policy. Opening SHALL be passive. The shared Settings header, navigation, controls and spacing SHALL frame the plain Coordinator heading and its card above Workers, with usable narrow layouts and a draft-only Apply/Discard footer.

#### Scenario: Immediate, read-only first paint
- **WHEN** Intelligence opens before fresh data arrives
- **THEN** the Coordinator card, Workers heading and tier cards appear immediately using the machine's last confirmed in-memory display or disabled placeholders on first use
- **AND** the existing header Refresh icon spins without adding a status line, placeholder or extra gap above the cards
- **AND** cached data cannot stage edits, reorder, publish, leak another machine's choices or supply the write revision; only a fresh consistent response enables editing in place

#### Scenario: Header-only refresh feedback
- **WHEN** Intelligence refreshes on entry, machine change or a manual request
- **THEN** the header Refresh icon rotates while the read is pending, rejects duplicate requests and stops on completion or failure, respecting the shared minimum feedback interval for manual clicks
- **AND** a previous page or machine cannot stop a later refresh or leave an unrelated page spinning; genuine failures still show their normal recovery message

#### Scenario: Passive concurrent reads
- **WHEN** the selected home has been validated
- **THEN** independent reads proceed concurrently within host capacity, without duplicate inspection or catalog refresh, and inconsistent revisions do not enable editing

#### Scenario: Open the renamed page
- **WHEN** a person opens Intelligence from the Settings sidebar
- **THEN** the top-level entry and its accessible name are Intelligence, with the matching outline brain icon after Usage and before Plugins, and the page title is Crew Intelligence
- **AND** the page opens directly without a Plugins back action or migration of saved settings

#### Scenario: Open from the Crew card
- **WHEN** a person views Plugins → Crew and follows Intelligence
- **THEN** a single standard navigation row with a right chevron occupies the former Profiles slot above Treehouse and opens the same top-level page for the selected Settings machine
- **AND** the Crew Profiles row, role toggle page, Add a crew profile link and plugin Claude account selector are absent, without removing ordinary Profiles, saved role flags, order or login data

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
- **THEN** the saved preference, effort, global lists and rules remain accessible, including unlisted choices, with saved row order preserved within each list; card order is presentation-only
- **AND** saved coordinator backups remain in Crew without a list or editor in Intelligence
- **AND** no effective fallback, current session, fixture or guessed default replaces saved values
- **AND** opening neither writes nor refreshes Crew discovery, signs in, starts work or creates a home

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
- **AND** a usable saved choice or profile settings alone produce no next-start line or reserved space

#### Scenario: Coordinator needs attention
- **WHEN** launch edits are pending or the saved plan is blocked
- **THEN** pending Coordinator edits show Apply and Discard without “Apply to update the next start.” or any replacement line or gap in the card or footer
- **AND** required account and invalid draft messages remain visible; without pending Coordinator edits an account requirement prompts account selection and other unusable choices prompt review
- **AND** skipped reasons and actionable notices remain available outside the four-field card, without presenting the fallback list or directing the person to a removed editor

#### Scenario: Compact coordinator controls
- **WHEN** the Coordinator section is displayed
- **THEN** Coordinator and Workers have matching plain headings, accessible names, alignment and spacing above their cards, without a Coordinator icon
- **AND** the Coordinator heading remains outside its card, which frames only Model, Account, Effort and Profile in that order with the same border, radius, background and padding as a worker tier at every width
- **AND** all four fields use the same compact select appearance and inner horizontal padding as worker row Effort, with labels above the controls
- **AND** the Model heading and field border start at the left content edge of the card at every width
- **AND** at standard widths all four fields share one row; Model, Account and Effort match the left edges and widths of their worker columns, Effort aligns with Default effort, and Profile fills the space above Floor and its grip
- **AND** only at narrow widths Model fills the card content width, Account and Effort evenly split the next line with the shared gap and no worker gutter, and Profile fills the last line
- **AND** there is no Fallback order row, divider, summary, Edit order pencil, reserved vertical space or fallback editor, even with cached data or saved backups

#### Scenario: Choose a coordinator model
- **WHEN** a person activates the coordinator field labelled and accessible as Model
- **THEN** it opens the same Add model dialog as the worker tiers, with search, scrolling results, Cancel and Accept
- **AND** neither Profile settings nor Auto is a picker entry; accepting a model changes the launch draft only and cancellation changes nothing

#### Scenario: Saved coordinator mode
- **WHEN** the saved choice uses the profile or automatic fallback order
- **THEN** the Model field reads “Profile settings” or “Auto” respectively, with no model substituted or draft created
- **AND** Auto shows “From plan” in Profile until a specific model is chosen; Profile settings requires setup before a Coordinator start
- **AND** opening and dismissing the picker or applying worker-only changes leaves the saved launch policy intact

#### Scenario: Exact accounts and ordered backups
- **WHEN** selecting a coordinator model, changing its account or setting effort with saved backups present
- **THEN** Claude Code requires an explicitly selected saved account and never offers account Auto, while provider-managed choices cannot pin a login
- **AND** saved model Auto shows “Automatic” for Account, follows Crew’s order and leaves effort Auto independent; no caption or remedy references the removed list
- **AND** Herdr validates only the visible Coordinator choice; hidden backups never disable Apply or change on worker-only edits

#### Scenario: Crew rejects an unusable hidden account
- **WHEN** a person applies a valid launch edit with saved backups
- **THEN** the original backups are submitted unchanged for preview, including their identities, account bindings and order
- **AND** on account refusal Apply omits Claude Auto backups first, previews again and preserves signed-out accounts if accepted; only a remaining account refusal permits omitting no-longer-saved Claude accounts
- **AND** all other backups stay in order and a successful preview at the same revision is required before a single write
- **AND** an unrelated refusal, uncertain result or changed revision cannot cause a cleanup write or write replay

#### Scenario: Auto with no usable choices
- **WHEN** a saved Auto launch edit would leave no usable choice after rejected backups are excluded
- **THEN** no write occurs and the person sees “Choose a coordinator model.” instead of a generic refusal or a reference to the removed list
- **AND** opening a blocked Auto choice points to Model, not the disabled Account; unrelated worker refusals retain their own messages

#### Scenario: Saved Claude Auto
- **WHEN** an existing preferred choice or backup has a Claude Auto account
- **THEN** no account is silently selected; an invalid preferred choice prompts “Pick a Claude account for the coordinator” but a valid preferred choice remains editable and applicable despite a Claude Auto backup

#### Scenario: Account display and remediation
- **WHEN** accounts appear in a row, menu, detail, tooltip or accessible name
- **THEN** only local-part labels with safe collision disambiguation or a known Copilot GitHub login are used, never a full address or opaque reference as a caption
- **AND** account labels, addresses and raw payloads stay out of logs, preferences and command arguments
- **AND** the page does not switch a login or change account policy

### Requirement: One choice per provider and model
All model selection surfaces SHALL present a consistent provider and readable model name without a runner suffix or embedded runner selector. Each eligible provider and model pair SHALL appear once in a choice list even when multiple agents can run it. The separate Coordinator Profile field SHALL identify the launch CLI. The saved dispatch configuration SHALL retain the required agent information.

#### Scenario: Consistent model captions
- **WHEN** a person sees the Coordinator field, worker rows, Add model, Not in use, model editing or move dialogs, skipped-choice notices or a launch choice confirmation
- **THEN** the same provider and model use the same readable naming, with no agent suffix or runner in model tooltips or model accessible names
- **AND** provider or model branding such as Claude remains visible, and Profile, account, effort and skipped-choice information remain distinct from the model name

#### Scenario: Multiple eligible runners
- **WHEN** more than one agent can run the same provider and model
- **THEN** search, paging and filtering still yield a single choice, and searching by hidden agent or qualified ID does not change its execution default
- **AND** only eligible variants participate for that caller, existing bindings survive unchanged, new worker choices use the applicable default without asking for an agent, and Coordinator retains all compatible variants for Profile
- **AND** separate saved rows, accounts, list order and fallback positions are never silently merged, removed or reassigned

#### Scenario: Compact unused model chips
- **WHEN** the person views Not in use
- **THEN** compact rounded pills wrap across lines in the normal app font with muted provider followed by model name, for example Claude Opus 5.6, Copilot GPT-6 Luna, Copilot Claude Haiku 5.5 or Codex GPT-6.2 Sol
- **AND** the count and pages reflect unique unused models; use by any variant in a worker list removes the chip until the last use is removed
- **AND** the known count follows the title without a dot as a separate “0 models”, “1 model” or “N models” label matching the selected count’s muted color, size and regular weight; an unknown count is not reported as zero

#### Scenario: Act on an unused chip
- **WHEN** a person activates a chip or drags it onto a populated or empty tier
- **THEN** activation offers the existing destination choice and dropping targets the indicated tier and position, even after card reordering
- **AND** cancel changes nothing, adding updates just the intended list and removing the last worker occurrence makes the chip available again

## ADDED Requirements

### Requirement: Installed coordinator profiles and model compatibility
Profile SHALL list all installed agent CLIs detected on the selected machine once each, independently of Crew support. Compatibility SHALL come from Crew for the exact provider, model and harness, not a local support list. Only Apply SHALL save a chosen harness as `preferred.harness` through the existing revision-bound launch edit for that home.

#### Scenario: Installed is not the same as supported
- **WHEN** installed CLIs include hidden profiles, several profiles for the same CLI and a CLI not yet supported by Crew
- **THEN** each installed CLI is selectable once, including the hidden and unsupported ones, without Terminal, custom arguments or uninstalled entries
- **AND** a provider name alone does not establish that its namesake CLI is installed or compatible

#### Scenario: Separate coordinator and worker catalogs
- **WHEN** Crew supplies `coordinatorHarnesses` and `coordinatorModels`
- **THEN** Coordinator offers every model reported per CLI without additional Herdr filtering, keeping every exact variant for Profile compatibility and supported efforts; worker choices, defaults and Not in use continue using only `harnesses` and `models`
- **AND** this full coordinator catalog takes precedence over legacy alias suppression; the selectable model is not a promise that Crew will accept the chosen profile on Apply
- **AND** Copilot's `github-copilot/claude-opus-5.5` and Claude Code's `claude-opus-5-5` remain distinct choices with distinct login rules, never aliases

#### Scenario: Prior managed catalog
- **WHEN** an older managed Crew omits both coordinator fields
- **THEN** its existing catalog and coordinator support verdicts still supply Claude Code, a1 and Pi routes, without granting support to other installed CLIs or requiring an update for existing managed routes
- **AND** a present empty coordinator-only catalog adds no extra routes but leaves the original agents' own coordinator entries intact

#### Scenario: Explicit coordinator discovery
- **WHEN** a person presses Intelligence Refresh
- **THEN** Crew is asked for refreshed model listings and unavailable coordinator lists retain their last reported choices with feedback
- **AND** opening remains passive, installed CLI discovery never blocks unrelated editing, and detection failure is shown as unknown rather than no installed profiles
- **AND** per-model effort choices take precedence over harness defaults and Crew's effort and unsupported-choice reasons from `coordinatorReasons` are shown safely
- **AND** positive `coordinatorOmitted` counts or an entire advertised coordinator catalog omitted for space produce a visible partial-list notice without affecting worker choices

#### Scenario: Accept a different model
- **WHEN** a person accepts a different coordinator model
- **THEN** a compatible Profile stays selected; otherwise a sole compatible installed CLI fills the draft, multiple matches require a choice and zero matches show No compatible profile with refresh or setup guidance
- **AND** a valid saved login and supported effort survive, otherwise the new choice requires its applicable login and uses Auto for unsupported effort
- **AND** all installed CLIs remain in the dropdown and no selection writes policy before Apply

#### Scenario: Apply a profile change
- **WHEN** a person changes Profile without changing Model and presses Apply
- **THEN** the exact selected variant is previewed and saved once on success, without a parallel Herdr default, changes to worker bindings or effects on running sessions
- **AND** if Crew cannot run that combination, Apply explains which profile cannot run which model, retains the draft for correction and neither writes nor substitutes a runner or backup
- **AND** a newly supported route can succeed on the strength of Crew's answer without expanding a Herdr launch allowlist

#### Scenario: Crew refuses an unsupported coordinator
- **WHEN** preview or apply returns `unsupported-coordinator` for the chosen route
- **THEN** the person sees the relevant profile, model and safe reason, including login or effort problems when reported, with no automatic substitution, backup removal or write retry

#### Scenario: Refresh with lost installation or login
- **WHEN** the saved profile or login disappears or fresh installation evidence is unavailable
- **THEN** the saved choice remains visible with an appropriate repair or retry message, not a guessed replacement, and unrelated worker editing remains available with valid policy reads
- **AND** switching machines reloads installation evidence for the selected target without borrowing another machine's choices or accepting late results
