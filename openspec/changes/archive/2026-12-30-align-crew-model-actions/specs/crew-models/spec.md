# Spec Delta

## MODIFIED Requirements

### Requirement: Ordered worker editing
Worker models SHALL support Normal, Hard, Simple, On demand and existing global numbered rules while preserving saved coordinator, project and role overrides. Editing SHALL preserve unmodified fields, scoped inheritance, rule numbers and on-demand positions. Local drafts SHALL support the approved pointer and keyboard interactions.

#### Scenario: Navigate worker cards
- **WHEN** a person views worker lists or navigates them by keyboard or drag
- **THEN** the default order is On demand, Hard, Normal, numbered rules, Simple, Not in use; a saved display order replaces that default, with rules independently placed but still in numeric order
- **AND** Not in use presents its heading, hint and chips in the same bordered card layout as the tiers, with a muted archive mark matching the tier marks in size, spacing and vertical alignment and retaining the model count
- **AND** the display order alone changes neither saved configuration nor dispatch or fallback order

#### Scenario: Tier and rule headings
- **WHEN** a person views a worker tier or numbered rule, including empty or collapsed cards
- **THEN** the header keeps its title and applicable controls without a description beside the title or space reserved for one
- **AND** rule titles, saved conditions, editing and dispatch semantics are unchanged
- **AND** On demand has a manual pointer mark, Creative and other numbered rules a star, and Hard, Normal and Simple retain their level bars
- **AND** each mark precedes the title, followed by any edit pencil and then the right-side controls, and is a flat theme-tinted graphic with the same visual size and vertical alignment as Hard, never a font or emoji symbol

#### Scenario: Empty tier
- **WHEN** a tier has no models
- **THEN** only its header row is shown, without filler or reserved space, with Add model and drag targets still available
- **AND** inheritance and the manual-only nature of On demand are unchanged

#### Scenario: Read a worker list
- **WHEN** a worker list has rows
- **THEN** the wide table shows only Model, Account, Effort and Floor as column headings in that order, with account values left-aligned to the Account heading
- **AND** the Effort heading and dropdowns have the same left edge and width as the card’s Default effort dropdown, followed by Floor under Add model
- **AND** all tiers, On demand and numbered rules share the same column alignment, with no # heading, row-number cells or space reserved for them at any width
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
- **THEN** the Model field including × is immediately followed by the Edit model pencil, then Account, Effort, Floor and the row grip, separated by the shared gap
- **AND** when narrow, Model, pencil and grip remain on the first line; Account, Effort and Floor wrap together below
- **AND** the leading header mark, Model heading when shown, Model field border and wrapped controls line start at the same left card inset as Coordinator fields, not at the title text after the mark
- **AND** Model text and Add model use the same horizontal padding as compact Effort; long names truncate without obscuring × or interfering with its separate action
- **AND** the plain outline Edit model pencil matches Edit rule and is the only row control that opens Edit model
- **AND** the row pencils align in one column and the row grips align in the rightmost column directly under the card grips, including when fields wrap; Edit rule stays beside its title
- **AND** the pencil opens Edit model for applicable account, reasoning effort and quota floor settings, while × removes the row and Effort remains directly adjustable
- **AND** for a provider-managed login, Reasoning effort follows the model name without a login explanation, account selector or reserved space

#### Scenario: Replace a worker model in place
- **WHEN** the person accepts a different model from a tier or numbered rule row's Model field
- **THEN** only that draft row changes, retaining its list, position, supported effort and floor and using the selected model's normal dispatch binding
- **AND** if the replacement does not support the previous effort, effort falls back to Auto
- **AND** a saved account valid for the new choice is kept; otherwise the row uses the same account default as a fresh add (Auto for Claude workers, provider login for managed choices)
- **AND** a rejected duplicate or invalid model leaves the original row intact and explains the problem without closing the picker

