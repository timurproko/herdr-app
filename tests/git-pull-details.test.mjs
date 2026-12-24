// Pull request details dialog: GitHub state mapping, read budget, identity
// gating and merge guards, all through the fake GitHub layer. No real gh,
// network, Herdr or merge.
import assert from 'node:assert/strict';
import { loadMod } from '../tools/plugin-harness.mjs';
import { realUi } from './support/panel-kit.mjs';
import { PULLS, REPOSITORY, rowOf, createFakeGitHub } from './fixtures/pr-details/fake-github.js';

function element() {
  const node = { attrs: {}, kids: [] }; let proxy;
  proxy = new Proxy(node, { get(target, key) {
    if (key in target) return target[key];
    if (key === 'when') return (yes, fn) => yes ? fn(proxy) : proxy;
    if (key === 'child') return child => { if (child != null) node.kids.push(child); return proxy; };
    if (key === 'children') return children => { node.kids.push(...children.filter(c => c != null)); return proxy; };
    return (...args) => { (node.attrs[key] ??= []).push(args); return proxy; };
  } });
  return proxy;
}
const attr = (node, key) => node?.attrs?.[key]?.at(-1);
const find = (node, id) => attr(node, 'id')?.[0] === id ? node : node?.kids?.map(k => typeof k === 'object' ? find(k, id) : null).find(Boolean);
const plain = value => JSON.parse(JSON.stringify(value));
const text = node => typeof node === 'string' ? node : (node?.kids ?? []).map(text).join(' ');

const closed = [], notices = [], opened = [];
const host = { props: () => ({ overlay: 'details-1' }), closeOverlay: id => closed.push(id), notify: n => notices.push(n), openOverlay: spec => opened.push(spec),
  exec: () => { throw Error('Tests never reach the real exec'); }, theme: () => ({}) };
const mod = await loadMod({ mod: 'custom-changes', host,
  modules: { 'gpui-kit': { div: element, svg: element, View: class {} }, 'gpui-base': { v_flex: element, h_flex: element }, 'ui.js': {} },
  entry: "export * from './pull-details-view.js';export * from './pull-details-model.js';export {pullDetailsStore,PullDetailsStore} from './pull-details-store.js';export {checks} from './pulls.js';" });
const { mergeBlock, parseDetails, detailsArgs, mergeArgs, mergeRefusal, checkSummary, countLine, facts, openDetails, initDetails, renderDetails, readDetails, confirmMerge, PullDetailsStore, checks } = mod;

const t = { foreground: '#fff', muted: '#999', dim: '#777', border: '#333', background: '#111', surface: '#222', hover: '#2a2a2a', raised: '#262626', ansi1: '#f00', ansi2: '#0f0', ansi3: '#fa0', ansi5: '#a0f', solid: '#0af', solid_foreground: '#000', selected: '#333', popover: '#1a1a1a' };
const fakeRead = async (fake, number) => parseDetails(await fake.repositoryRead(null, detailsArgs({ repository: REPOSITORY, number }), REPOSITORY), { repository: REPOSITORY, number });
const spec = n => PULLS.find(p => p.number === n);

