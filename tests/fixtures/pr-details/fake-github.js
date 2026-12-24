// Fake GitHub layer for the pull request details dialog. Plain ES module with no
// Node or host imports, so the same file drives unit tests, the screenshot
// preview and the isolated live window. It answers the dialog's details read and
// records merges; it never starts a process or reaches the network.
export const REPOSITORY = 'example-org/sample-app';
const HEAD = n => String(n).padStart(4, '0').repeat(10);

const run = (name, workflow, status, conclusion, required = false, run = 9001) => ({ __typename: 'CheckRun', name, status, conclusion, isRequired: required,
  startedAt: '2026-12-20T09:00:00Z', completedAt: status === 'COMPLETED' ? '2026-12-20T09:05:00Z' : null,
  detailsUrl: `https://github.com/${REPOSITORY}/actions/runs/${run}/job/1`, checkSuite: { workflowRun: { workflow: { name: workflow } } } });
const many = (count, prefix, status, conclusion, required = false) => Array.from({ length: count }, (_, i) => run(`${prefix} ${i + 1}`, 'CI', status, conclusion, required));
const passed = (count = 7) => many(count, 'Test', 'COMPLETED', 'SUCCESS', true);

// One made-up PR per merge-box state. Titles, people and repository are invented.
export const PULLS = [
  { number: 101, title: 'feat(api): add paging to the orders endpoint', kind: 'checking', mergeable: 'UNKNOWN', mergeState: 'UNKNOWN', checks: [...passed(5), ...many(2, 'Lint', 'IN_PROGRESS', null)], tasks: '- [x] a\n- [ ] b' },
  { number: 102, title: 'fix(cart): keep the coupon when the basket changes', kind: 'ready', mergeable: 'MERGEABLE', mergeState: 'CLEAN', checks: [...passed(9), ...many(2, 'Docs', 'COMPLETED', 'SKIPPED')], tasks: '- [x] a\n- [x] b' },
  { number: 103, title: 'chore(ui): refresh the empty-state illustrations', kind: 'able', mergeable: 'MERGEABLE', mergeState: 'UNSTABLE', checks: [...passed(8), run('Visual diff', 'Preview', 'COMPLETED', 'FAILURE'), run('Bundle size', 'Preview', 'COMPLETED', 'CANCELLED')] },
  { number: 104, title: 'refactor(search): split the indexer into stages', kind: 'pending', mergeable: 'MERGEABLE', mergeState: 'BLOCKED', checks: [...many(3, 'Browser', 'COMPLETED', 'CANCELLED'), run('Integration', 'CI', 'QUEUED', null, true), ...many(4, 'Docs', 'COMPLETED', 'SKIPPED'), ...passed(13)], tasks: '- [x] a' },
  { number: 105, title: 'feat(auth): rotate session keys every day', kind: 'required-failing', mergeable: 'MERGEABLE', mergeState: 'BLOCKED', checks: [...passed(10), run('Unit tests', 'CI', 'COMPLETED', 'FAILURE', true), run('Type check', 'CI', 'COMPLETED', 'FAILURE', true)], tasks: '- [x] a\n- [x] b\n- [x] c\n- [x] d' },
  { number: 106, title: 'docs(readme): explain the release steps', kind: 'review-required', mergeable: 'MERGEABLE', mergeState: 'BLOCKED', reviewDecision: 'REVIEW_REQUIRED', checks: passed(6) },
  { number: 107, title: 'fix(build): pin the toolchain version', kind: 'behind', mergeable: 'MERGEABLE', mergeState: 'BEHIND', checks: passed(6) },
  { number: 108, title: 'feat(orders): store the delivery window', kind: 'conflicts', mergeable: 'CONFLICTING', mergeState: 'DIRTY', checks: passed(6) },
  { number: 109, title: 'wip: try a new caching layer', kind: 'draft', draft: true, mergeable: 'MERGEABLE', mergeState: 'BLOCKED', checks: [...passed(4), ...many(1, 'Lint', 'QUEUED', null)] },
  { number: 110, title: 'fix(api): return 404 for unknown products', kind: 'merged', state: 'MERGED', mergeable: 'UNKNOWN', mergeState: 'UNKNOWN', checks: passed(7) },
  { number: 111, title: 'feat(admin): bulk-edit prices', kind: 'closed', state: 'CLOSED', mergeable: 'MERGEABLE', mergeState: 'BLOCKED', checks: passed(7) },
  { number: 112, title: 'chore(deps): update the test runner', kind: 'unavailable', unavailable: true, checks: passed(3) },
  { number: 113, title: 'feat(checkout): let customers split one order across several delivery addresses and pick a separate delivery window for each of them', kind: 'long-title', mergeable: 'MERGEABLE', mergeState: 'CLEAN', checks: passed(5), methods: ['SQUASH'] },
  { number: 114, title: 'feat(profile): upload a profile picture', kind: 'changes-requested', mergeable: 'MERGEABLE', mergeState: 'BLOCKED', reviewDecision: 'CHANGES_REQUESTED', checks: passed(6) },
  { number: 115, title: 'fix(payments): retry declined webhooks', kind: 'merge-queue', mergeable: 'MERGEABLE', mergeState: 'CLEAN', mergeQueue: true, checks: passed(6) },
  { number: 116, title: 'feat(reports): export to CSV', kind: 'blocked', mergeable: 'MERGEABLE', mergeState: 'BLOCKED', checks: passed(6) },
  { number: 117, title: 'fix(i18n): translate the footer', kind: 'read-only', mergeable: 'MERGEABLE', mergeState: 'CLEAN', permission: 'READ', checks: passed(6) },
];

