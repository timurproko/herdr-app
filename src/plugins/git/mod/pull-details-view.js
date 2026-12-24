// Pull request details dialog: the overlay copy of custom-changes. It shows the
// panel's facts at once, reads GitHub once for the rest, and merges only after
// an in-dialog confirmation under freshly verified identity.
import { div, svg } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import { U, dialogSurface, dialogHeader, button, iconButton, dropdown, menuSurface, menuRow } from './ui.js';
import { exec, closeOverlay, props, notify } from './host.js';
import { repositoryRead, GH_REPOSITORY_ENV } from './pulls.js';
import { pullDetailsStore, mergeFactsOf } from './pull-details-store.js';
import { detailsArgs, mergeArgs, parseDetails, githubMessage, mergeBlock, mergeRefusal, facts, buttonLabel } from './pull-details-model.js';

export const DETAILS_WIDTH = 640;
const RETRY_MS = [2000, 5000];
const READ_TIMEOUT = 30000;

// Panel side: open the dialog for one row, remembering how to re-verify it.
// `mod` is the copy that renders the dialog: always this mod in production; a
// disposable preview passes its own sandboxed copy.
export function openDetails(self, pr, verify, store = pullDetailsStore, open, mod = 'custom-changes') {
  if (!pr?.url || !Number.isSafeInteger(pr.number)) return null;
  const repository = /^https:\/\/github\.com\/([^/\s]+\/[^/\s]+)\/pull\/\d+/.exec(pr.url)?.[1] ?? pr.repo ?? null;
  const target = store.open({ url: pr.url, number: pr.number, repository, key: pr.key ?? null }, pr, verify);
  open({ mod, kind: 'dialog', frame: 'none', width: DETAILS_WIDTH,
    props: { pullDetails: { url: pr.url, number: pr.number, repository, title: typeof pr.title === 'string' ? pr.title : '' } } });
  return target;
}

// Panel side, every render while a dialog is open: publish this PR's latest
// row, or null when the panel's loaded lists no longer contain it.
export function publishDetails(self, store = pullDetailsStore) {
  const target = store.target;if (!target) return;
  const lists = [self.pulls?.open, self.pulls?.closed, self.relatedPull ? [self.relatedPull] : null,
    self.aggregate?.entries ? [...self.aggregate.entries.values()].map(entry => entry.pr).filter(Boolean) : null].filter(Array.isArray);
  if (!lists.some(list => list.length) && !(self.pulls?.open && self.pulls?.closed)) return;
  store.publish(lists.flat().find(pr => pr?.url === target.url) ?? null);
}

// Dialog side.
export function initDetails(self, request, cx, store = pullDetailsStore, transport = { exec, repositoryRead }) {
  const target = store.current(request.url) ?? { url: request.url, number: request.number, repository: request.repository, row: { number: request.number, title: request.title, url: request.url }, listed: true, verify: null };
  self.pd = { target, store, transport, details: null, phase: 'checking', error: null, verified: true, authority: null,
    mergeFacts: mergeFactsOf(target.row), confirm: null, merging: false, message: null, menu: false, method: null, closed: false };
  self.detailsHandle = cx.focus_handle();self.detailsHandle.focus();
  cx.spawn(async view => {
    for (;;) {
      await store.changed();
      if (self.pd.closed) return;
      const facts = mergeFactsOf(self.pd.target.row);
      // One re-read per change the panel actually saw; never on a timer.
      if (facts !== self.pd.mergeFacts && !self.pd.merging) { self.pd.mergeFacts = facts; readDetails(self, view); }
      view.notify();
    }
  });
  readDetails(self, cx);
}

function authority(self) {
  const value = self.pd.store.authority(self.pd.target);
  if (!value || typeof value.repository !== 'string') return null;
  return { repository: value.repository, on: value.on ?? null, cwd: value.cwd ?? null };
}

async function readOnce(self, current) {
  const auth = authority(self);
  if (!auth) { self.pd.verified = false; return { verified: false }; }
  self.pd.verified = true;self.pd.authority = auth;
  const target = { repository: auth.repository, number: self.pd.target.number };
  try {
    const result = await self.pd.transport.repositoryRead(self.pd.transport.exec, detailsArgs(target), auth.repository,
      { on: auth.on, cwd: auth.cwd, timeout: READ_TIMEOUT, fresh: true, current });
    return { details: parseDetails(result, target) };
  } catch { return { details: null }; }
}

