# Spec Delta

## MODIFIED Requirements

### Requirement: Custom-owned command palette
Custom SHALL provide its command palette as owned customization output using public host/UI capabilities, without requiring a native palette patch. Every Custom palette trigger SHALL toggle the same focused overlay; a repeat activation SHALL close it without flicker or reopening from outside dismissal. Dismissal SHALL return focus normally. Other layouts, the native command and reserved escape hatch SHALL retain native behavior.

#### Scenario: Open and dismiss the owned palette
- **WHEN** the user presses Ctrl+Shift+P or clicks Custom's commands status-bar opener on a capable host
- **THEN** one owned palette opens with focused text input, using the same native dialog positioning rule as Settings and Usage instead of a fixed top offset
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

## ADDED Requirements

### Requirement: Stable native-dialog search placement
The owned palette and Jump picker SHALL follow Settings and Usage's native window-relative dialog placement, including the host's vertical rule, without independent top offsets or painted backdrops. Their full-height surfaces SHALL remain stable while filtering. Palette SHALL retain its 620px width, 410px outer height and 85% height cap, constrained to available space. Jump SHALL retain its own dimensions and destination.

#### Scenario: Matching ordinary modal placement across zooms
- **WHEN** palette, Jump, Settings and Usage are opened in the same disposable window at 100% or 130% app zoom
- **THEN** the search surfaces follow the same native dialog positioning rule as the regular modals, whether exactly centered or vertically biased by the host
- **AND** palette and Jump retain native backdrop dimming and their respective surface dimensions, subject to available-space limits

#### Scenario: Filtering does not move the search surface
- **WHEN** the person filters palette or Jump from a full result list to a short or empty list and clears the query without resizing the window
- **THEN** the full-height surface's bounds remain unchanged rather than recentering around the remaining results
- **AND** native scrolling, search focus, keyboard navigation and outside-click dismissal remain available

#### Scenario: Smaller window
- **WHEN** the window cannot fit the palette's normal height within its 85% height cap
- **THEN** its surface fits the available bounded height while retaining the ordinary modal positioning rule
- **AND** the search header and scrollable results remain usable without restoring the fixed 60px top offset