// 1. Every state of the table, read through the fake layer.
{
  const fake = createFakeGitHub();
  const expect = {
    102: ['ready', 'Ready to merge', 'primary'], 103: ['able', 'Able to merge', 'neutral'], 104: ['pending', "Some checks haven't completed yet", 'disabled'],
    105: ['required-failing', 'Required checks failing', 'disabled'], 106: ['review-required', 'Review required', 'disabled'], 107: ['behind', 'This branch is out-of-date with the base branch', 'disabled'],
    108: ['conflicts', 'This branch has conflicts that must be resolved', 'disabled'], 109: ['draft', 'This pull request is still a work in progress', 'absent'],
    110: ['merged', 'Pull request successfully merged and closed', 'absent'], 111: ['closed', 'Closed with unmerged commits', 'absent'],
    114: ['changes-requested', 'Changes requested', 'disabled'], 116: ['blocked', 'Merging is blocked', 'disabled'], 101: ['checking', 'Checking whether it can merge', 'absent'],
  };
  for (const [number, [kind, headline, button]] of Object.entries(expect)) {
    const block = mergeBlock(await fakeRead(fake, Number(number)));
    assert.equal(block.kind, kind, `#${number} kind`);assert.equal(block.headline, headline);assert.equal(block.button, button, `#${number} button`);
  }
  assert.equal(await fakeRead(fake, 112), null, 'An unreadable reply is no details');
  assert.equal(mergeBlock(null, { error: 'unavailable' }).headline, 'Pull request details are unavailable');
  assert.equal(mergeBlock(null).kind, 'checking', 'No details yet reads as checking, never as passed');
  assert.equal(mergeBlock(null, { verified: false }), null, 'Unverified identity shows no block');
  // Mixed reference case: row facts say Failed (cancelled) while the block waits for a required queued check.
  const mixed = await fakeRead(fake, 104), block = mergeBlock(mixed);
  assert.equal(facts(pullRowOf(104), mixed).checks.status, 'Failed');
  assert.equal(block.detail, '3 cancelled, 1 queued, 4 skipped, 13 successful checks.');
  assert.match(block.detailTooltip, /CI \/ Integration \(queued\)/);
  const failing = mergeBlock(await fakeRead(fake, 105));
  assert.equal(failing.detail, 'Fix the failing required checks.');assert.equal(failing.detailTooltip, 'CI / Type check\nCI / Unit tests', 'Failing required checks are named');
  const able = mergeBlock(await fakeRead(fake, 103));
  assert.equal(able.detail, 'Some non-required checks were not successful');assert.match(able.detailTooltip, /Visual diff \(failing\)[\s\S]*Bundle size|Bundle size[\s\S]*Visual diff/);
  // Gates that keep GitHub's state but remove the direct merge.
  const queue = mergeBlock(await fakeRead(fake, 115));
  assert.equal(queue.kind, 'ready');assert.equal(queue.button, 'absent');assert.match(queue.note, /merge queue/);
  assert.equal(mergeBlock(await fakeRead(fake, 117)).button, 'absent', 'READ permission hides the button');
  const restricted = await fakeRead(createFakeGitHub({ pulls: [{ ...spec(102), noPush: true }] }), 102);
  assert.match(mergeBlock(restricted).note, /do not let sample-user merge into main/);assert.equal(mergeBlock(restricted).button, 'absent');
  // Methods: squash first, dropdown only with several.
  assert.deepEqual(plain((await fakeRead(fake, 102)).methods.map(m => m.id)), ['SQUASH', 'MERGE', 'REBASE']);
  assert.deepEqual(plain((await fakeRead(fake, 113)).methods.map(m => m.id)), ['SQUASH']);
  // More than 100 checks: never claims Ready from a partial list.
  const partial = await fakeRead(createFakeGitHub({ pulls: [{ ...spec(102), moreChecks: true }] }), 102);
  assert.equal(partial.summary.complete, false);assert.equal(mergeBlock(partial).kind, 'able');assert.match(countLine(partial.summary), /\(first 100 checks\)$/);
}
function pullRowOf(number) { const raw = rowOf(spec(number)); return { ...raw, state: 'open', checks: checks(raw.statusCheckRollup), url: raw.url }; }

// 2. Requests: the read and the one write carry exactly the guarded fields.
{
  const read = detailsArgs({ repository: REPOSITORY, number: 102 }).join(' ');
  for (const field of ['viewer{login}', 'viewerPermission', 'mergeStateStatus', 'isMergeQueueEnabled', 'viewerCanPush', 'pageInfo{hasNextPage}', 'isRequired(pullRequestNumber:$number)'])
    assert.ok(read.includes(field), `details read asks for ${field}`);
  const write = mergeArgs({ pullRequestId: 'PR_x', method: 'SQUASH', headOid: 'a'.repeat(40) }).join(' ');
  assert.match(write, /mergePullRequest\(input:\{pullRequestId:\$id,mergeMethod:\$method,expectedHeadOid:\$head\}\)/);
  assert.doesNotMatch(write, /admin|bypass|AutoMerge|autoMerge|enablePullRequest/i, 'No bypass or auto-merge in the only write');
  assert.throws(() => mergeArgs({ pullRequestId: 'PR_x', method: 'SQUASH', headOid: null }), /head/);
  assert.throws(() => detailsArgs({ repository: '../x', number: 1 }), /Invalid/);
}

