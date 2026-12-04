# browser-tabs Delta

## ADDED Requirements

### Requirement: Persistent default Browser search engine
Browser SHALL offer a collapsible Settings section in its Plugins card with one standard right-aligned dropdown labelled Default search engine. Choices SHALL be Google, DuckDuckGo, Bing, Brave and Startpage, initially Google. The choice SHALL persist as a plugin preference across app restarts and plugin disable/re-enable, apply across Browser tabs and remain independent of the selected Settings machine.

#### Scenario: Default and standard Settings control
- **WHEN** the person expands Settings in the Browser plugin card without a saved engine choice
- **THEN** Default search engine displays Google in the shared standard dropdown aligned to the normal right-hand control column
- **AND** opening the dropdown offers Google, DuckDuckGo, Bing, Brave and Startpage

#### Scenario: Save and restore
- **WHEN** the person selects Bing, closes and reopens Settings, restarts the app, or disables and re-enables Browser
- **THEN** Bing remains the saved default search engine
- **AND** changing the Settings machine does not select a different engine

### Requirement: Address searches use the current engine without changing URL classification
Browser SHALL convert non-URL, non-localhost-port address text into an HTTPS query for the current default engine, encoding the complete trimmed query as data. Existing URL/domain/localhost-port detection, blank handling and unsupported-address refusals SHALL remain unchanged. Missing, malformed or unrecognized engine settings SHALL use Google without rewriting unrelated preferences.

#### Scenario: Every engine receives encoded text
- **WHEN** the person submits non-URL text containing spaces, Unicode or query delimiters with each supported engine selected
- **THEN** Browser navigates to that engine's fixed HTTPS search endpoint with the complete encoded trimmed query
- **AND** query delimiters do not become independent URL parameters or executable code

#### Scenario: Already-open tabs use the next choice
- **WHEN** two Browser tabs are already open and the person changes Default search engine in Settings
- **THEN** each tab's next submitted search uses the new engine without reopening tabs or restarting Browser
- **AND** the setting change alone does not navigate, reload or discard either existing page

#### Scenario: Direct navigation stays direct
- **WHEN** the person submits an explicit HTTP(S) URL, a recognized bare domain, localhost address, supported loopback address, valid numeric port or about:blank under any engine
- **THEN** Browser produces the same direct navigation destination as before this change rather than a search
- **AND** empty text, invalid numeric ports and previously refused schemes retain their existing handling

#### Scenario: Missing or invalid preference
- **WHEN** no engine was saved or the saved value is malformed or unrecognized
- **THEN** the next address search uses Google and does not change unrelated plugin or display preferences
- **AND** an installation that previously used the hard-coded DuckDuckGo fallback gets Google until a different engine is explicitly selected