#### Scenario: Not in use spacing
- **WHEN** Not in use has models
- **THEN** its hint sits the same distance above the first chip row as Coordinator labels above their controls, without adding table columns
- **AND** a single divider between header and hint matches a populated tier’s line, insets and spacing at wide and narrow widths, including when the count later reaches zero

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
- **AND** the below-floor hint lists usable models in effective order using their displayed names instead of row numbers, adding the safe account label only for names repeated in the list
- **AND** the display never reorders stored rows, auto-selects On demand or substitutes another list when none is usable
- **AND** the page uses passive evidence and offers no account discovery dialog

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

#### Scenario: Distinguish selection from focus
- **WHEN** a result is selected for Coordinator or replacement, or models are checked or pinned in a worker picker
- **THEN** selected rows show a subtle background without a row outline and keep their accessible selection state; multi-select rows also show the checked checkbox
- **AND** only the currently focused row has additional subtle focus feedback, even among multiple checked rows or beneath a resting pointer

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
- **AND** rows, chips, editors, skipped-choice notices and launch confirmations share the provider and catalog display name or a humanized ID such as GPT-6 Astra Mini or Claude Fable 5.2; trailing date stamps are omitted unless needed to distinguish same-provider names, in which case a suffix such as (2025-05-14) identifies the dated choice
- **AND** a provider-managed start uses matching known names or a readable fallback without depending on an extra catalog read; Claude still requires validated saved account data
- **AND** use reflects the draft, including hard tasks, normal tasks, simple tasks, on demand or not in use, without hiding additional memberships or treating a rule model as unused
- **AND** the agent is not printed as part of the row but search still matches provider, readable name, raw model, agent and qualified IDs such as anthropic/claude-opus-4-7

#### Scenario: Duplicate catalog aliases
- **WHEN** an eligible concrete equivalent exists for a bare Claude opus, sonnet or haiku alias
- **THEN** model choices show the concrete entry rather than a duplicate alias, retaining different versions, providers and aliases without an eligible equivalent
- **AND** filtering the display never changes saved identities or the agent used for dispatch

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
- **AND** skipped reasons and actionable notices remain available outside the three-field card, without presenting the fallback list or directing the person to a removed editor

#### Scenario: Compact coordinator controls
- **WHEN** the Coordinator section is displayed
- **THEN** Coordinator and Workers have matching plain headings, accessible names, alignment and spacing above their cards, without a Coordinator icon
- **AND** the Coordinator heading remains outside its card, which frames only Model, Account and Effort with the same border, radius, background and padding as a worker tier at every width
- **AND** all three fields use the same compact select appearance and inner horizontal padding as worker row Effort, with labels above the controls
- **AND** the Model heading and field border start at the left content edge of the card at every width
- **AND** at wide widths Model, Account and Effort match the left edges and widths of their worker columns, and Effort also aligns with Default effort in the worker card headers
- **AND** at narrow widths Model fills the card content width; Account and Effort evenly split the next line with the shared gap and no worker gutter
- **AND** there is no Fallback order row, divider, summary, Edit order pencil, reserved vertical space or fallback editor, even with cached data or saved backups

#### Scenario: Choose a coordinator model
- **WHEN** a person activates the coordinator field labelled and accessible as Model
- **THEN** it opens the same Add model dialog as the worker tiers, with search, scrolling results, Cancel and Accept
- **AND** neither Profile settings nor Auto is a picker entry; accepting a model changes the launch draft only and cancellation changes nothing

#### Scenario: Saved coordinator mode
- **WHEN** the saved choice uses the profile or automatic fallback order
- **THEN** the Model field reads “Profile settings” or “Auto” respectively, with no model substituted or draft created
- **AND** opening and dismissing the picker or applying worker-only changes leaves that mode and its launch behavior intact

#### Scenario: Exact accounts and ordered backups
- **WHEN** selecting a coordinator model, changing its account or setting effort with saved backups present
- **THEN** Claude requires an explicitly selected saved account and never offers account Auto, while provider-managed choices cannot pin a login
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
