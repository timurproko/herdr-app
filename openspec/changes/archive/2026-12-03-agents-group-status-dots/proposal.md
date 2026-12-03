# Proposal

## Why

A collapsed group with Working and Done members currently appears green on main because Done outranks Working in the header reduction. At the person's request, the earlier multi-indicator approach in PR 169 is withdrawn: the fix is a single indicator with corrected precedence, not two bulbs.

## What Changes

- Select one header indicator with **Needs you > Working > Done** precedence, independent of Priority sorting. Any Working member wins over Done unless Needs you is present.
- Keep the existing Needs you compact exclamation tile above all dots. Keep Idle silent, including Idle-only groups. Done+Idle stays green when at least one member is Done and none is Working or Needs you, matching main's behavior.
- Apply the same selection to Pinned, remote/merged membership and normalized live descendants, including folded parents. Keep Priority headers indicator-free and expanded/compact agent rows unchanged.
- Restore main's exact single 16px status slot, 4px gap and fixed 24px count/chevron columns. Mixtures no longer add slots or reduce the name width.
- Keep the shared 7px Working bulb, native 1100ms pulse, reduced-motion path, group counts/order/folds and Spaces unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workspace-experience`: collapsed Agents status precedence and original single-slot geometry.

## Impact

Runtime remains confined to `src/features/agents/main.js`; reuse the original compact status-slot renderer without changing shared UI primitives or Priority rank. Update production-renderer fixtures, the opt-in disposable native proof and relevant README/testing guidance. No dependency, service, native patch, timer, stored format or real session operation is added.

The delivery bot already finalized this change once. Revise its archived planning artifacts on top of that commit, leaving the bot-owned acceptance manifest and canonical-spec regeneration for trusted re-finalization after publication; do not revert finalization or fabricate digests.
