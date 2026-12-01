## ADDED Requirements

### Requirement: Agents Space groups combine machines
With **Group agents by: Space**, Agents SHALL show one group per displayed name, exact in case and spelling, combining every machine's agents. Count and folded status SHALL cover all members; rows SHALL keep machine labels and order. The group SHALL sit at its earliest member's existing position and have one fold state. Priority, pins, selection and Spaces SHALL be unchanged.

#### Scenario: Same name on two machines
- **WHEN** the local machine and `pc2` both have agents grouped under `coordinator`
- **THEN** Agents shows one `coordinator` header whose count is the total of both machines' agents
- **AND** the `pc2` row still shows its `pc2` label while the local row shows none

#### Scenario: Folded merged group status
- **WHEN** a merged group is folded and one machine's member is working while another machine's member is idle
- **THEN** the header shows the same aggregated status dot a single-machine group with those members would show

#### Scenario: Position and fold state
- **WHEN** a name exists locally and on a remote machine
- **THEN** the merged group sits in the local block at its local Spaces position
- **AND** folding it hides the agents of every machine and keeps that state when another machine's agent arrives or leaves

#### Scenario: Different case or Priority mode
- **WHEN** group names differ only in case, or Agents is grouped by Priority
- **THEN** differently cased names stay separate groups and Priority sections and order are unchanged
