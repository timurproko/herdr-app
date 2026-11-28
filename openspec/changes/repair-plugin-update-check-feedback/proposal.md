# Proposal

## Why

Settings Updates reports a failed plugins check and never shows an installed plugins revision. Its description also switches to Checking while the sibling rows keep their status, making a routine check look inconsistent and obscuring the last result.

## What Changes

- Reproduce the read-only discovery failure and preserve useful verified results when an optional provider cannot be probed. Name the unchecked provider and machine without claiming it is current; only a check with no usable results is a failure.
- Show a short verified installed bundle revision beside herdr-app-plugins, using deployment provenance rather than the developer checkout or an unrelated tool version.
- Preserve each row's previous description during checking; successful current checks use Up to date. Checked at HH:MM., with consistent available and failed sentence patterns.
- Give all four rows the same brief successful-check button confirmation before returning to Check now, without changing update actions, native scheduling or notification semantics.
- Add focused controller, presentation and Settings integration coverage and update the feature documentation.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customization-lifecycle`: Verified plugins row revision and consistent four-row manual-check feedback while retaining truthful connected-machine discovery and existing update safeguards.

## Impact

The existing Settings Updates renderers, shared check-feedback helper, plugin discovery/provider path, installed revision projection, and their focused fixtures. No native binaries, new services, provisioning, automatic installation, deployment, credentials or portable preferences are changed. Implementation starts only after plan approval.
