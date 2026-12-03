## ADDED Requirements

### Requirement: Canonical Git repository display casing
Git SHALL display repository names with canonical casing from existing GitHub repo or PR responses, falling back to remote-URL casing before those facts are available. Open/Closed group headers, tooltips, held-source labels and other repository text SHALL share that display name. Case-insensitive grouping, caches, pins and read routing SHALL retain normalized identities. Display casing SHALL NOT trigger extra requests.

#### Scenario: Mixed casing names one repository
- **WHEN** remote URLs or task links use different casing for one repository and existing GitHub facts report its canonical name
- **THEN** Git shows one repository group with that canonical casing in both Open and Closed, ordinary and coordinator views
- **AND** case-only changes do not split caches, pins or groups or add reads

#### Scenario: Display before canonical facts
- **WHEN** a repository has a remote or PR URL but no canonical GitHub name yet
- **THEN** displayed repository text retains the URL's casing, and a later existing response replaces it with canonical casing without changing its internal identity

## MODIFIED Requirements

### Requirement: Stable sidebar Loading text anchor
Shared sidebar loading rows SHALL align the leading status dot's left edge to the first replacement header or filename text anchor. Loading SHALL follow with Plugins Checking's 7px dot, 4px gap, working colour, pulse and vertical centring. Label baseline, row height and text size SHALL match the replacement row. No trailing dot or gutter hanging SHALL remain. Read admission, loading lifecycle and warm-content retention SHALL remain unchanged.

#### Scenario: Loading replaced by repository header
- **WHEN** a cold Git read finishes and its Loading row is replaced by the first repository header
- **THEN** the dot's former left edge equals the header text's left edge and the Loading label keeps the header's baseline, line-box height and row height
- **AND** before completion the label follows the leading dot with a 4px gap, without a trailing dot or gutter hanging

#### Scenario: Shared consumer parity
- **WHEN** Files or another shared sidebar consumer replaces its loading row with content
- **THEN** the dot's left edge uses the first filename or content text column and the Loading label retains first-row vertical geometry and text size
- **AND** dot diameter, gap, colour, pulse and vertical centring match Plugins Checking at 100% and 130% zoom
- **AND** Files Loading matches its real 21px filename line box rather than preserving the old 19.5px Loading box; its loaded filename geometry stays unchanged

### Requirement: One complete-lifecycle Git loading animation
Ordinary and coordinator Git SHALL show one loading animation at a time: a cold Loading dot matching Plugins Checking or a stationary full-width 1px accent line immediately below the header for warm work. The line SHALL ease from zero opacity, breathe from zero on a 2400ms ease-in-out cycle, and ease back to zero on completion. The cold dot SHALL retain a nonzero breathing minimum. Reduced motion SHALL stay static. Other loading lifecycles SHALL remain unchanged.

#### Scenario: Cold ordinary and coordinator work
- **WHEN** enabled shown Git begins work without compatible previously shown content
- **THEN** cold Loading shows a leading 7px dot at the first header text anchor, followed by a 4px gap and blue 12px text with the header's vertical geometry, using Plugins Checking's 1100ms ease-in-out opacity pulse from 0.25 to 1 and no moving line or repository headers
- **AND** actionable failures, coherent inventory publication and count uncertainty remain unchanged

#### Scenario: Warm background and manual work
- **WHEN** shown Git performs warm return, verification, manual, webhook or safety work
- **THEN** one full-width thin accent line eases in from transparent and breathes by opacity only without positional motion, stepping or a sudden full-line first frame, while the existing list remains mounted without body Loading or Stale text
- **AND** overlapping work retains the same animation lifecycle until the last pending operation finishes and Refresh stays static, at normal contrast and usable for fresh replacement reads
- **AND** routine rerenders do not restart the line at full opacity or reset its phase

#### Scenario: Idle failure cooldown and retired callbacks
- **WHEN** work completes or fails
- **THEN** the warm line eases smoothly to zero before its presentation retires, without changing list geometry or asserting additional active work
- **AND** hide, disable or context retirement removes obsolete feedback immediately; obsolete work cannot retain or clear a newer context's loading feedback
- **AND** dormant cooldowns and uncertain totals do not assert active warm work; unresolved cold inventory may retain Loading only while active work or a scheduled eligible retry exists

#### Scenario: Work resumes during exit
- **WHEN** new eligible same-context work starts while the line is fading out
- **THEN** the line resumes smoothly without a full-opacity flash or a stale cleanup removing current activity

#### Scenario: Reduced motion
- **WHEN** reduced motion is requested
- **THEN** Git uses a static dim line or dot with the same geometry and work admission conditions, without an animation loop or animated entrance or exit
- **AND** other panels' loading feedback retains its existing reduced-motion behavior
