// Pull request details: the GitHub read/merge requests and the pure mapping
// from GitHub's own merge state to the dialog's facts, block and button.
// No host calls here; the dialog view owns transport and rendering.
import { latestChecks, checks } from './pulls.js';

export const CHECK_PAGE = 100;
const PR_FIELDS = `id number title url state isDraft merged mergedAt closedAt updatedAt baseRefName headRefOid mergeable mergeStateStatus reviewDecision isMergeQueueEnabled baseRef{refUpdateRule{viewerCanPush}} commits(last:1){nodes{commit{oid statusCheckRollup{state contexts(first:${CHECK_PAGE}){pageInfo{hasNextPage} nodes{__typename ... on CheckRun{name status conclusion startedAt completedAt detailsUrl isRequired(pullRequestNumber:$number) checkSuite{workflowRun{workflow{name}}}} ... on StatusContext{context state createdAt isRequired(pullRequestNumber:$number)}}}}}}}`;

const REPOSITORY = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
export function validTarget(target) {
  return Boolean(target && typeof target.repository === 'string' && REPOSITORY.test(target.repository)
    && !target.repository.split('/').some(part => part === '.' || part === '..')
    && Number.isSafeInteger(target.number) && target.number > 0);
}

// One GraphQL read: PR, its checks with required flags, the repository's merge
// methods, the viewer's permission and login.
export function detailsArgs(target) {
  if (!validTarget(target)) throw Error('Invalid pull request target');
  const [owner, name] = target.repository.split('/');
  return ['api', 'graphql', '-f', `query=query($owner:String!,$name:String!,$number:Int!){viewer{login} repository(owner:$owner,name:$name){nameWithOwner viewerPermission squashMergeAllowed mergeCommitAllowed rebaseMergeAllowed pullRequest(number:$number){${PR_FIELDS}}}}`,
    '-F', `owner=${owner}`, '-F', `name=${name}`, '-F', `number=${target.number}`];
}

export const MERGE_METHODS = Object.freeze([
  { id: 'SQUASH', allowed: 'squashMergeAllowed', label: 'Squash and merge', verb: 'Squash and merge' },
  { id: 'MERGE', allowed: 'mergeCommitAllowed', label: 'Create a merge commit', button: 'Merge pull request', verb: 'Merge' },
  { id: 'REBASE', allowed: 'rebaseMergeAllowed', label: 'Rebase and merge', verb: 'Rebase and merge' },
]);
export const buttonLabel = method => method?.button ?? method?.label ?? 'Merge pull request';

// The one write. expectedHeadOid makes GitHub refuse if the head moved; no
// admin, bypass or auto-merge field exists in this request.
export function mergeArgs({ pullRequestId, method, headOid }) {
  if (typeof pullRequestId !== 'string' || !pullRequestId) throw Error('Missing pull request id');
  if (!MERGE_METHODS.some(m => m.id === method)) throw Error('Invalid merge method');
  if (!/^[0-9a-f]{40}$/i.test(headOid ?? '')) throw Error('Missing head commit');
  return ['api', 'graphql', '-f', 'query=mutation($id:ID!,$method:PullRequestMergeMethod!,$head:GitObjectID!){mergePullRequest(input:{pullRequestId:$id,mergeMethod:$method,expectedHeadOid:$head}){pullRequest{state merged mergedAt headRefOid}}}',
    '-F', `id=${pullRequestId}`, '-F', `method=${method}`, '-F', `head=${headOid}`];
}

// gh --include may prefix HTTP headers; the JSON body follows the blank line.
function payloadOf(stdout) {
  const text = String(stdout ?? '');
  const body = /^HTTP\//i.test(text) ? text.slice(text.search(/\r?\n\r?\n/)).trim() : text;
  try { return JSON.parse(body); } catch { return null; }
}

// GitHub's own refusal text, one line, never raw transport output.
export function githubMessage(result) {
  const payload = payloadOf(result?.stdout);
  const message = payload?.errors?.find(e => typeof e?.message === 'string')?.message ?? payload?.message
    ?? /(?:^|\n)(?:gh: |GraphQL: )([^\n]+)/.exec(String(result?.stderr ?? ''))?.[1];
  const text = typeof message === 'string' ? message.replace(/\s+/g, ' ').trim() : '';
  return text ? text.slice(0, 300) : 'GitHub did not merge the pull request.';
}

const KINDS = ['failing', 'cancelled', 'in progress', 'queued', 'pending', 'skipped', 'expected', 'neutral', 'successful'];
const PENDING = new Set(['in progress', 'queued', 'pending', 'expected']);
const NOT_PASSED = new Set(['failing', 'cancelled', ...PENDING]);
export function checkKind(check) {
  if (check.__typename === 'StatusContext' || (check.context && !check.name)) {
    const state = String(check.state ?? '').toUpperCase();
    return state === 'SUCCESS' ? 'successful' : state === 'EXPECTED' ? 'expected' : state === 'PENDING' ? 'pending' : 'failing';
  }
  const status = String(check.status ?? '').toUpperCase();
  if (status === 'IN_PROGRESS') return 'in progress';
  if (status && status !== 'COMPLETED') return status === 'PENDING' ? 'pending' : 'queued';
  const conclusion = String(check.conclusion ?? '').toUpperCase();
  if (conclusion === 'SUCCESS') return 'successful';
  if (conclusion === 'SKIPPED') return 'skipped';
  if (conclusion === 'NEUTRAL') return 'neutral';
  if (conclusion === 'CANCELLED') return 'cancelled';
  if (!conclusion) return 'pending';
  return 'failing';
}
const checkName = c => `${c.workflowName ? `${c.workflowName} / ` : ''}${c.name ?? c.context ?? 'Unnamed check'}`;

