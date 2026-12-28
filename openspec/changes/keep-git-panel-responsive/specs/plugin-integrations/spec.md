# Git window responsiveness

## ADDED Requirements

### Requirement: Git panel preserves whole-window responsiveness
Showing or refreshing Git SHALL keep the rest of the window responsive at the panel-closed level for an equivalent terminal and sidebar workload. Performance improvements SHALL preserve the native activity line, visible Git interaction and published facts, read authority and refresh cadence.

#### Scenario: Interact while a loaded Git panel is idle or updating
- **WHEN** a terminal is producing output and the person types, scrolls, changes tabs or spaces, or hovers, folds or opens a sidebar menu with Git open
- **THEN** the panel adds no reproducible slowdown to interaction latency, frame times or long UI stalls compared with equivalent panel-closed runs
- **AND** the same holds during ordinary automatic and manual updates, while Git still shows correct loading and refresh feedback and keeps its existing navigation, fold, scroll, and row behavior

#### Scenario: Equivalent repaint or read progress
- **WHEN** an unrelated window repaint or an intermediate read stage leaves the visible Git facts unchanged
- **THEN** unchanged work does not repeatedly delay unrelated controls or terminal paint, and read attempts remain accounted for and inspectable
- **AND** a real selection, presentation, or authority change is handled promptly; obsolete work cannot publish or act in a newer context
- **AND** newly observed rate-refusal evidence is published without waiting for another read or batch to finish, without replacing newer phase facts
- **AND** captured provider collections are display-only; live task membership is resolved from current native collections before granting read or action authority
