## MODIFIED Requirements

### Requirement: Custom-owned command palette
Custom SHALL provide its command palette as owned customization output using public host/UI capabilities, without requiring a native palette patch. Every Custom palette trigger SHALL toggle the same focused overlay; a repeat activation SHALL close it without flicker or reopening from outside dismissal. Dismissal SHALL return focus normally. Other layouts, the native command and reserved escape hatch SHALL retain native behavior.

#### Scenario: Open and dismiss the owned palette
- **WHEN** the user presses Ctrl+Shift+P or clicks Custom's commands status-bar opener on a capable host
- **THEN** one owned palette opens with focused text input, preserving its top-centered popup presentation
- **AND** repeated shortcut, Escape or backdrop dismissal closes it without changing sessions or injecting input

#### Scenario: Native opener outside Custom
- **WHEN** a non-Custom layout or an explicit native app.palette command opens the native palette
- **THEN** the native palette remains available without the owned implementation globally overriding that command

#### Scenario: Repeat pointer activation races outside dismissal
- **WHEN** the palette is open and the person clicks its commands trigger again
- **THEN** the palette closes once and stays closed through pointer-down, outside dismissal and click delivery, without a replacement overlay or visible flash
- **AND** a later independent activation opens it normally with focused input

#### Scenario: Trigger inventory and separate sidebar picker
- **WHEN** the person activates any Custom command-palette trigger by pointer or its configured shortcut
- **THEN** that trigger follows the same open/close contract
- **AND** the sidebar search icon retains its existing separate tab, space and agent picker destination rather than being silently redirected to commands

#### Scenario: Repeat sidebar search activation
- **WHEN** the person clicks the sidebar search icon while its picker is open
- **THEN** the picker closes once without flicker or reopening from the same press
- **AND** a later independent activation opens that same picker normally
