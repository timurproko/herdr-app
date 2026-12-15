# Workspace experience delta

## MODIFIED Requirements

### Requirement: Optional coordinator fleet attachment
Settings → Spaces SHALL expose **Connect fleet space to coordinator**, defaulting off and portable as a boolean. Enabled verified same-machine fleets SHALL appear as indented numbered children using the Agents child-row connector pattern and the coordinator's badge colour. Neither row SHALL show a chain; only the coordinator SHALL show Crew within an attached block. Independent native identities and ordinary selected/inactive text states SHALL remain.

#### Scenario: First use and disabled setting
- **WHEN** the preference is absent or false
- **THEN** spaces retain independent numbering, ordinary Crew tag rules, ordering and selection behavior
- **AND** no attachment-specific discovery is started

#### Scenario: Connected fleet
- **WHEN** attachment and Crew are enabled and live ownership identifies one coordinator and one fleet on the same machine
- **THEN** the fleet appears directly below the coordinator as an indented child with the same connector shape, stroke, colour and spacing as an Agents child row
- **AND** the fleet retains its own native-selection number in the ordinary 16px rounded badge, using the coordinator's resolved colour without changing the fleet's saved colour
- **AND** neither row has a chain icon, the coordinator alone has the attached block's Crew pill, and unrelated plugin tags remain
- **AND** inactive child names use ordinary muted styling and selected names retain ordinary selected foreground and weight
- **AND** worktree markers and ahead/behind counts remain available without displacing the numbered child badge or connector

#### Scenario: Compact rail attachment
- **WHEN** a verified pair is shown in the compact rail
- **THEN** both spaces retain separately selectable numbered badges in the existing size and position, using the coordinator's colour
- **AND** the rail remains badge-only without chain icons, connector lines, Crew pills or names
- **AND** expanded-mode parent folding does not hide compact badges, and ordinary hover and name/directory tooltips remain

#### Scenario: Coordinator recolouring
- **WHEN** the coordinator's colour changes while attached
- **THEN** both badges and either member's drag chip use that colour in expanded and compact views
- **AND** the fleet's saved colour and Automatic setting remain untouched

#### Scenario: Direct colour choice during fleet changes
- **WHEN** the user chooses a colour or Automatic by mouse or keyboard from a palette that targets the space whose menu was opened, and that exact native ID still exists on its captured machine
- **THEN** only that space's saved colour or Automatic choice changes, even when Crew verification is unavailable, workers exit before Crew records completion, or new children arrive
- **AND** the open palette does not redirect that choice to a different space if an attachment changes

#### Scenario: Direct source removed or replaced
- **WHEN** a direct palette's captured space ID no longer exists on its captured machine
- **THEN** no colour or Automatic write occurs, including when a same-named replacement has another native ID or the captured ID is only present on another machine

#### Scenario: Colour chosen from the attached fleet
- **WHEN** the fleet's colour menu captures a pair that remains unchanged and freshly verified at the time the user chooses a colour or Automatic
- **THEN** the palette reflects and changes the captured coordinator's colour and synchronizes both badges and either drag chip
- **AND** mouse and keyboard choices leave the fleet's saved colour and Automatic flag unchanged
- **AND** other menu actions target the clicked fleet without moving focus, names, tabs or terminals

#### Scenario: Pair changes while its colour menu is open
- **WHEN** a fleet menu targets its captured coordinator and the captured attachment changes, a member disappears, attachment is disabled or fresh action verification becomes unavailable
- **THEN** no stale colour write occurs and the action does not silently retarget another coordinator or the fleet's independent colour
- **AND** reopening after detachment uses the fleet's independent colour controls

#### Scenario: Independent navigation
- **WHEN** the user clicks a visible child rather than dragging it
- **THEN** that native fleet is selected, not the coordinator, without moving terminals
- **AND** clicking the coordinator selects the coordinator, while its separate fold control changes only disclosure

#### Scenario: Fleet name selection and hover
- **WHEN** an attached child is selected, inactive or hovered
- **THEN** its text, selected background, hover and drag-time interaction suppression match ordinary space behavior while retaining its child indentation
- **AND** compact selection and hover remain ordinary numbered-space controls without names

#### Scenario: Unverified or broken relationship
- **WHEN** no prior verified attachment exists, or completed evidence establishes an absent, ambiguous, cross-machine or changed relationship
- **THEN** unrelated spaces are not attached by name and remain ordinary spaces in their original machine groups without changing focus or sessions
- **AND** no connector crosses machine headers and no cross-machine reorder or parent fold is introduced
- **AND** uncertain refreshes retain valid remembered presentation rather than briefly detaching it

#### Scenario: Disable or preference round trip
- **WHEN** attachment or Crew is disabled
- **THEN** nesting, attached parent disclosure and inherited child colour disappear without closing or moving either space or replaying an earlier order
- **AND** independent Crew tag rules and the fleet's saved colour and Automatic setting return, as on confirmed unlinking
- **AND** only the preference boolean is exported, not fold identities, homes, tasks, terminals or pair bindings

#### Scenario: Numbered badges identify native selection targets
- **WHEN** attachment projects a fleet ahead of an unrelated space without changing native order
- **THEN** expanded rows, compact badges and drag chips retain native selection-command and shortcut numbers
- **AND** native order coordinator, unrelated space, fleet displays as coordinator 1, child fleet 3, unrelated 2, and detachment restores native row order
- **AND** attachment never silently reorders native spaces or remaps shortcuts to make displayed digits consecutive