// Counts by kind with the panel's newest-run rule; names of checks that did
// not pass, split by GitHub's own required flag.
export function checkSummary(contexts, complete = true) {
  const counts = Object.fromEntries(KINDS.map(k => [k, 0]));
  const notPassed = [], requiredFailing = [], requiredPending = [];
  for (const c of latestChecks(contexts ?? [])) {
    const kind = checkKind(c);
    counts[kind]++;
    if (!NOT_PASSED.has(kind)) continue;
    notPassed.push(`${checkName(c)} (${kind})`);
    if (c.isRequired === true) (PENDING.has(kind) ? requiredPending : requiredFailing).push(checkName(c));
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return { counts, total, complete, notPassed: notPassed.sort(), requiredFailing: requiredFailing.sort(), requiredPending: requiredPending.sort() };
}
export function countLine(summary) {
  if (!summary?.total) return summary?.complete === false ? 'Check counts are incomplete.' : 'No checks reported.';
  const parts = KINDS.filter(k => summary.counts[k]).map(k => `${summary.counts[k]} ${k}`);
  return `${parts.join(', ')} check${summary.total === 1 ? '' : 's'}.${summary.complete === false ? ` (first ${CHECK_PAGE} checks)` : ''}`;
}

// Normalized details from one GraphQL reply, or null when it is not a usable
// answer for this exact pull request.
export function parseDetails(result, target) {
  if (!result || Number(result.code) !== 0) return null;
  const payload = payloadOf(result.stdout);
  const repo = payload?.data?.repository, pr = repo?.pullRequest;
  if (!pr || pr.number !== target.number || typeof pr.id !== 'string') return null;
  const commit = pr.commits?.nodes?.[0]?.commit, rollup = commit?.statusCheckRollup;
  const contexts = Array.isArray(rollup?.contexts?.nodes) ? rollup.contexts.nodes.map(c => ({ ...c, workflowName: c.checkSuite?.workflowRun?.workflow?.name ?? null })) : [];
  const complete = !rollup?.contexts?.pageInfo?.hasNextPage;
  return {
    id: pr.id, number: pr.number, title: typeof pr.title === 'string' ? pr.title : null, url: pr.url,
    repository: repo.nameWithOwner ?? target.repository,
    state: pr.state === 'MERGED' || pr.merged ? 'merged' : pr.state === 'CLOSED' ? 'closed' : pr.isDraft ? 'draft' : 'open',
    mergedAt: pr.mergedAt ?? null, closedAt: pr.closedAt ?? null, updatedAt: pr.updatedAt ?? null,
    base: pr.baseRefName ?? null, head: pr.headRefOid ?? null,
    mergeable: pr.mergeable ?? 'UNKNOWN', mergeState: pr.mergeStateStatus ?? 'UNKNOWN', reviewDecision: pr.reviewDecision ?? null,
    mergeQueue: pr.isMergeQueueEnabled === true, canPush: pr.baseRef?.refUpdateRule ? pr.baseRef.refUpdateRule.viewerCanPush !== false : true,
    rollupState: rollup?.state ?? null,
    checks: rollup ? checks(contexts) : null, summary: rollup ? checkSummary(contexts, complete) : null,
    permission: repo.viewerPermission ?? null, login: payload?.data?.viewer?.login ?? null,
    methods: MERGE_METHODS.filter(m => repo[m.allowed] === true),
  };
}

export const canWrite = details => ['ADMIN', 'MAINTAIN', 'WRITE'].includes(details?.permission);

// The facts row: details override the row once read; unknown stays unknown.
export function facts(row, details) {
  const state = details?.state ?? row?.state ?? null;
  const c = details?.checks ?? row?.checks ?? null;
  const known = Boolean(details?.checks || row?.checks || details?.summary || row?.checksKnown);
  return {
    state: state ? state[0].toUpperCase() + state.slice(1) : 'Unknown',
    checks: c ? { tone: c.state, status: c.state === 'success' ? 'Passed' : c.state === 'failure' ? 'Failed' : 'Pending', count: c.label, tooltip: c.details?.length ? c.details.join('\n') : null }
      : { tone: null, status: known ? 'None' : 'Unknown', count: null, tooltip: null },
    updated: details?.updatedAt ?? null,
    tasks: row?.tasks ?? null,
  };
}

// GitHub state -> headline, detail, icon tone, button. First match wins; see
// openspec/changes/pr-details-dialog/design.md section 4 for the table.
export function mergeBlock(details, { phase = 'idle', verified = true, error = null } = {}) {
  if (!verified) return null;
  if (error === 'unavailable') return { kind: 'unavailable', icon: null, headline: 'Pull request details are unavailable', detail: null, button: 'absent' };
  if (!details || phase === 'checking') return { kind: 'checking', icon: 'spinner', tone: 'muted', headline: 'Checking whether it can merge', detail: "Reading GitHub's merge state.", button: 'absent' };
  const s = details.summary, base = details.base ?? 'the base branch';
  if (details.state === 'merged') return { kind: 'merged', icon: 'merged', tone: 'merged', headline: 'Pull request successfully merged and closed', detail: `Merged into ${base}.`, button: 'absent' };
  if (details.state === 'closed') return { kind: 'closed', icon: 'closed', tone: 'danger', headline: 'Closed with unmerged commits', detail: 'This pull request is closed.', button: 'absent' };
  if (details.state === 'draft') return { kind: 'draft', icon: 'draft', tone: 'muted', headline: 'This pull request is still a work in progress', detail: 'Draft pull requests cannot be merged.', button: 'absent' };
  if (details.mergeable === 'UNKNOWN' || details.mergeState === 'UNKNOWN') return { kind: 'checking', icon: 'spinner', tone: 'muted', headline: 'Checking whether it can merge', detail: "Reading GitHub's merge state.", button: 'absent' };
  const block = (() => {
    if (details.mergeable === 'CONFLICTING' || details.mergeState === 'DIRTY') return { kind: 'conflicts', icon: 'conflict', tone: 'danger', headline: 'This branch has conflicts that must be resolved', detail: 'Resolve conflicts before merging.', button: 'disabled' };
    if (details.mergeState === 'BEHIND') return { kind: 'behind', icon: 'behind', tone: 'warning', headline: 'This branch is out-of-date with the base branch', detail: `Merge the latest changes from ${base} into this branch.`, button: 'disabled' };
    if (details.mergeState === 'BLOCKED') {
      if (s?.requiredFailing.length && !s.requiredPending.length) return { kind: 'required-failing', icon: 'failed', tone: 'danger', headline: 'Required checks failing', detail: 'Fix the failing required checks.', detailTooltip: s.requiredFailing.join('\n'), button: 'disabled' };
      if (s?.requiredPending.length || details.rollupState === 'EXPECTED' || (details.rollupState === 'PENDING' && s && !s.requiredFailing.length && s.complete === false))
        return { kind: 'pending', icon: 'clock', tone: 'warning', headline: "Some checks haven't completed yet", detail: countLine(s), detailTooltip: s?.notPassed.length ? s.notPassed.join('\n') : null, button: 'disabled' };
      if (details.reviewDecision === 'REVIEW_REQUIRED') return { kind: 'review-required', icon: 'review', tone: 'warning', headline: 'Review required', detail: 'An approving review is required by reviewers with write access.', button: 'disabled' };
      if (details.reviewDecision === 'CHANGES_REQUESTED') return { kind: 'changes-requested', icon: 'review', tone: 'danger', headline: 'Changes requested', detail: 'Address the requested changes before merging.', button: 'disabled' };
      return { kind: 'blocked', icon: 'blocked', tone: 'danger', headline: 'Merging is blocked', detail: 'Branch rules block this merge. Open the pull request to see why.', button: 'disabled' };
    }
    // A partial check list never proves "everything passed".
    if (details.mergeState === 'UNSTABLE' || (s && s.complete === false && ['CLEAN', 'HAS_HOOKS'].includes(details.mergeState)))
      return { kind: 'able', icon: 'check', tone: 'neutral', headline: 'Able to merge', detail: s?.complete === false ? `GitHub allows the merge. ${countLine(s)}` : 'Some non-required checks were not successful', detailTooltip: s?.notPassed.length ? s.notPassed.join('\n') : null, button: 'neutral' };
    if (['CLEAN', 'HAS_HOOKS'].includes(details.mergeState)) return { kind: 'ready', icon: 'check', tone: 'success', headline: 'Ready to merge', detail: 'All requirements are met - merge the pull request.', button: 'primary' };
    return { kind: 'blocked', icon: 'blocked', tone: 'danger', headline: 'Merging is blocked', detail: 'Open the pull request to see why.', button: 'disabled' };
  })();
  // Gates that leave GitHub's state visible but remove the direct merge.
  if (!canWrite(details) || !details.methods.length) return { ...block, button: 'absent' };
  if (details.mergeQueue) return { ...block, note: 'This branch uses a merge queue. Use the pull request link to queue it.', button: 'absent' };
  if (!details.canPush) return { ...block, note: `Branch rules do not let ${details.login ?? 'this login'} merge into ${base}.`, button: 'absent' };
  return block;
}

// Re-read before merging: only the shown head, still mergeable by GitHub.
export function mergeRefusal(shown, fresh) {
  if (!fresh) return 'GitHub could not be read again. Nothing was merged.';
  if (fresh.head !== shown.head || fresh.state !== 'open') return 'The pull request changed. Review it again.';
  const block = mergeBlock(fresh);
  if (!block || !['primary', 'neutral'].includes(block.button)) return 'The pull request changed. Review it again.';
  return null;
}
