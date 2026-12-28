# Keep updates running after Settings closes

## Why

Closing Settings during a plugin batch can cancel its native task without cleanup. The remaining targets are skipped and reopening can show a disabled Updating button for six minutes even though no task owns the run.

## What Changes

- Use the existing mounted workspace chrome update lifecycle to own explicitly started plugin batches. Closing, switching sections and reopening Settings do not interrupt the same run or start another.
- Keep failure and unknown results on the row, and use Herdr's existing corner notification once per failed plugin batch when a failure is recorded while Settings is closed. Successful batches remain quiet.
- Detect an abandoned batch within a short liveness window, and redraw a visible Updates page when its lease expires. Do not treat lost ownership as proof that a dispatched write stopped.
- Close the similar Settings-owned launch handoff for herdr-custom without changing its detached updater or recovery. Leave native Herdr and herdr-core commands unchanged. Report the separate Plugins Install/Fix lifecycle as follow-up.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customization-lifecycle`: Define Settings-independent update ownership, background plugin failure feedback and safe abandoned-batch recovery.

## Impact

Shared update controllers, Settings update rows and feedback, the existing workspace chrome owner, and isolated update fixtures. No native changes, deployment or new background process.
