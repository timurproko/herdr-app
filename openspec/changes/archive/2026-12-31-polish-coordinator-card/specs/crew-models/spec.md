# Spec Delta

## MODIFIED Requirements

### Requirement: Coordinator choice and account safety
The editor SHALL keep the home-wide launch preference independent of worker scopes. It SHALL distinguish pending edits from saved policy and retain skipped reasons and blocked remedies without displaying routine running or next-start summaries. Unknown values SHALL remain unknown.

#### Scenario: Coordinator card without routine status
- **WHEN** the section renders at any width, including with a live coordinator
- **THEN** the Coordinator heading has no Next start tag or How it works link and no running status row or live dot follows it
- **AND** a usable saved choice or profile settings alone produce no next-start line or reserved space

#### Scenario: Quiet opening while reads settle
- **WHEN** Intelligence opens from placeholders or a cached display and the policy and installed profile reads finish in either order
- **THEN** no cached warning, routine checking message or provisional problem appears or reserves space between Coordinator and Workers during opening
- **AND** a healthy result leaves Workers in place, while confirmed read failures and persistent problems still show their normal remedies once the relevant reads settle
- **AND** profile detection neither blocks unrelated editing nor permits an unverified Coordinator change to be saved
- **AND** manual Refresh likewise shows no temporary checking line or extra gap while profile detection runs
- **AND** when policy returns before detection, the same saved CLI keeps its last confirmed caption and icon on that machine, even across repeated reopens; partial reads cannot replace the confirmed snapshot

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
- **AND** at standard widths all four fields share one row; Model spans the worker Model and pencil columns, leaving the same gap before Account as between Account and Effort
- **AND** at standard widths Account and Effort match the left edges and widths of their worker columns, Effort aligns with Default effort, and Profile fills the space above Floor and its grip
- **AND** only at narrow widths Model fills the card content width, Account and Effort evenly split the next line with the shared gap and no worker gutter, and Profile fills the last line
- **AND** there is no Fallback order row, divider, summary, Edit order pencil, reserved vertical space or fallback editor, even with cached data or saved backups

#### Scenario: Recognize the launch profile
- **WHEN** a person opens Profile or views a selected CLI in the closed field
- **THEN** each CLI name is preceded by the same profile icon and tint as in Settings → Profiles on the selected machine, or the generic shell glyph when no profile icon is available
- **AND** a1, Claude Code, Codex, Pi, OpenCode and Copilot follow this rule independently of the model provider; placeholders and “From plan” have no CLI icon
- **AND** CLIs confirmed only by Crew use their native profile icons when available, and a saved CLI missing from the options keeps its caption with the shell glyph
- **AND** choosing by keyboard or pointer updates the closed icon and caption together without changing option order, accessible names, selection marks or draft-only behavior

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