// 3. Dialog: panel facts at once, one read, live re-read, identity gating, merge.
async function dialog(number, { verify = () => ({ repository: REPOSITORY, on: 'pc2', cwd: null }), fake = createFakeGitHub() } = {}) {
  const store = new PullDetailsStore(), row = pullRowOf(number), view = {};
  const spawned = [];
  const cx = { focus_handle: () => ({ focus() {} }), notify() {}, spawn(fn) { const p = fn(cx); spawned.push(p); return p; }, sleep: async () => {}, stop_propagation() {}, write_to_clipboard: text => (cx.clipboard ??= []).push(text) };
  openDetails({}, row, verify, store, spec => opened.push(spec));
  initDetails(view, { url: row.url, number, repository: REPOSITORY, title: row.title }, cx, store, fake);
  view.openUrl = url => (view.browser ??= []).push(url);
  const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
  return { view, store, row, cx, fake, settle, render: () => renderDetails(view, t) };
}
{
  const d = await dialog(102);
  // Before the read settles: panel facts, Checking, no button.
  let tree = d.render();
  assert.equal(text(find(tree, 'pr-details-number')), '#102');
  assert.equal(text(find(tree, 'pr-details-headline')), 'Checking whether it can merge');
  assert.equal(find(tree, 'pr-details-merge'), undefined, 'No button while checking');
  await d.settle();
  assert.equal(d.fake.reads.length, 1, 'One read per opened PR');assert.equal(d.fake.reads[0].on, 'pc2', 'Read runs on the verified machine');
  tree = d.render();
  assert.equal(text(find(tree, 'pr-details-headline')), 'Ready to merge');
  assert.equal(text(find(tree, 'pr-details-updated')).includes('12/24/2026'), true);
  assert.equal(find(tree, 'pr-details-source'), undefined, 'No read-on line under the link');
  assert.equal(find(tree, 'pr-details-unlisted'), undefined, 'A listed PR shows no unlisted note');
  assert.equal(text(find(tree, 'pr-details-link')), d.row.url);
  find(tree, 'pr-details-link').attrs.on_click.at(-1)[0]({}, d.cx);assert.deepEqual(d.view.browser, [d.row.url], 'The link opens the browser');
  find(tree, 'pr-details-copy').attrs.on_click.at(-1)[0]({}, d.cx);assert.deepEqual(d.cx.clipboard, [d.row.url]);assert.equal(notices.at(-1).title, 'Link copied');
  // Live update: same facts do nothing; a new head re-reads once.
  d.store.publish({ ...d.row });await d.settle();assert.equal(d.fake.reads.length, 1, 'Unchanged facts do not re-read');
  d.store.publish({ ...d.row, headRefOid: 'f'.repeat(40) });await d.settle();assert.equal(d.fake.reads.length, 2, 'A changed head re-reads once');
  d.store.publish(null);await d.settle();assert.match(text(find(d.render(), 'pr-details-unlisted')), /No longer listed in this panel\./);
  // Merge: confirm names PR, base and login; one request with the shown head.
  d.view.pd.confirm = null;
  find(d.render(), 'pr-details-merge').attrs.on_click.at(-1)[0]({}, d.cx);
  tree = d.render();
  assert.equal(text(find(tree, 'pr-details-confirm')).startsWith('Squash and merge #102 into main as sample-user?'), true);
  const confirm = find(tree, 'pr-details-confirm-merge').attrs.on_click.at(-1)[0];
  confirm({}, d.cx);confirm({}, d.cx);
  await d.settle();
  assert.equal(d.fake.merges.length, 1, 'No double submit');
  assert.deepEqual(d.fake.merges[0], { number: 102, method: 'SQUASH', head: '0102'.repeat(10), repository: REPOSITORY, on: 'pc2' });
  assert.equal(text(find(d.render(), 'pr-details-headline')), 'Pull request successfully merged and closed');
  assert.equal(find(d.render(), 'pr-details-merge'), undefined, 'No button once merged');
}
{
  // Able: neutral button; confirmation names the checks that did not pass.
  const d = await dialog(103);await d.settle();
  find(d.render(), 'pr-details-merge').attrs.on_click.at(-1)[0]({}, d.cx);
  assert.match(text(find(d.render(), 'pr-details-confirm-checks')), /2 checks did not pass: .*Visual diff \(failing\)/);
  assert.equal(attr(find(d.render(), 'pr-details-confirm'), 'id')[0], 'pr-details-confirm');
}
{
  // Head moved before merging: no merge request.
  const fake = createFakeGitHub();
  const d = await dialog(102, { fake });await d.settle();
  d.view.pd.details = { ...d.view.pd.details, head: 'e'.repeat(40) };
  d.view.pd.confirm = { method: d.view.pd.details.methods[0] };
  confirmMerge(d.view, d.cx);await d.settle();
  assert.equal(fake.merges.length, 0, 'A moved head is never merged');
  assert.equal(d.view.pd.message, 'The pull request changed. Review it again.');
}
{
  // GitHub refuses: its reason is shown.
  const fake = createFakeGitHub({ pulls: [{ ...spec(102), refuse: 'Repository rule violations found' }] });
  const d = await dialog(102, { fake });await d.settle();
  d.view.pd.confirm = { method: d.view.pd.details.methods[0] };confirmMerge(d.view, d.cx);await d.settle();
  assert.equal(fake.merges.length, 1);assert.equal(text(find(d.render(), 'pr-details-message')), 'Repository rule violations found');
}
{
  // Unverified identity (remembered/stale coordinator): facts and link only.
  const fake = createFakeGitHub();
  const d = await dialog(102, { fake, verify: () => null });await d.settle();
  assert.equal(fake.reads.length, 0, 'No read without verified identity');
  const tree = d.render();
  assert.equal(find(tree, 'pr-details-block'), undefined);assert.equal(find(tree, 'pr-details-merge'), undefined);
  assert.equal(text(find(tree, 'pr-details-link')), d.row.url, 'The link stays');
  // Identity lost between read and merge: nothing is merged.
  let allowed = true;
  const later = await dialog(102, { fake, verify: () => allowed ? { repository: REPOSITORY, on: null } : null });await later.settle();
  allowed = false;later.view.pd.confirm = { method: later.view.pd.details.methods[0] };confirmMerge(later.view, later.cx);await later.settle();
  assert.equal(fake.merges.length, 0, 'Lost identity refuses the merge');
}
{
  // Unknown merge state: bounded retries, then unavailable.
  const fake = createFakeGitHub();
  const d = await dialog(101, { fake });await d.settle();
  assert.equal(fake.reads.length, 3, 'One read plus two retries while GitHub reports UNKNOWN');
  assert.equal(text(find(d.render(), 'pr-details-unavailable')), 'Pull request details are unavailable');
  assert.equal(text(find(d.render(), 'pr-details-link')), d.row.url, 'Unavailable keeps the link');
  // Esc and close.
  const tree = d.render();
  tree.attrs.on_key_down.at(-1)[0]({ key: 'escape' }, d.cx);
  assert.equal(closed.at(-1), 'details-1');assert.equal(d.store.target, null, 'Closing clears the panel bridge');
}
{
  // Escape cancels a confirmation before closing the dialog.
  const d = await dialog(102);await d.settle();
  d.view.pd.confirm = { method: d.view.pd.details.methods[0] };
  const before = closed.length;
  d.render().attrs.on_key_down.at(-1)[0]({ key: 'escape' }, d.cx);
  assert.equal(d.view.pd.confirm, null);assert.equal(closed.length, before);
}
// The panel and the dialog are separate copies of the mod with their own module
// instances in one realm: the store must be the realm's single instance.
{
  const vm = await import('node:vm'), fs = await import('node:fs');
  const source = fs.readFileSync(new URL('../src/plugins/git/mod/pull-details-store.js', import.meta.url), 'utf8');
  const realm = vm.createContext({});
  const copy = async () => { const m = new vm.SourceTextModule(source, { context: realm }); await m.link(() => {}); await m.evaluate(); return m.namespace.pullDetailsStore; };
  const panelCopy = await copy(), dialogCopy = await copy();
  assert.equal(panelCopy, dialogCopy, 'Two copies of the mod in one realm share one store');
  panelCopy.open({ url: 'u', number: 1 }, {}, () => null);assert.equal(dialogCopy.current('u').number, 1);
}
assert.equal(opened.every(spec => spec.mod === 'custom-changes' && spec.kind === 'dialog' && spec.frame === 'none'), true);
assert.ok(checkSummary([]).total === 0 && countLine(checkSummary([])) === 'No checks reported.');
// Shared parts: the success button is GitHub's green from the theme; the dialog
// title can shrink so a long PR title truncates instead of pushing the close button.
{
  const ui = realUi(element);
  const go = ui.button(t, 'b', 'Squash and merge', () => {}, { success: true });
  assert.equal(attr(go, 'bg')[0], t.ansi2);assert.equal(attr(go, 'text_color')[0], '#ffffff');
  const plain = ui.button(t, 'n', 'Squash and merge', () => {});
  assert.equal(attr(plain, 'bg')[0], t.surface, 'The neutral button keeps the ordinary surface');
  assert.deepEqual(find(ui.dialogHeader(t, 'A very long title', () => {}), 'dialog-title').attrs.min_w, [[0]]);
}
console.log(`PASS pull request details: ${PULLS.length} fake states mapped to GitHub's merge box, mixed pending/cancelled, >100 checks, gates, one read + bounded retries, live re-read, identity gating, confirmed exact-head merge without double submit, refusal and Esc`);
