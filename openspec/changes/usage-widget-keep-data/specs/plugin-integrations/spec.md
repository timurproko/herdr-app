# Spec Delta

## ADDED Requirements

### Requirement: Pinned Usage retains last-known numeric values
The Usage sidebar SHALL retain each pinned quota's last known finite percentage until a matching numeric replacement arrives, including during pending, stale, timed-out, failed, unavailable or empty refreshes. Only a pinned quota without a known numeric value SHALL display `---`. History SHALL be isolated by machine, account and quota window; saved display values SHALL NOT establish freshness or authorize actions.

#### Scenario: Pending refresh and successful replacement
- **WHEN** a refresh starts after a pinned quota has displayed a numeric value
- **THEN** the same number remains throughout the pending refresh, including beyond the presentation TTL or collection timeout
- **AND** a current successful matching numeric result replaces it directly without an intervening placeholder

#### Scenario: Failure or empty result
- **WHEN** a refresh fails, returns an unavailable account, omits a known account or pinned window, returns no reports, or returns no finite percentage for that window
- **THEN** each affected pin retains its previous numeric value, including zero
- **AND** independently successful numeric updates replace only their matching pins

#### Scenario: No previous numeric value
- **WHEN** a pinned quota has never supplied a finite percentage and has no valid saved display history
- **THEN** it displays `---` without borrowing another account's, window's or machine's value
- **AND** its first successful numeric result replaces the placeholder

#### Scenario: Presentation recreation and restart
- **WHEN** the sidebar is recreated or the app restarts with a valid saved private Usage cache containing matching display values
- **THEN** the sidebar shows those values immediately without waiting for collection, regardless of their age
- **AND** absent, malformed or incompatible saved history remains safely unknown without fabricating a number

#### Scenario: Scope and preference changes
- **WHEN** the selected machine, pinned account, quota window, pin order or Used/Remaining choice changes
- **THEN** each displayed number belongs to its exact pin and machine and uses the selected percentage mode
- **AND** unpinning or disabling Usage preserves existing preference and lifecycle semantics without new collection from widget leaves

#### Scenario: Compact and accessible presentation
- **WHEN** retained values are shown in the expanded sidebar or inspected through the compact sidebar's hover content or accessibility label
- **THEN** those surfaces agree on the same known percentages and preserve existing provider identity, order, navigation and layout
- **AND** no new status message, badge, control or timer is introduced

#### Scenario: Display history cannot authorize a reset
- **WHEN** a retained value is stale, failed, restored after restart, or remains visible while a reset awaits its authoritative follow-up
- **THEN** it grants no automatic-spend authority and does not invent a successful refill or reset availability
- **AND** existing dialog failure/recovery feedback, strict collection freshness, enable generations and obsolete-reply rejection remain authoritative