export function readDetails(self, cx) {
  const turn = self.pd.readTurn = {};
  const current = () => !self.pd.closed && self.pd.readTurn === turn;
  self.pd.phase = 'checking';self.pd.error = null;
  cx.spawn(async view => {
    for (let attempt = 0; ; attempt++) {
      const { details, verified } = await readOnce(self, current);
      if (!current()) return;
      if (verified === false) { self.pd.phase = 'idle';view.notify();return; }
      if (!details) { self.pd.error = 'unavailable';self.pd.phase = 'idle';view.notify();return; }
      const unknown = details.state === 'open' && (details.mergeable === 'UNKNOWN' || details.mergeState === 'UNKNOWN');
      self.pd.details = details;
      if (!unknown) { self.pd.phase = 'idle';view.notify();return; }
      if (attempt >= RETRY_MS.length) { self.pd.error = 'unavailable';self.pd.phase = 'idle';view.notify();return; }
      view.notify();
      await view.sleep(RETRY_MS[attempt]);
      if (!current()) return;
    }
  });
}

export function closeDetails(self) {
  if (self.pd) { self.pd.closed = true;self.pd.store.close(self.pd.target); }
  closeOverlay(props()?.overlay);
}

function chosenMethod(self) {
  const methods = self.pd.details?.methods ?? [];
  return methods.find(m => m.id === self.pd.method) ?? methods[0] ?? null;
}

export function confirmMerge(self, cx) {
  const pd = self.pd;
  if (pd.merging || !pd.confirm) return;
  const shown = pd.details, method = pd.confirm.method;
  pd.merging = true;pd.message = null;cx.notify();
  cx.spawn(async view => {
    const finish = message => { pd.merging = false;pd.confirm = null;pd.message = message;view.notify(); };
    const turn = pd.readTurn = {};
    const { details: fresh, verified } = await readOnce(self, () => !pd.closed && pd.readTurn === turn);
    if (pd.closed) return;
    if (verified === false) return finish('This pull request can no longer be merged from here.');
    const refusal = mergeRefusal(shown, fresh);
    if (refusal) { if (fresh) pd.details = fresh;return finish(refusal); }
    const auth = pd.authority;
    let result;
    try {
      const args = mergeArgs({ pullRequestId: fresh.id, method: method.id, headOid: shown.head });
      result = await pd.transport.exec('node', ['-e', GH_REPOSITORY_ENV, auth.repository, JSON.stringify(args), String(READ_TIMEOUT - 1000)],
        { on: auth.on, cwd: auth.cwd, timeout: READ_TIMEOUT });
    } catch (error) { result = { code: 1, stderr: String(error?.message ?? '') }; }
    if (pd.closed) return;
    let merged = null;
    try { merged = JSON.parse(String(result?.stdout ?? '')).data?.mergePullRequest?.pullRequest; } catch {}
    if (Number(result?.code) === 0 && merged?.merged) {
      pd.details = { ...fresh, state: 'merged', mergedAt: merged.mergedAt ?? null };
      return finish(null);
    }
    pd.details = fresh;
    finish(githubMessage(result));
    readDetails(self, view);
  });
}

// --- rendering ---------------------------------------------------------------

const pad = n => String(n).padStart(2, '0');
export function formatTime(iso) {
  const at = new Date(iso ?? '');
  if (Number.isNaN(at.getTime())) return '—';
  const h = at.getHours();
  return `${at.getMonth() + 1}/${at.getDate()}/${at.getFullYear()}, ${h % 12 || 12}:${pad(at.getMinutes())}:${pad(at.getSeconds())} ${h < 12 ? 'AM' : 'PM'}`;
}

const toneColor = (t, tone) => ({ success: t.ansi2, danger: t.ansi1, warning: t.ansi3, merged: t.ansi5, neutral: t.muted, muted: t.muted })[tone] ?? t.muted;
const ICONS = { check: 'mods/custom-workspace-chrome/check.svg', failed: 'mods/custom-workspace-chrome/x.svg', clock: 'mods/custom-workspace-chrome/clock.svg',
  merged: 'mods/custom-changes/git-merge.svg', closed: 'mods/custom-changes/git-pull-request-closed.svg', draft: 'mods/custom-changes/git-pull-request.svg',
  conflict: 'mods/custom-changes/merge-conflict.svg', behind: 'mods/custom-workspace-chrome/git-branch.svg', review: 'mods/custom-changes/info.svg', blocked: 'mods/custom-changes/info.svg' };

function statusIcon(t, block) {
  const color = toneColor(t, block.tone);
  const glyph = block.icon === 'spinner' ? svg('mods/custom-workspace-chrome/spinner.svg').size(U.smallIcon).text_color(t.muted).spin(1000) : svg(ICONS[block.icon]).size(U.smallIcon).text_color(['success', 'danger'].includes(block.tone) ? '#ffffff' : color);
  return div().id('pr-details-status-icon').size(28).flex_none().rounded_full().flex().items_center().justify_center()
    .when(block.tone === 'success', el => el.bg(t.ansi2)).when(block.tone === 'danger', el => el.bg(t.ansi1))
    .when(!['success', 'danger'].includes(block.tone), el => el.bg(t.raised))
    .child(glyph);
}

