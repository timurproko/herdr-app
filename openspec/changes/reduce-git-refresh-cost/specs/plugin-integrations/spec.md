## ADDED Requirements

### Requirement: Changed-only Git refresh publication
A refresh SHALL publish coherent PR rows, counts, cursors, pin and open Details facts. Equivalent facts SHALL NOT trigger a data update. Facts ready together SHALL be applied together without delaying a ready repository for an unrelated pending one. The existing loading, error and rate-refusal transitions SHALL remain observable.

#### Scenario: An unchanged refresh completes while the user is working
- **WHEN** a refresh returns equivalent facts for the shown panel and its open Details dialog
- **THEN** it settles the existing work feedback without republishing rows, pagination, pin or Details facts
- **AND** it does not defer a genuine subsequent PR or check change

#### Scenario: A refresh produces new facts
- **WHEN** several related facts become ready together in a current refresh
- **THEN** they replace the corresponding last-good facts as one consistent update, with unchanged ordering, scroll and selection behavior
- **AND** a slow, folded or failed sibling repository does not delay a ready repository or erase its facts

#### Scenario: Read context changes or a refusal arrives during refresh
- **WHEN** navigation or disablement retires work, or a confirmed rate refusal occurs while another read is active
- **THEN** retired results cannot update the replacement view, and applicable refusals and retry deadlines remain effective and observable
- **AND** explicit Refresh and pre-action identity and safety rechecks remain independent of cached presentation facts
