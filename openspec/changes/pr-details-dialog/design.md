## Context

Today every left click on a Git PR row calls `openPull`, which runs the system browser on `pr.url` (`src/plugins/git/mod/panel-view.js`). The row already holds title, number, repository, URL, state, head SHA, conflict flag, check counts with failing/pending names, and the task count. It does not hold `updatedAt`, GitHub's merge state, required/optional check flags, the base branch, the viewer's permission or the repository's allowed merge methods.

The person supplied reference pictures of another app's dialog (content and order, not palette): checking, ready, able, pending (disabled button), required failing and unavailable. The guiding rule: the merge-state block shows what GitHub's own merge box shows for the same state, within Herdr's theme.

## Goals / Non-Goals

Goals: details in Herdr on click; browser one click away; merge-state block faithful to GitHub; a safe, confirmed merge for permitted people; at most one extra GitHub read per opened PR plus the reads the brief requires.

Non-goals: stage labels (removed by another task), hover highlighting between PRs and agents, any other write action (Ready for review, Update branch, Resolve conflicts, auto-merge, reopen, delete branch, revert) until the person decides, and GitHub's "Merge without waiting for requirements to be met (bypass rules)", which stays out in every case.

## Decisions

### 1. What a click does

| Where | Today | After |
|---|---|---|
| Row body: title, number, author, time, label pills, empty space | Browser | Details dialog |
| Checks count (`11/18`) | Browser; tooltip names failing/pending checks | Details dialog; tooltip unchanged |
| Tasks (`6 tasks done`) | Browser | Details dialog |
| Verdict chip (Approved / Changes) | Focuses the related agent | Unchanged |
| Stage chip | Focuses build/review agent | Untouched here; being removed by the other task |
| Ctrl+click / Cmd+click on a row | Browser (same as click) | Browser, kept as the direct shortcut (the host's `ClickEvent` carries `modifiers.control` and `modifiers.platform`) |
| Middle click | Nothing | Nothing |
| Right click | Menu: Open..., Open related agent, Copy path | Unchanged; Open... still opens the browser |
| Keyboard | Rows are not tab stops | Unchanged (see decision 6) |
| Open and Closed tabs | Browser | Dialog in both; closed/merged PRs show their state |
| Coordinator (task) view rows | Browser | Same dialog; repository from the row's own `repo`; reads and merge need fresh verified identity (decision 3a) |
| Fallback row ("Row unavailable") | Browser | Dialog with what is known, browser link kept |
| Pin-swap ghost rows | No action | No action |

`openPull` becomes "open details"; the menu keeps calling `openUrl` directly, and a new `openPullInBrowser` serves Ctrl+click and the dialog link.

### 2. Dialog layout

One `kind: 'dialog'` modal overlay of the `custom-changes` mod built from `dialogSurface`, `dialogHeader` (title + close), `dialogBody`/`dialogScrollBody` and `button`, as Usage and Settings do. Order:

1. Header: PR title (wraps to two lines, then truncates with a full-title tooltip) and close button.
2. `#447` and `owner/repo` (monospace muted, as in the reference).
3. Facts row: State (Open, Draft, Merged, Closed), Checks (dot + status + `11/18`, tooltip lists failed checks as the row does today), Updated (local date and time), Tasks (existing task icon and wording, omitted when the PR has no task list). The row wraps on narrow windows.
4. Merge-state block: status icon, bold headline, muted detail or count line (`1 in progress, 4 queued, 4 skipped, 7 successful checks.`), and on the right the merge button (with a dropdown part only when the repository allows more than one method). On narrow windows the button drops below the text instead of squeezing it.
5. Footer: full PR URL as a link (opens the browser) and a copy button with the existing copied feedback (`notify` toast, as **Copy path** does).

Width: 640 logical px, shrinking to the window with the dialog's minimum margins; no horizontal scroll.

### 3. Data

Shown at once from the row: title, number, repository, URL, state, checks (counts, failing/pending names), tasks, conflict flag, head SHA. Unknown values render as `Unknown` (checks) or `—` (updated), never as passed or 0.

One GitHub read per opened PR (GraphQL through the existing `gh api graphql` transport and its budgets):
`repository { viewerPermission squashMergeAllowed mergeCommitAllowed rebaseMergeAllowed pullRequest(number) { id state isDraft merged mergedAt closedAt updatedAt baseRefName headRefOid mergeable mergeStateStatus reviewDecision commits(last:1) { statusCheckRollup { contexts(first:100) { CheckRun { name status conclusion isRequired(pullRequestNumber) workflow name } StatusContext { context state isRequired(pullRequestNumber) } } } } } }`.
It supplies Updated, the base branch, merge state, required/optional split, the count line by kind (in progress, queued, expected, cancelled, skipped, successful, failed) and permission/method facts. Counts use the panel's existing newest-run rule (`checks()` in `pulls.js`), extended to count by kind.

Extra reads, each bounded and stated here because the brief asks for "one per opened PR":
- GitHub computes mergeability lazily and may answer `UNKNOWN`; the dialog retries the same read at most twice (2 s, then 5 s), then shows the unavailable state with the panel's facts.
- The merge action re-reads once immediately before merging (required by the merge rules).
- While open, the dialog follows the panel's own live updates of that PR (webhook and refresh results it already receives). Only when those change the head SHA, state or check summary does the merge-state block return to Checking and repeat the read, at most once per change and never on a timer.

The query requests `pageInfo{hasNextPage}` for the check contexts. With more than 100 checks the count line ends in "(first 100 checks)" and the required/optional split is treated as incomplete: required failures/pending shown are those found, and the block never claims Ready or Able from an incomplete list (it falls back to GitHub's `mergeStateStatus` only).

The overlay gets the row facts through its open props. Live updates reach it through one in-memory store of the `custom-changes` mod. The panel and the dialog overlay are separate copies of the mod: they get separate module instances but share one script realm (checked in the isolated preview), so the store's single instance sits on `globalThis` under a private `Symbol.for` key. The panel publishes the open PR's latest row there and the dialog re-renders from it. Nothing is written to persisted shared state.

### 3a. Authority: which machine and login read and merge

- Ordinary rows: the panel's current repository, on the panel's machine (`on`, `cwd` of the captured folder), through the same `GH_REPO`-scoped `gh` routing the panel's reads use (`repositoryRead`).
- Coordinator rows: the verified coordinator context's machine (`context.machine`) and the row's repository, exactly as the aggregate's own PR reads run.
- The details read asks GitHub for `viewer{login}`; the dialog shows "Read on <machine> as <login>" in muted text, and the confirmation says "merge as <login>".
- Before the details read, before each re-read and again before the merge, the dialog asks the panel to re-verify: for ordinary rows the panel's context and repository are unchanged; for coordinator rows the aggregate's strict (not stale, not remembered) context still has the same scope and machine and still lists this PR from a live, non-historical task link — the same test aggregate focus actions use. If verification fails, the dialog shows only the panel's facts and the link: no read, no merge-state block, no button.

### 4. Merge-state block: GitHub state → headline, detail, button

Evaluated top to bottom; the first match wins. "Required" and "optional" come from GitHub's `isRequired`, not guesses. Button labels follow the method: **Squash and merge**, **Rebase and merge**, or **Merge pull request** (dropdown entry **Create a merge commit**). Wording marked † matches the person's references; ‡ is GitHub's merge-box wording confirmed in a public reference; § is GitHub's wording as remembered: GitHub's documentation confirms the behaviour (drafts need Ready for review, conflicts need resolving, out-of-date branches need updating, approving reviews may be required) but not the exact text, and no live GitHub page in these states was available to check it, so it stays marked unverified.

| GitHub state | Icon / colour | Headline | Detail | Merge button | GitHub's other button → recommendation |
|---|---|---|---|---|---|
| Details read in flight, or `mergeable`/`mergeStateStatus` `UNKNOWN` | Spinner, muted | Checking whether it can merge † | Reading GitHub's merge state. † | Absent | — |
| Read failed or retries exhausted | None | Pull request details are unavailable † | Facts row and link from the panel stay | Absent | — |
| `state` MERGED | Merge icon, purple | Pull request successfully merged and closed § | Merged into `base` on date. | Absent | Delete branch, Revert → browser link |
| `state` CLOSED | Closed icon, red | Closed with unmerged commits § | This pull request is closed. § | Absent | Reopen pull request → browser link |
| `isDraft` (`mergeStateStatus` DRAFT) | Draft icon, muted | This pull request is still a work in progress § | Draft pull requests cannot be merged. § | Absent (GitHub shows no merge button) | **Ready for review** → recommend build later as a separate small write; until answered, browser link |
| `mergeable` CONFLICTING (`DIRTY`) | Conflict icon, red | This branch has conflicts that must be resolved § | Resolve conflicts before merging. § | Visible, disabled | **Resolve conflicts** → browser (needs GitHub's editor) |
| `BEHIND` | Branch icon, amber | This branch is out-of-date with the base branch § | Merge the latest changes from `base` into this branch. § | Visible, disabled | **Update branch** → recommend build later (low-risk write); until answered, browser link |
| `BLOCKED` with a required check pending (queued, in progress, expected), even if other checks failed or were cancelled | Clock, amber | Some checks haven't completed yet † ‡ | Count line, e.g. `3 cancelled, 1 queued, 4 skipped, 13 successful checks.` † | Visible, disabled, with dropdown part when several methods | **Enable auto-merge** → out (never) |
| `BLOCKED` with a required check failed or cancelled, none pending | Cross, red | Required checks failing † | Fix the failing required checks. † Failing required checks named on hover of the detail and in the Checks fact tooltip. | Visible, disabled | — |
| `BLOCKED`, `reviewDecision` REVIEW_REQUIRED | Review icon, amber | Review required ‡ | An approving review is required before merging. § | Visible, disabled | — |
| `BLOCKED`, `reviewDecision` CHANGES_REQUESTED | Review icon, red | Changes requested ‡ | Address the requested changes before merging. § | Visible, disabled | — |
| `BLOCKED`, any other reason | Lock, red | Merging is blocked ‡ | Branch rules block this merge. Open the pull request to see why. § | Visible, disabled | Bypass → out (never) |
| `UNSTABLE` (GitHub allows merge; an optional check failed or did not finish) | Check, grey | Able to merge † | Some non-required checks were not successful † | Active, neutral (not green) | — |
| `CLEAN` or `HAS_HOOKS` | Check, green | Ready to merge † | All requirements are met - merge the pull request. † | Active, green | — |
| Base uses a merge queue (`isMergeQueueEnabled`) | As the state above | As the state above | Adds: This branch uses a merge queue. Use the pull request link to queue it. | No active direct-merge button | **Merge when ready** / queue → browser link |

Mixed case (person's pending reference): the Checks fact says Failed because some checks were cancelled, while the block waits because a required check is still queued. The facts row reports the checks; the block reports GitHub's merge state; both are shown as they are.

Across all rows:
- No write permission (`viewerPermission` not ADMIN, MAINTAIN or WRITE) hides the button; the block itself is unchanged.
- Base branch with a merge queue (`isMergeQueueEnabled`): GitHub offers "Merge when ready"/queueing instead of a direct merge, so there is no active direct-merge button; the block keeps its state and adds "This branch uses a merge queue. Use the pull request link to queue it." The queue action itself is not built.
- Push restriction (`baseRef.refUpdateRule.viewerCanPush` false): the login cannot merge into the base, so the button is hidden and the block adds "Branch rules do not let <login> merge into <base>."
- Coordinator rows without fresh verified identity: no read, so no block and no button (decision 3a).

### 5. Merge action

1. Click the active button (or choose a method from the dropdown). The block turns into an inline confirmation: "Squash and merge #447 into `main` as <login>?", listing any checks that did not pass (always for Able to merge), with **Squash and merge** (same style as the button) and **Cancel**. Esc cancels the confirmation before it closes the dialog.
2. Confirm: buttons disable (no double submit) and the block shows "Merging…". The dialog re-verifies authority (decision 3a), then re-reads the PR. If the head SHA differs from the one shown, or the state no longer allows merging, it stops and shows the new state with "The pull request changed. Review it again.".
3. Otherwise it sends `mergePullRequest(input: { pullRequestId, mergeMethod, expectedHeadOid })` with the head SHA that was shown. Never `--admin`, never `enablePullRequestAutoMerge`, never a bypass.
4. Success: block shows the merged state, and the panel's normal refresh moves the row to Closed. Refusal: block shows GitHub's message (trimmed to one line, full text on hover) and returns to the state the following re-read reports.

Method: squash if allowed, else merge commit, else rebase. The dropdown exists only when more than one is allowed. The choice is not remembered between dialogs.

### 6. Behaviour

- Close by Esc, click outside, or the close button. One dialog at a time: rows cannot be clicked while it is open (the click outside closes it first); opening another PR afterwards opens a fresh dialog.
- Focus: rows are not keyboard tab stops today, and making them so would add per-row work that the mounted-row budget test rejects. On close, focus returns to the Git panel the dialog came from. Keyboard access to rows is left as a follow-up unless the person asks for it here.
- The PR merges or closes while open: the block follows (merged/closed rows above). The PR leaves the panel's list (scope change, refresh): the dialog keeps the last facts and adds a muted "No longer listed in this panel." line; the link still works.
- Narrow window and long titles: title wraps then truncates; facts row wraps; merge button moves below the text.

### 7. Testing and preview

- A fake GitHub layer replaces the `gh` transport in unit tests, the screenshot preview and the isolated live window. Its merge mutation only records the call and flips the fake PR to merged; nothing reaches GitHub.
- Unit tests: click routing (row, Ctrl+click, menu, chips, coordinator rows, closed tab), state-table mapping for every row including the mixed pending case, unknown handling, read budget, merge guard (head mismatch, double submit, refusal, permission hidden, method choice).
- Preview page `.artifacts/pr-details/preview.html`: real screenshots from an isolated instance for checking, ready, able, pending, required failing, review required, behind, conflicts, draft, merged, closed, unavailable, a long title and a narrow window.
- One isolated live window with one made-up PR per state and merging simulated; reported by process id and window title. The person's running Herdr is never touched.

## Risks / Trade-offs

- Wording marked § may differ from GitHub's current page; implementation checks it against a live GitHub PR page before the preview.
- `mergeStateStatus` historically needed GitHub's merge-info preview header; the read sends it if the field is refused without it.
- Merging is a write action and the first Git write. The authority-boundary requirement is modified to allow exactly this confirmed, person-started merge and nothing automated. Safeguards: verified identity, permission gate, merge-queue and push-restriction gates, in-dialog confirmation naming PR, target and login, fresh re-read, `expectedHeadOid`, no admin/auto-merge, no double submit.
- Re-reading on live changes is more than one read per PR in a long-open dialog; it only happens when the panel already saw a change.
