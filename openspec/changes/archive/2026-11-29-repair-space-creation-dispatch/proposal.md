# Proposal

## Why

New-space sidebar clicks can be accepted without creating anything: #123 writes the request into Spaces' policy-local sessionStorage, while Tabs reads its own isolated storage. This blocks daily space creation and needs a cross-mod delivery fix with short, explicit failure feedback rather than another silent queue.

## What Changes

- Replace the cross-mod sessionStorage assumption with transient native mod-command delivery to the existing Tabs command receiver; keep creation payloads out of durable shared state.
- Retain captured machine/folder, one-time admission, guarded Start replacement and silent Start-only X behavior.
- Report unavailable machines, unavailable receivers, duplicate/in-progress admission, queue saturation and expired/interrupted work in plain language.
- Keep platform detection read-only and capacity-aware, with a finite request lifetime; never automatically replay space creation or expose raw exec-limit errors.
- Add regressions using separate per-mod storage policies for local/remote header plus, empty New space row and compact plus, including zero-space and busy-exec fixtures.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: add an explicit delivered-or-explained contract for new-space requests, bounded waiting and session-only no-replay handling; preserve existing Start and silent-close requirements.

## Impact

Targeted changes to `src/shared/space-actions.js`, `src/shared/space-creation-state.js`, `src/features/tabs/space-creation.js`, the existing Tabs command/lifecycle owner, required packaging mappings and focused fixtures/docs. Shared metadata may contain only bounded opaque admission/progress identities and expiry, not folder/argv payloads. No native patch, Core document write, live deployment, agent restart, preference migration or general execution-scheduler redesign.
