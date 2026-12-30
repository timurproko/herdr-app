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
- **THEN** the wide table shows only Model, Account, Floor and Effort as column headings in that order, with account values left-aligned to the Account heading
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
- **THEN** the Model field including × is separated from Account by the same gap as Floor from Effort, including when controls wrap to the next line
- **AND** the leading header mark, Model heading when shown, Model field border and wrapped controls line start at the same left card inset as Coordinator fields, not at the title text after the mark
- **AND** Model text and Add model use the same horizontal padding as compact Effort; long names truncate without obscuring × or interfering with its separate action
- **AND** each row ends with one plain outline Edit model pencil matching Edit rule immediately followed by the row drag grip, with no other row edit affordance for that dialog
- **AND** the row pencils align in one column and the row grips align in the rightmost column directly under the card grips, including when fields wrap; Edit rule stays beside its title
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
- **AND** the below-floor hint lists usable models in effective order using their displayed names instead of row numbers
- **AND** the display never reorders stored rows, auto-selects On demand or substitutes another list when none is usable
- **AND** the page uses passive evidence and offers no account discovery dialog
