# Proposal

## Why

pc2's Herdr Core executes as the normal user, but a separate SSH login as that same account is elevated and correctly refused by Trello setup. Use the existing authenticated Core execution/stdin connection to provision that machine's own runtime and credentials so its agents remain independent of the desktop.

## What Changes

- Prefer verified Core stdin transport for the complete selected-host Trello lifecycle: public runtime Install/Update, status, credential save/rotation/removal/verification, board grants, global Access application and optional agent launch preparation.
- Make the trust change explicit: a public preflight proves the captured configured Core identity/session and normal execution user/profile/home before secret dispatch; the fixed worker revalidates them before use or commit. Core receives the complete stdin request in memory, not an interactive READY-then-secret stream, and a compromised trusted Core can steal it.
- Preserve the in-memory desktop capability bridge, private remote Store/control, ownership/ACL checks, conservative read-only defaults, explicit grants and unknown-outcome reconciliation without replay. Never send secrets in argv, environment, logs or a handoff file.
- Keep strict non-elevated direct SSH as a compatibility route only when Core stdin capability is definitively unsupported, never as a retry after failed or uncertain Core dispatch. Keep elevated SSH refused.
- Retain the existing Settings flow and show concise target-specific offline/refusal/unknown-outcome feedback. Add: "Agents running as your user on this machine can read its token. Use a separate token for this machine."
- Add focused injected regressions and opt-in real normal-user Core proof using disposable homes and fake credentials/provider responses; update README, Trello transport/security/help and testing guidance.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `trello-agent-access`: Core-bound remote setup and full management/preparation lifecycle, explicit trust boundary, offline-independent installed CLI, compatible SSH refusal and isolated Core acceptance proof.

## Impact

Primary boundaries: `src/services/private-actions/trello-{transport,bootstrap}.cjs`, a fixed Core adapter/bootstrap where separation is clearer, `src/plugins/trello/{actions,discovery,plugin}.js`, runtime packaging in `customization.json`/build mappings, and focused Trello tests/docs. Reuse existing owner, controller, installer and protected store rather than inventing a new credential broker or storage schema.

Plan base is main at `c838883c305c8f3da8711a8c9f7a13f3b743f0f6`. Coordinate with PR #130, currently a storage-hardening plan at `dbf8b3b690fc9758261c0280ed0f31b680d2b945`: it owns ACL/output-writer changes; this change consumes those APIs without copying their implementation. Start from main; if #130 lands before implementation, incorporate its landed work and retain all checks. No dependency on PR #117 or its elevated-writer/pipe transport; its closure as superseded belongs to the coordinator after this change lands. No native App/Core rebuild, account/UAC/SSH configuration change, automatic install, real-token use or production credential migration.
