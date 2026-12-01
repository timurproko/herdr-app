# Spec Delta

## MODIFIED Requirements

### Requirement: Header-position Git body feedback
Ordinary and coordinator Git SHALL place list-replacing empty and non-read informational text at the first repository header text's left edge and vertical position, with the same single-line row height at the current zoom. Confirmed repository absence SHALL use the standard muted body empty state. Applicable read failures and status notices SHALL use the pinned notice footer instead. Shared feedback in other panels SHALL remain unchanged.

#### Scenario: Empty tab replaces a repository list
- **WHEN** Open or Closed has no qualifying PRs and its empty text replaces the first repository header
- **THEN** the message text has the same x and y position and single-line row height as the header text at 100% and 130% zoom
- **AND** switching tabs or receiving content does not add a feedback-specific offset

#### Scenario: Error or information replaces the list
- **WHEN** a Git panel has an actionable read failure or plain read-status notice, with or without loaded rows
- **THEN** that notice appears in the pinned footer rather than replacing a body header or following the final row
- **AND** long errors remain readable without overlapping rows or hiding actions
- **AND** non-repository explanations and other non-read informational body messages retain the first header-position anchor

#### Scenario: Confirmed repository absence is an ordinary empty state
- **WHEN** the current folder is authoritatively not a Git repository, or has no GitHub repository
- **THEN** the panel retains the wording “Not a git repository” or “No GitHub repository” and renders it through the same body empty-state element as “No open pull requests”
- **AND** colour, text size, font weight, position and padding match that standard muted empty state at 100% and 130% zoom, without an error card or reserved notice footer

#### Scenario: Genuine failures remain distinct
- **WHEN** sign-in, missing GitHub CLI, access, repository-not-found, interrupted reads or request failures require applicable feedback
- **THEN** the existing actionable error treatment, footer placement, wording and recovery remain unchanged rather than being classified as repository absence
- **AND** rate limits and transient failures retain their existing quiet retry and neutral outage-notice policy

#### Scenario: Existing loading presentation
- **WHEN** unresolved cold data shows pulsing Loading or a warm list refreshes
- **THEN** the existing cold dot/text placement and lack of repository headers remain unchanged, and warm work retains its list with only the stationary under-header breathing line
- **AND** no global change moves Files or another panel's messages
