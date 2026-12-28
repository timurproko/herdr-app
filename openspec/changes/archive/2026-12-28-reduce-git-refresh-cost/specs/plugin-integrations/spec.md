## ADDED Requirements

### Requirement: Changed-only Git refresh diagnostics
A composed Git list or targeted read and its dependent checks SHALL publish only the final changed routine diagnostic, not one update per stage. Genuine rate refusals SHALL publish promptly even if a newer phase is still reading. Git SHALL retain its existing coherent rows, counts, cursors, pin, Details and activity feedback.

#### Scenario: An unchanged refresh completes while the user is working
- **WHEN** a refresh returns equivalent facts for the shown panel and its open Details dialog
- **THEN** it settles existing work feedback without repeating the equivalent shared diagnostic or triggering a new Details read
- **AND** it does not defer a genuine subsequent PR or check change

#### Scenario: A refresh produces new facts
- **WHEN** several related facts become ready together in a current refresh
- **THEN** they replace the corresponding last-good facts under the existing publication rules, with unchanged ordering, scroll and selection behavior
- **AND** folded or failed siblings retain their existing independent read and recovery handling

#### Scenario: Read context changes or a refusal arrives during refresh
- **WHEN** navigation or disablement retires work, or a confirmed rate refusal occurs while another read is active
- **THEN** retired results cannot update the replacement view, and applicable refusals and retry deadlines remain effective and observable
- **AND** explicit Refresh and pre-action identity and safety rechecks remain independent of cached presentation facts

### Requirement: Lifecycle-owned Git verification demand
Current, All and folder Git panels SHALL send provider verification hints from entry, the existing context lifecycle or explicit refresh, not from unchanged paints. A stale coordinator paint SHALL NOT discard last-good worker routing or grant read or action authority.

#### Scenario: Repeated paints and expired verification
- **WHEN** a settled panel paints again with unchanged inputs, including after its old request is no longer recent
- **THEN** draining the work queued by the paints publishes no new fleet request
- **AND** the existing lifecycle still requests verification after proof expires, without waiting for another paint or user action
