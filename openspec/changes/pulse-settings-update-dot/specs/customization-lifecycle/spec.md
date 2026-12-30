# Spec Delta

## ADDED Requirements

### Requirement: Settings gear pulses only during update activity
The expanded sidebar Settings gear SHALL show one six-pixel accent dot at its existing upper-right position while Settings → Updates reports checking, downloading or installing. Only opacity SHALL pulse, using the sidebar working-dot rhythm. With no active work the existing availability rules SHALL apply: steady for a pending update, hidden otherwise. No error or completion color SHALL be introduced.

#### Scenario: An update starts with or without a pending dot
- **WHEN** a native, Custom or plugin update check or run becomes active, including in the background
- **THEN** the mounted gear shows one pulsing dot even if no update was previously available
- **AND** an existing dot pulses in place without changing its size, position or color

#### Scenario: All updates complete
- **WHEN** the last active operation finishes and no update remains available
- **THEN** the gear dot disappears without reopening Settings or waiting for the recent-check confirmation to expire

#### Scenario: Availability without activity
- **WHEN** an update is available but no check or update is running
- **THEN** the gear shows its original steady accent dot with no animation

#### Scenario: Overlapping work, failure and expiry
- **WHEN** one operation ends, fails or expires while another is still active
- **THEN** the one dot continues pulsing until the last active operation settles or expires
- **AND** failure or expiry alone leaves no dot, while retained confirmed availability leaves only the steady dot

#### Scenario: Other update indicators
- **WHEN** the gear pulses solely because an update check is active
- **THEN** the compact More trigger, menu entries and Updates navigation retain their existing availability-only behavior
