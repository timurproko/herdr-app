# Tasks

## 1. Workflow-only PR card labels with unchanged stage controls

- [ ] 1.1 Filter the shared label presentation to the existing winning managed descriptor or an empty list; verify raw PR labels remain intact and stage aliases, precedence and colour assignment pass the Git stage fixture.
- [ ] 1.2 Add a rendered-card regression for dependency, GitHub Actions and arbitrary repository labels alone and mixed with all workflow stages; verify visible text, hover/accessibility attributes and probes exclude unmanaged names across ordinary/coordinator, held/pinned-compatible and ghost rows, with no empty label slot.
- [ ] 1.3 Reconcile affected label, no-label-stage, presentation-cache, render-budget and geometry fixture expectations while preserving checks/tasks, 74px geometry and existing stage action assertions; run only relevant fixtures with `node --experimental-vm-modules tests/<fixture>.test.mjs` and record results.
- [ ] 1.4 Update the README's current Git label description and applicable testing notes to describe workflow-only cards; verify the documentation agrees with the delta and run strict pinned change validation.
