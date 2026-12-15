# Design

## Context

`custom-menu` captures the clicked native space ID and machine, plus its displayed Crew links. The mouse picker and keyboard Enter call the same `chooseColor` handler. Today `colorReady()` rechecks the linked block and its provider even when the palette will only write to its own source. A removed worker still reported as working, or a new child arriving, can invalidate those checks without changing the source space.

## Goals / Non-Goals

- Use the existing native snapshot and colour preferences for direct choices. Keep the existing retargeted authority boundary and warning.
- Do not change Crew membership, leases, status transport, preference storage, badge projection, or other menu actions.

## Decisions

1. **Keep the palette target fixed at opening.** At selection, require that the popup still refers to the captured source and that its exact native ID is still present on the captured machine. If the captured target equals the source, apply the existing colour or Automatic writer to that ID without consulting current links or provider proof. A same-named replacement, another machine, or different popup props do not substitute for the source. If an independent palette gains an attachment while open, it still targets only its captured source.
2. **Require proof only for a different captured target.** Keep the existing unambiguous binding, sibling comparison, endpoint-machine checks, and witnessed verification for a child targeting the coordinator. Request the existing verification lifecycle for that cross-space palette; direct writes do not need a verification request. On refusal, keep the same warning and do not close, fall back to the child, retarget another coordinator, or replay. Weakening provider proof for every colour action would needlessly change this boundary.
3. **Leave presentation separate.** Attached child badges and drag chips continue to resolve their displayed colour from the coordinator, without copying its preference to any child. Retain the shared mouse and keyboard dispatch, and exercise both real callbacks with the packaged fixtures rather than adding an input path.

## Risks / Trade-offs

- Rendering can precede a topology change → check the live ID and machine in the shared action handler, not just when showing the picker.
- The native snapshot is the identity boundary → no matching by display name, terminal, or Crew owner; there is no new space-incarnation identifier.
- A direct choice may update a child's saved preference if it was independent when its menu opened and attaches before the choice → keep its own identity as the write target and continue displaying the inherited badge while attached.

## Migration Plan

No data migration or live installation is needed for this change. Existing colour and Automatic preferences retain their current keys and semantics.
