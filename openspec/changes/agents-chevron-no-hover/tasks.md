# Tasks

## 1. Agents group headers expose one accessible whole-row toggle

- [ ] 1.1 Replace the Agents group chevron control with a passive same-size indicator, move focus/keyboard/accessibility ownership onto the row, and retain its existing hover; verify label/count/chevron-area clicks and Enter/Space each toggle once without navigation in `tests/agents-grouping.test.mjs`.
- [ ] 1.2 Extend existing Agents and shared sidebar-header tests to reject descendant action/focus/hover/pressed targets, preserve expanded/collapsed accessible state, and explicitly retain Spaces square-hover and independent selection/fold behavior; run `node --experimental-vm-modules tests/agents-grouping.test.mjs`.
- [ ] 1.3 Retain chevron/count/status axes, row heights and compact omission while replacing old hover assertions; run `node --experimental-vm-modules tests/agents-dot-column.test.mjs` and `node --experimental-vm-modules tests/header-trailing-column.test.mjs`, including existing 100%/130% open/folded cases.
- [ ] 1.4 Update only applicable sidebar testing guidance to describe the single Agents row target and unchanged Spaces controls; verify the documented focused commands match the changed tests and retain the other-sidebar findings in the handoff.
