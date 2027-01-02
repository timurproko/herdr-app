## MODIFIED Requirements

### Requirement: Sidebar update dots pulse only for explicit checks and active updates
The expanded Settings gear and collapsed More trigger SHALL show one six-pixel accent dot at the existing upper-right position during explicit checks and reported update runs. Only opacity SHALL pulse, using the sidebar working-dot rhythm. Otherwise the existing availability rules SHALL apply: steady for a pending update, hidden otherwise. No error or completion color SHALL be introduced.

#### Scenario: An update starts with or without a pending dot
- **WHEN** Check now is actively checking native, Custom or plugin updates, or an update is launching, downloading or installing as reported by the updater
- **THEN** the mounted gear or collapsed More trigger shows one pulsing dot even if no update was previously available
- **AND** an active update run continues to pulse after Settings closes
- **AND** an existing dot pulses in place without changing its size, position or color

#### Scenario: All updates complete
- **WHEN** the last active operation finishes and no update remains available
- **THEN** the footer dot disappears without reopening Settings or waiting for the recent-check confirmation to expire

#### Scenario: Availability without activity
- **WHEN** an update is available but no check or update is running
- **THEN** both footer widths show the original steady accent dot with no animation

#### Scenario: Overlapping work, failure and expiry
- **WHEN** one operation ends, fails or expires while another is still active
- **THEN** the one dot continues pulsing until the last active operation settles or expires
- **AND** failure or expiry alone leaves no dot, while retained confirmed availability leaves only the steady dot

#### Scenario: Scheduled and abandoned checks stay quiet
- **WHEN** a scheduled check or background plugin scan runs, or a stale checking flag remains after the initiating Settings window closes
- **THEN** that check alone never pulses the gear or More dot, even if another Settings window is open
- **AND** a native App build capable of updates or waiting for restart is not evidence of downloading

#### Scenario: Other update indicators
- **WHEN** a footer dot pulses solely because an explicit check is active
- **THEN** menu entries and Updates navigation retain their existing availability-only behavior

#### Scenario: Settings Updates row during an update run
- **WHEN** Settings is open while the updater reports a Core update it manages, a launched or running Custom update, or a running plugin update batch
- **THEN** the Updates navigation row shows its one seven-pixel accent dot pulsing with the same working-dot rhythm, even if no update was previously available
- **AND** a check, a managed Core, a failed run or an expired run never pulses it, leaving the steady dot only while an update remains available