function fact(t, id, label, value) {
  return v_flex().id(id).flex_none().min_w(0).gap(4)
    .child(div().text_size(U.meta).text_color(t.muted).child(label))
    .child(value);
}

function factsRow(t, f) {
  const checks = f.checks;
  const dot = checks.tone ? div().size(7).flex_none().rounded_full().bg(checks.tone === 'success' ? t.ansi2 : checks.tone === 'failure' ? t.ansi1 : t.ansi3) : null;
  const checkValue = h_flex().id('pr-details-checks-value').gap(6).items_center()
    .when(Boolean(dot), el => el.child(dot)).child(div().child(checks.status))
    .when(Boolean(checks.count), el => el.child(div().text_size(U.meta).text_color(t.muted).child(checks.count)))
    .when(Boolean(checks.tooltip), el => el.tooltip(checks.tooltip));
  const tasks = f.tasks;
  const taskIcon = tasks ? svg(tasks.done === tasks.total ? 'mods/custom-changes/circle-check.svg' : 'mods/custom-changes/checklist.svg').size(U.tinyIcon).text_color(tasks.done === tasks.total ? t.ansi5 : t.muted) : null;
  return h_flex().id('pr-details-facts').w_full().flex_wrap().gap_x(32).gap_y(12).items_start()
    .child(fact(t, 'pr-details-state', 'State', div().child(f.state)))
    .child(fact(t, 'pr-details-checks', 'Checks', checkValue))
    .child(fact(t, 'pr-details-updated', 'Updated', div().child(formatTime(f.updated))))
    .when(Boolean(tasks), el => el.child(fact(t, 'pr-details-tasks', 'Tasks', h_flex().gap(6).items_center().child(taskIcon).child(div().child(tasks.label)))));
}

function mergeButton(self, t, block) {
  const pd = self.pd, method = chosenMethod(self), methods = pd.details?.methods ?? [];
  const enabled = ['primary', 'neutral'].includes(block.button) && !pd.merging && !pd.confirm;
  const main = button(t, 'pr-details-merge', buttonLabel(method), (_e, cx) => { pd.confirm = { method };pd.menu = false;pd.message = null;cx.notify(); },
    { enabled, success: block.button === 'primary' && enabled });
  if (methods.length < 2) return main;
  const chevron = div().id('pr-details-merge-methods').h(U.field).w(28).flex_none().flex().items_center().justify_center()
    .rounded(U.radius).border_1().border_color(t.border).bg(t.surface).role('button').accessibility_label('Choose merge method')
    .disabled(!enabled).when(!enabled, el => el.opacity(0.4)).when(enabled, el => el.cursor_pointer().hover(s => s.bg(t.hover)))
    .child(svg('mods/custom-changes/chevron-down.svg').size(U.tinyIcon).text_color(t.muted));
  const menu = menuSurface(t, v_flex()).id('pr-details-method-menu').min_w(200)
    .children(methods.map(m => menuRow(t, { id: `pr-details-method-${m.id.toLowerCase()}`, label: m.label, highlighted: m.id === method?.id,
      onClick: (_e, cx) => { pd.method = m.id;pd.menu = false;cx.notify(); } })));
  return h_flex().id('pr-details-merge-group').flex_none().gap(2).items_center().child(main)
    .child(dropdown('pr-details-method-popup', chevron, menu, { open: Boolean(pd.menu && enabled), align: 'right',
      onOpen: (open, cx) => { pd.menu = Boolean(open && enabled);cx.notify(); } }));
}

function confirmation(self, t) {
  const pd = self.pd, d = pd.details, method = pd.confirm.method;
  const block = mergeBlock(d), unpassed = d.summary?.notPassed ?? [];
  const lines = [`${method.verb} #${d.number} into ${d.base ?? 'the base branch'} as ${d.login ?? 'the signed-in login'}?`];
  return v_flex().id('pr-details-confirm').w_full().gap(8)
    .child(div().font_semibold().child(lines[0]))
    .when(unpassed.length > 0, el => el.child(v_flex().id('pr-details-confirm-checks').gap(2).text_size(U.meta).text_color(t.muted)
      .child(div().child(`${unpassed.length} check${unpassed.length === 1 ? '' : 's'} did not pass:`))
      .children(unpassed.slice(0, 8).map((name, i) => div().id(`pr-details-confirm-check-${i}`).truncate().child(name)))
      .when(unpassed.length > 8, el => el.child(div().child(`and ${unpassed.length - 8} more`)))))
    .child(h_flex().gap(8).justify_end()
      .child(button(t, 'pr-details-cancel', 'Cancel', (_e, cx) => { pd.confirm = null;cx.notify(); }, { enabled: !pd.merging }))
      .child(button(t, 'pr-details-confirm-merge', pd.merging ? 'Merging…' : buttonLabel(method), (_e, cx) => confirmMerge(self, cx),
        { enabled: !pd.merging, success: block?.button === 'primary' })));
}

