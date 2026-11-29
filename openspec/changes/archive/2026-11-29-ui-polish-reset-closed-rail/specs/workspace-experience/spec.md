# Spec Delta

## ADDED Requirements

### Requirement: Compact sidebar item highlight parity
Compact agent and space rows SHALL share the same highlight size, corner radius, panel-relative horizontal position and inset in both selected and hovered states. Number, badge and status content SHALL retain existing behavior. Geometry SHALL remain aligned at supported zoom levels without altering expanded rows or native selection targets.

#### Scenario: Selected and hovered rail items
- **WHEN** a compact agent or space is selected or hovered at 100% or 130% zoom
- **THEN** their highlight bounds, radius and panel-relative horizontal inset match
- **AND** single- and double-digit agent labels retain their existing number/status content and captured focus target

### Requirement: Compact machine folding includes new-space action
Folding a machine in the compact sidebar SHALL hide its new-space plus together with its spaces, leaving the machine icon available as the fold toggle. Expanding SHALL restore eligible space rows and the plus under existing connection guards. This presentation change SHALL NOT alter expanded-sidebar behavior or create a space.

#### Scenario: Machine with spaces
- **WHEN** a local or connected remote machine with spaces is folded in the compact rail
- **THEN** neither its space rows nor its new-space plus is rendered or interactive
- **AND** activating its still-visible machine icon expands the group and restores both

#### Scenario: Machine without spaces
- **WHEN** a local or connected remote machine without spaces is folded in the compact rail
- **THEN** its plus disappears while its machine toggle remains visible
- **AND** expansion restores the eligible plus without fabricating a space row
