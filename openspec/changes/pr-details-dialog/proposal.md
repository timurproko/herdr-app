## Why

Clicking a pull request in the Git panel sends the person to the browser even when they only want to see where the PR stands. A details dialog inside Herdr answers that at once from facts the panel already holds, mirrors GitHub's merge box, and lets a permitted person merge a ready PR without leaving Herdr. The browser stays one click away through the link at the bottom of the dialog.

## What Changes

- A left click on a PR row (ordinary and coordinator views, Open and Closed tabs) opens one PR details dialog instead of the browser. Ctrl+click (Cmd+click on macOS) and the context menu's **Open...** still open the browser; the verdict chip keeps its agent action.
- The dialog shows, in order: the PR title with a close button; `#number` and `owner/repo`; a facts row (State, Checks, Updated, Tasks); a merge-state block that mirrors GitHub's merge box; the full PR URL as a browser link with a copy button.
- The merge-state block follows GitHub's own merge state (`mergeStateStatus`, `mergeable`, `isDraft`, `reviewDecision`, required/optional checks) with GitHub's headline, detail and button for checking, ready, able (optional checks failed), required checks pending, required checks failing, review required, changes requested, blocked, behind, conflicts, draft, merged, closed and unavailable.
- A permitted person can merge from the dialog with the repository's allowed method (squash first) after a confirmation inside the dialog that names the PR, the target branch and any check that did not pass. The merge re-reads the state first and sends GitHub the exact head commit that was shown; no admin bypass and no auto-merge.
- Reads and the merge run on the panel's machine, or the verified coordinator's machine, under a login the dialog names. Coordinator rows with only a remembered or stale attachment show the panel's facts and the link, with no read and no button. The authority-boundary requirement is modified to allow exactly this confirmed, person-started merge and no automation.
- Merge queues and push restrictions follow GitHub: no active direct-merge button.
- Facts the panel already has show at once; one GitHub read per opened PR adds the rest. Unknown facts read as unknown.
- A fake GitHub layer drives tests, the screenshot preview and the isolated live window; none of them can reach a real merge.

## Capabilities

### New Capabilities

### Modified Capabilities

- `plugin-integrations`: adds the PR details dialog, its merge-state block and the confirmed merge action; modifies Git and automation authority boundaries to allow that one confirmed merge.

## Impact

- `src/plugins/git/mod/`: row click routing, a new details dialog view and model, one details read and one merge mutation through the existing `gh` transport.
- Shared dialog parts in `src/ui/` are reused; any bug found in them is fixed there with tests.
- No CI, label or repository-setting changes. Stage labels are not shown in the dialog.
