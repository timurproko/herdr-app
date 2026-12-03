# Plugin integrations delta

## ADDED Requirements

### Requirement: Disabled plugin card status
Every disabled plugin card SHALL show a Disabled label through the existing shared status-badge presentation and right-column alignment. The label SHALL be derived from plugin enablement, not prerequisite results, and SHALL appear even when requirements are unchecked or absent. Showing it SHALL NOT initiate checks, clear preferences or misrepresent retained requirement facts as enabled readiness.

#### Scenario: Disabled Browser with unchecked requirements
- **WHEN** Browser is off and its Requirements section has no known status
- **THEN** its card shows Disabled in the shared trailing status column rather than only an unexplained Check action
- **AND** enabling removes Disabled and restores normal requirement status behavior

#### Scenario: Every plugin and Settings scale
- **WHEN** any plugin is disabled, including one without prerequisites, at 100%, 125%, 130% or 150% host scale
- **THEN** the same shared card renderer supplies Disabled using existing badge styling without shifting switches, section actions or chevrons from the established Settings right-column grid
- **AND** unrelated saved plugin settings and requirement results remain unchanged by the display label
