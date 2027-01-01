# Tasks

## 1. Coordinator stays available with no open space

- [x] 1.1 Enable the + menu's Coordinator row and C shortcut when no space is active, and queue one Coordinator request marked as needing a new space.
- [x] 1.2 Cover the enabled row, the shortcut, repeats and disabled Crew with no space in `tests/space-start.test.mjs`.

## 2. Coordinator starts in a newly opened space

- [ ] 2.1 Have the tab bar's runner open the space through the New space request, wait for it, then continue the Coordinator launch there.
- [ ] 2.2 Cover Start page on and off, a refused space request and a space that never appears in windowless launch tests.
