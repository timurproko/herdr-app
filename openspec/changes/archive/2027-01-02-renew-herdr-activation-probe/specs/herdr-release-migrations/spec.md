## ADDED Requirements

### Requirement: Activation probe renewal
A merge that changes the migration workflow or tool files SHALL NOT end an explicit activation. The recorded manual probe SHALL stay the activation, and publication SHALL accept the newest successful hosted no-write probe of the current files on the default branch, manual or scheduled. A run SHALL write only after such a probe has finished.

#### Scenario: Stale probe is renewed
- **WHEN** publication is activated and no successful no-write probe of the current migration files exists
- **THEN** the next scheduled run runs the hosted no-write probe instead of an evaluation and writes nothing
- **AND** the run after it publishes without a new recorded run ID

#### Scenario: Renewal never replaces the activation
- **WHEN** publication is disabled or the recorded run is not a successful manual no-write probe on the default branch
- **THEN** no run renews the probe and no run writes proposals

#### Scenario: Overrides do not renew
- **WHEN** a run with refresh or version overrides finds the probe stale
- **THEN** it fails and names a default-branch run without overrides as the way to renew the probe