function stateBlock(self, t) {
  const pd = self.pd;
  if (!pd.verified) return null;
  const block = mergeBlock(pd.details, { phase: pd.phase === 'checking' && !pd.details ? 'checking' : 'idle', error: pd.error });
  if (!block) return null;
  if (block.kind === 'unavailable') return div().id('pr-details-unavailable').text_color(t.muted).child(block.headline);
  if (pd.confirm && pd.details) return confirmation(self, t);
  const detail = div().id('pr-details-detail').text_size(U.meta).text_color(t.muted).child(block.detail ?? '')
    .when(Boolean(block.detailTooltip), el => el.tooltip(block.detailTooltip));
  return h_flex().id('pr-details-block').w_full().flex_wrap().gap(12).items_center()
    .child(h_flex().flex_1().min_w(240).gap(12).items_center()
      .child(statusIcon(t, block))
      .child(v_flex().flex_1().min_w(0).gap(2)
        .child(div().id('pr-details-headline').font_semibold().child(block.headline))
        .when(Boolean(block.detail), el => el.child(detail))
        .when(Boolean(block.note), el => el.child(div().id('pr-details-note').text_size(U.meta).text_color(t.muted).child(block.note)))
        .when(Boolean(pd.message), el => el.child(div().id('pr-details-message').text_size(U.meta).text_color(t.ansi1).truncate().tooltip(pd.message).child(pd.message)))))
    .when(block.button !== 'absent', el => el.child(mergeButton(self, t, block)));
}

function footer(self, t) {
  const url = self.pd.target.url;
  const open = (_e, cx) => { cx?.stop_propagation?.();self.openUrl(url); };
  return h_flex().id('pr-details-footer').w_full().min_w(0).gap(6).items_center()
    .child(div().id('pr-details-link').min_w(0).truncate().text_color(t.foreground).cursor_pointer().role('link')
      .accessibility_label(`Open ${url} in the browser`).hover(s => s.underline()).on_click(open).child(url))
    .child(iconButton(t, { id: 'pr-details-copy', icon: 'mods/custom-changes/copy.svg', label: 'Copy link', tooltip: 'Copy link', onClick: (_e, cx) => {
      cx.write_to_clipboard(url);
      notify({ title: 'Link copied', body: url, level: 'success', timeout: 3000 });
    } }));
}

const separator = (t, id) => div().id(id).w_full().h(1).flex_none().bg(t.border);

export function renderDetails(self, t) {
  const pd = self.pd, row = pd.target.row ?? {}, d = pd.details;
  const title = d?.title ?? row.title ?? `Pull request #${pd.target.number}`;
  const repository = d?.repository ?? pd.authority?.repository ?? pd.target.repository ?? row.repo ?? '';
  const f = facts(row, d);
  const machine = pd.authority?.on ?? null;
  const source = d?.login ? `Read on ${machine ?? 'this computer'} as ${d.login}` : null;
  const block = stateBlock(self, t);
  const titleNode = div().id('pr-details-title').min_w(0).truncate().tooltip(title).child(title);
  return dialogSurface(t, v_flex()).id('pr-details').overflow_hidden().track_focus(self.detailsHandle)
    .on_key_down((e, cx) => {
      if (e.key !== 'escape') return;
      cx.stop_propagation();
      if (pd.confirm && !pd.merging) { pd.confirm = null;cx.notify();return; }
      closeDetails(self);
    })
    .child(dialogHeader(t, titleNode, () => closeDetails(self)))
    .child(v_flex().id('pr-details-body').w_full().min_w(0).px(20).py(16).gap(14)
      .child(v_flex().id('pr-details-identity').gap(2)
        .child(div().id('pr-details-number').font_semibold().child(`#${pd.target.number}`))
        .child(div().id('pr-details-repository').text_size(U.meta).text_color(t.muted).child(repository)))
      .child(factsRow(t, f))
      .when(Boolean(block), el => el.child(separator(t, 'pr-details-rule-block')).child(block))
      .child(separator(t, 'pr-details-rule-footer'))
      .child(footer(self, t))
      .when(Boolean(source) || !pd.target.listed, el => el.child(div().id('pr-details-source').text_size(U.meta).text_color(t.dim)
        .child([!pd.target.listed ? 'No longer listed in this panel.' : null, source].filter(Boolean).join(' '))))
      );
}

