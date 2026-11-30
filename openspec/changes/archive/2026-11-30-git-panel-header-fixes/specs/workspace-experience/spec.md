## MODIFIED Requirements

### Requirement: Shared header trailing column
Customization-owned sidebar and pane header-type rows SHALL derive trailing slot width, panel-inner-edge inset, icon centre line and adjacent trailing-tool spacing from one shared definition. Present trailing icons SHALL share that panel-relative centre line across surfaces, with existing glyph sizes and hit targets preserved. This SHALL apply at 100% and 130% zoom in compact and expanded layouts without creating absent controls.

#### Scenario: Sidebar and pane headers
- **WHEN** Spaces and Agents headings show options controls, machine rows show plus/disclosure, connected-space rows show count/disclosure, agent-group rows show count/disclosure, or Custom terminal/agent/Start/file pane headers show their tools
- **THEN** their rightmost glyph centres have the same inset from their respective panel inner edges
- **AND** Files and Git header Close, Git's Open/Closed three-dots options control and repository disclosures use that same inset
- **AND** the customization-owned workspace brand header and shared modal title rows derive their trailing icon placement from that definition too, while modal body margins and heights remain unchanged
- **AND** Git stages use a local derived exception that halves the stage-to-row-right-edge gap rather than ending on the icon axis, without moving any header control
- **AND** adjacent tools and numeric controls derive their placement from the same shared spacing, without changing counts, ordering, actions, hover/focus/busy treatments or hit-target sizes

#### Scenario: Compact and expanded layouts
- **WHEN** a panel becomes compact, a machine/repository/group folds or a pane splits or maximises
- **THEN** every still-present trailing header control follows the same panel-inner-edge-relative contract at both zoom levels
- **AND** compact presentations that intentionally omit a heading, count or disclosure do not gain an empty placeholder or new action
- **AND** connected-child ordering, native selection, reveal/pagination and drag behavior remain unchanged

#### Scenario: One adjustment reaches every consumer
- **WHEN** only the shared trailing inset or spacing is changed
- **THEN** complete-renderer geometry for each sidebar heading, machine, connected-space, agent group, Git header/tab/repository, pane header, workspace brand header and shared modal header changes by the derived common amount
- **AND** the Git stage trailing inset derives its reduced-gap exception locally without replacing or changing that shared definition
- **AND** nested gutters and differently sized 24px/28px targets cannot retain independent hardcoded centre lines
- **AND** borders and outer highlight gutters do not change
