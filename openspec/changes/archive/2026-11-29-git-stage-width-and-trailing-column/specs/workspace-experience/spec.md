# Spec Delta

## ADDED Requirements

### Requirement: Shared header trailing column
Customization-owned sidebar and pane header-type rows SHALL derive trailing slot width, panel-inner-edge inset, icon centre line and adjacent trailing-tool spacing from one shared definition. Present trailing icons SHALL share that panel-relative centre line across surfaces, with existing glyph sizes and hit targets preserved. This SHALL apply at 100% and 130% zoom in compact and expanded layouts without creating absent controls.

#### Scenario: Sidebar and pane headers
- **WHEN** Spaces and Agents headings show options controls, machine rows show plus/disclosure, connected-space rows show count/disclosure, agent-group rows show count/disclosure, or Custom terminal/agent/Start/file pane headers show their tools
- **THEN** their rightmost glyph centres have the same inset from their respective panel inner edges
- **AND** Files and Git header Close, Git bulk disclosure and repository disclosures use that same inset
- **AND** the customization-owned workspace brand header and shared modal title rows derive their trailing icon placement from that definition too, while modal body margins and heights remain unchanged
- **AND** a Git stage's right edge lies on that icon axis, not on a separately chosen list-padding edge
- **AND** adjacent tools and numeric controls derive their placement from the same shared spacing, without changing counts, ordering, actions, hover/focus/busy treatments or hit-target sizes

#### Scenario: Compact and expanded layouts
- **WHEN** a panel becomes compact, a machine/repository/group folds or a pane splits or maximises
- **THEN** every still-present trailing header control follows the same panel-inner-edge-relative contract at both zoom levels
- **AND** compact presentations that intentionally omit a heading, count or disclosure do not gain an empty placeholder or new action
- **AND** connected-child ordering, native selection, reveal/pagination and drag behavior remain unchanged

#### Scenario: One adjustment reaches every consumer
- **WHEN** only the shared trailing inset or spacing is changed
- **THEN** complete-renderer geometry for each sidebar heading, machine, connected-space, agent group, Git header/tab/repository/stage, pane header, workspace brand header and shared modal header changes by the derived common amount
- **AND** nested gutters and differently sized 24px/28px targets cannot retain independent hardcoded centre lines
- **AND** borders and outer highlight gutters do not change

## MODIFIED Requirements

### Requirement: Space rename trailing alignment
Inline space rename SHALL retain 24px action buttons and a 4px input-to-actions gap shared with tab rename. Its inter-button gap SHALL use the shared trailing-tool spacing. Cancel SHALL occupy the machine-chevron axis on every space row, replacing coordinator disclosure while editing. Confirm SHALL share the machine-plus and child-count axis to its left. Editing SHALL retain captured target, full initial selection and existing Enter, Escape and blur behavior.

#### Scenario: Parent child and ordinary inline editors
- **WHEN** rename opens on a coordinator, child or ordinary space
- **THEN** the Cancel target shares the machine/coordinator chevron centre and 24px hover bounds with the sidebar's 8px outer gutter preserved
- **AND** Confirm uses the shared adjacent-tool gap on the machine-plus and child-count axis, the input ends 4px before Confirm, and ordinary tags/count/disclosure are suppressed while editing
- **AND** Enter saves only the captured space, Escape or blur cancels unchanged, and repeated rename does not reset an existing draft or selection