export function rowOf(spec) {
  return { number: spec.number, title: spec.title, url: `https://github.com/${REPOSITORY}/pull/${spec.number}`, state: spec.state === 'MERGED' ? 'MERGED' : spec.state === 'CLOSED' ? 'CLOSED' : 'OPEN',
    isDraft: Boolean(spec.draft), author: { login: 'sample-author' }, createdAt: '2026-12-18T08:00:00Z', mergedAt: spec.state === 'MERGED' ? '2026-12-22T12:00:00Z' : null,
    closedAt: spec.state ? '2026-12-22T12:00:00Z' : null, body: spec.tasks ?? '', headRefName: `feature/${spec.number}`, headRefOid: HEAD(spec.number),
    mergeable: spec.mergeable ?? 'MERGEABLE', labels: [], statusCheckRollup: spec.checks };
}

function reply(spec, merged) {
  const methods = spec.methods ?? ['SQUASH', 'MERGE', 'REBASE'];
  const state = merged ? 'MERGED' : spec.state ?? 'OPEN';
  return { data: { viewer: { login: 'sample-user' }, repository: { nameWithOwner: REPOSITORY, viewerPermission: spec.permission ?? 'WRITE',
    squashMergeAllowed: methods.includes('SQUASH'), mergeCommitAllowed: methods.includes('MERGE'), rebaseMergeAllowed: methods.includes('REBASE'),
    pullRequest: { id: `PR_fake_${spec.number}`, number: spec.number, title: spec.title, url: `https://github.com/${REPOSITORY}/pull/${spec.number}`, state, isDraft: Boolean(spec.draft), merged: state === 'MERGED',
      mergedAt: state === 'MERGED' ? '2026-12-22T12:00:00Z' : null, closedAt: state !== 'OPEN' ? '2026-12-22T12:00:00Z' : null, updatedAt: '2026-12-24T09:18:20Z',
      baseRefName: 'main', headRefOid: HEAD(spec.number), mergeable: merged ? 'UNKNOWN' : spec.mergeable, mergeStateStatus: merged ? 'UNKNOWN' : spec.mergeState, reviewDecision: spec.reviewDecision ?? null,
      isMergeQueueEnabled: Boolean(spec.mergeQueue), baseRef: { refUpdateRule: spec.noPush ? { viewerCanPush: false } : null },
      commits: { nodes: [{ commit: { oid: HEAD(spec.number), statusCheckRollup: { state: 'PENDING', contexts: { pageInfo: { hasNextPage: Boolean(spec.moreChecks) }, nodes: spec.checks } } } }] } } } } };
}

// transport for initDetails(): { exec, repositoryRead }. `delay(n)` lets the
// preview hold a reply to photograph the Checking state.
export function createFakeGitHub({ pulls = PULLS, delay = () => 0, sleep = null, onMerge = () => {} } = {}) {
  const byNumber = new Map(pulls.map(p => [p.number, p]));
  const merged = new Set(), reads = [], merges = [];
  const numberOf = args => Number(/^number=(\d+)$/.exec(args.find(a => /^number=/.test(a)) ?? '')?.[1]);
  async function repositoryRead(_exec, args, repository, options = {}) {
    const number = numberOf(args), spec = byNumber.get(number);
    reads.push({ number, repository, on: options.on ?? null });
    const wait = delay(number);if (wait && sleep) await sleep(wait);
    if (!spec || spec.unavailable) return { code: 1, stdout: '', stderr: 'gh: Could not resolve to a PullRequest (fake)' };
    return { code: 0, stdout: JSON.stringify(reply(spec, merged.has(number))), stderr: '' };
  }
  async function exec(command, argv, options = {}) {
    // Only the dialog's GH_REPO-scoped gh calls reach exec; anything else is refused.
    if (command !== 'node' || argv?.[0] !== '-e') throw Error('Fake GitHub refuses every other command');
    const args = JSON.parse(argv[3]);
    const value = name => /=(.*)$/.exec(args.find(a => a.startsWith(`${name}=`)) ?? '')?.[1];
    const query = String(args.find(a => a.startsWith('query=')) ?? '');
    if (query.startsWith('query=query(') && query.includes('viewerPermission')) return repositoryRead(null, args, argv[2], options);
    if (!query.startsWith('query=mutation')) throw Error('Fake GitHub answers only the details read and the merge');
    const number = Number(/^PR_fake_(\d+)$/.exec(value('id') ?? '')?.[1]), spec = byNumber.get(number);
    merges.push({ number, method: value('method'), head: value('head'), repository: argv[2], on: options.on ?? null });
    onMerge(merges.at(-1));
    if (!spec || value('head') !== HEAD(number)) return { code: 1, stdout: JSON.stringify({ errors: [{ message: 'Head branch was modified. Review and try the merge again.' }] }), stderr: '' };
    if (spec.refuse) return { code: 1, stdout: JSON.stringify({ errors: [{ message: spec.refuse }] }), stderr: '' };
    merged.add(number);
    return { code: 0, stdout: JSON.stringify({ data: { mergePullRequest: { pullRequest: { state: 'MERGED', merged: true, mergedAt: '2026-12-24T10:00:00Z', headRefOid: HEAD(number) } } } }), stderr: '' };
  }
  return { exec, repositoryRead, reads, merges, merged };
}
