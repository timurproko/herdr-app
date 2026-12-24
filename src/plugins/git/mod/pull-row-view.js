// Git pull-request row builders: the three-line row, its lower-line runs,
// task/check widgets and label pills. Value-driven; the View is passed in
// explicitly and only presentation caches are written here.
import { div, svg, PathBuilder } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import { RowPresentations } from './row-presentation.js';
import { U, TRAILING, trailingInset } from './ui.js';
import { run, layout, settings } from './host.js';
import * as host from './host.js';
import { labelColors } from './label-colors.js';
import { PIN_SWAP_MS } from './pin-swap.js';
import { stageLabels, projectPullLabels } from './pulls.js';
import { LIST_INSET, STAGE_TRAILING_PADDING, TEXT_CACHE_LIMIT, key } from './view-shared.js';

export function pullIcon(self,t, pr) {
  if (pr.mergeConflict && ['open','draft'].includes(pr.state)) return div().size(U.icon).flex_none()
    .tooltip('Merge conflicts').accessibility_label('Merge conflicts')
    .child(svg('mods/custom-changes/merge-conflict.svg').size(U.icon).text_color(t.ansi1));
  const asset = pr.state === 'merged' ? 'git-merge' : pr.state === 'closed' ? 'git-pull-request-closed' : 'git-pull-request';
  const color = pr.state === 'merged' ? t.ansi5 : pr.state === 'closed' ? t.ansi1 : pr.state === 'draft' ? t.dim : t.ansi2;
  const stated=pr.when?.startsWith(`${pr.state} `);
  return svg(`mods/custom-changes/${asset}.svg`).size(U.icon).flex_none().text_color(color)
    .when(!stated,el=>el.tooltip(pr.state==='draft'?'Draft pull request':pr.state==='open'?'Open pull request':pr.state==='merged'?'Merged pull request':'Closed pull request'));
}

export function renderZoom(self) {
  const zoom=(self.agentPresentation?.settings??settings()).zoom;
  return zoom>0?zoom:1;
}

export function taskRing(self,t, done, total) {
  const size = U.tinyIcon, c = size / 2, r = c - 1, fraction = Math.min(0.999, Math.max(0, done / total));
  self.rings ??= new Map();
  const ring = self.rings.get('ring') ?? PathBuilder.stroke(2).move_to(c, c - r).arc_to(r, r, 0, false, true, c, c + r).arc_to(r, r, 0, false, true, c, c - r).build();
  self.rings.set('ring', ring);
  const key = fraction.toFixed(3);
  let arc = self.rings.get(key);
  if (!arc && fraction > 0) {
    const a = fraction * 2 * Math.PI;
    arc = PathBuilder.stroke(2).move_to(c, c - r).arc_to(r, r, 0, fraction > 0.5, true, c + r * Math.sin(a), c - r * Math.cos(a)).build();
    self.rings.set(key, arc);
  }
  return div().size(size).flex_none().relative()
    .child(globalThis.window.paint_path(ring, t.raised).absolute().inset_0().size_full())
    .when(Boolean(arc), el => el.child(globalThis.window.paint_path(arc, t.ansi5).absolute().inset_0().size_full()));
}

export function taskIcon(self,t, task) {
  if (task.done === 0) return svg('mods/custom-changes/checklist.svg').size(U.tinyIcon).text_color(t.muted);
  if (task.done === task.total) return svg('mods/custom-changes/circle-check.svg').size(U.tinyIcon).text_color(t.ansi5);
  return self.taskRing(t, task.done, task.total);
}

// Native ink measurements put both lower lines' x-height centre 1px below
// their line-box centre. Move only dot paint, not text, icons or layout.
export function metaSeparator(self,t) {
  return div().size(3).flex_none().rounded_full().bg(t.muted).relative().top(1);
}

export function labelPill(self,t, label, id) {
  self.rowPresentations ??= new RowPresentations();
  const {background,foreground,border} = self.rowPresentations.labelStyle(t,label.color,labelColors);
  // Border-box: 4px padding + 1px border preserves the original 5px inset.
  return h_flex().id(id).flex_none().min_w(0).max_w_full().h(18).px(4).border_1().border_color(border).rounded_full()
    .items_center().overflow_hidden().bg(background).text_color(foreground)
    .child(div().min_w(0).overflow_hidden().whitespace_nowrap().child(label.name));
}

// Natural-width runs, with an optional right-anchored final group. Native
// probes measure both sides together; only whole-line overflow shortens text.
// Keep geometry by native element ID (not PR-data revision): unchanged sizes
// need not be reported again by the host after a refresh or context switch.
export function pullLine(self,t, id, items, clipOrder = [],rowContext) {
  self.pullLineSizes ??= new Map();
  const sizes = self.pullLineSizes.get(id) ?? {};
  self.pullTextWidths ??= new Map();
  self.pullTextPending ??= new Set();
  self.pullTextRequests ??= new Map();
  const zoom = self.renderZoom();
  const context = rowContext?.context??self.context;
  const textKey = (item, short) => `${zoom}\0${item.kind}\0${short ? item.compactKey : item.measureKey}`;
  const keyed = context?.startsWith('tasks:') && items.every(item => item.measureKey != null);
  for (const item of items) for (const short of [false, ...(item.compact ? [true] : [])]) {
    const name = `${item.kind}-${short ? 'compact' : 'full'}`;
    if (keyed) sizes[name] = self.pullTextWidths.get(textKey(item, short));
  }
  const measure = (name, size, cx) => {
    if (self.context !== context || !self.shown() || !Number.isFinite(size.width) || (settings().zoom > 0 ? settings().zoom : 1) !== zoom) return;
    const width = size.width / zoom;
    if (Math.abs((sizes[name] ?? -1) - width) < 0.01) return;
    sizes[name] = width; self.pullLineSizes.set(id, sizes); cx.notify();
  };
  self.rowPresentations ??= new RowPresentations();
  const {widths,ready,compact,visible}=self.rowPresentations.layout(id,sizes,items,clipOrder);
  const hiddenItems=items.filter((item,index)=>item.omitted||(ready&&widths[index]===0)).map(item=>item.tooltip).filter(Boolean);
  // A stage must not inherit any popup region, even one about unrelated data.
  // Move omitted-item summaries to a surviving left-run item in such lines.
  const scoped=items.some(item=>item.scopedTooltip),summaryAt=scoped?visible.find(index=>!items[index].trailing):null;
  const line = h_flex().id(id).w_full().min_w(0).h(18).flex_none().gap(6).items_center()
    .overflow_hidden().line_height('18px').text_size(11).text_color(t.muted)
    .on_size_change((size, cx) => measure('available', size, cx))
    .children(visible.flatMap((index, at) => {
      const item=items[index];
      const hidden=compact.has(item.kind)||(ready&&widths[index]+0.01<sizes[`${item.kind}-full`])||item.omitted;
      const ownTooltip=item.info||(hidden?item.tooltip:null);
      const tooltip=index===summaryAt?[...new Set([ownTooltip,...hiddenItems].filter(Boolean))].join('\n'):ownTooltip;
      const node = item.render(compact.has(item.kind), false, tooltip).flex_none()
        .when(ready && clipOrder.includes(item.kind), el => el.w(widths[index]))
        .when(Boolean(tooltip&&!item.scopedTooltip),el=>el.tooltip(tooltip));
      // The flexible slot owns only the free space, never the task/check
      // cells. There is one normal gap, but no dot, before assigned labels.
      if (item.trailing) return [h_flex().id(`${id}-right`).flex_1().min_w(0).h(18).justify_end().overflow_hidden().child(node)];
      return at ? [self.metaSeparator(t), node] : [node];
    }));
  // These absolute invisible children are outside the visible run, so their
  // text never adds a line, gap, hover target or horizontal reservation.
  if(!scoped&&hiddenItems.length)line.tooltip(hiddenItems.join('\n'));
  const pending = items.flatMap(item => [false, ...(item.compact ? [true] : [])].flatMap(short => {
      const key = keyed ? textKey(item, short) : null;
      if (key && (self.pullTextWidths.has(key) || self.pullTextPending.has(key))) return [];
      let measurement;
      if (key) {
        self.pullTextPending.add(key);
        measurement=self.pullTextRequests.get(key);
        if (measurement == null) {
          measurement=self.pullTextSequence=(self.pullTextSequence??0)+1;
          self.pullTextRequests.set(key,measurement);
          if (self.pullTextRequests.size>TEXT_CACHE_LIMIT) self.pullTextRequests.delete(self.pullTextRequests.keys().next().value);
        }
      }
      return [h_flex().absolute().left(0).top(0).child(item.render(short, true).flex_none()
        .id(`${id}-probe-${item.kind}-${short ? 'compact' : 'full'}${key ? `-measure-${measurement}` : ''}`)
        .on_size_change((size, cx) => {
          if (self.context !== context || !self.shown() || !Number.isFinite(size.width) || (settings().zoom > 0 ? settings().zoom : 1) !== zoom) return;
          if (key) {
            if (self.pullTextRequests.get(key)!==measurement) return;
            self.pullTextRequests.delete(key);
            self.pullTextWidths.set(key, size.width / zoom);
            if (self.pullTextWidths.size > TEXT_CACHE_LIMIT) self.pullTextWidths.delete(self.pullTextWidths.keys().next().value);
          }
          measure(`${item.kind}-${short ? 'compact' : 'full'}`, size, cx);
        }))];
    }));
  const probes = pending.length ? div().id(`${id}-probes`).absolute().left(0).top(0).w(0).h(0).overflow_hidden().invisible()
    .text_size(11).line_height('18px').children(pending) : null;
  return {line, probes};
}

export function pullRow(self,t, pr, ghost = false,rowContext) {
  try {return self.renderPart(`pull-row:${pr.key??pr.number}`,()=>self.renderPullRow(t,pr,ghost,rowContext));}
  catch {
    // Isolate ordinary JS row failures, retaining geometry and a safe PR link.
    // QuickJS deadline interrupts are uncatchable and use the frame retry below.
    return v_flex().id(`${ghost?'swap-':''}pr-${pr.key??pr.number}`).h(74).flex_none().px(8).py(6).gap(3).rounded(U.radius)
      .when(!ghost,el=>el.cursor_pointer().on_click(event=>self.openPull(pr,event)))
      .child(div().h(20).truncate().text_size(U.font).child(typeof pr.title==='string'?pr.title:'Pull request'))
      .child(div().h(18).text_size(11).text_color(t.muted).child(`#${pr.number}`))
      .child(div().h(18).text_size(11).text_color(t.muted).child('Row unavailable; refresh to retry'));
  }
}

export function renderPullRow(self,t, pr, ghost = false,rowContext) {
  const frame=rowContext?.frame??self.agentPresentation;
  pr=projectPullLabels(pr,pr.repo??rowContext?.repository?.repo?.name??self.repo?.name,frame?.labelFacts,{on:rowContext?.repository?(rowContext.repository.on??null):(pr.key?self.aggregate?.context?.machine:self.on)});
  const prefix = ghost ? 'swap-' : '', rowId = pr.key ?? pr.number;
  const stage=self.stageDescriptor(pr,rowContext);
  // Cache presentation by immutable fact identity; never retain native rows:
  // their event callbacks belong to the current native snapshot build.
  self.rowPresentations ??= new RowPresentations();
  const labelsFor=row=>stageLabels(stage?{...row,stage:stage.stage}:row).map(label=>label.stage&&stage?stage.label:label);
  const {facts:presentation,id:groupId}=self.rowPresentations.get(pr,(rowContext?.context??self.context)?.startsWith('tasks:')?3:Infinity,ghost,labelsFor,stage?.label.name);
  const {labels,labelNames}=presentation;
  const text = (kind, value, probe) => div().id(groupId(kind, probe)).min_w(0).h(18)
    .overflow_hidden().whitespace_nowrap().child(value);
  const byline = self.pullLine(t, `${prefix}pr-byline-${rowId}`, [
    {kind:'number', measureKey:presentation.number, tooltip:presentation.number, render:(_short, probe) => text('number', presentation.number, probe)},
    ...(pr.login ? [{kind:'author', measureKey:pr.login, tooltip:pr.login, render:(_short, probe) => text('author', pr.login, probe)}] : []),
    ...(pr.when ? [{kind:'time', measureKey:pr.when, compactKey:pr.compactWhen, compact:true, tooltip:pr.when, info:presentation.timeInfo, render:(short, probe) => text('time', short ? pr.compactWhen : pr.when, probe)}] : []),
  ], ['author'],rowContext);
  const meta = self.pullLine(t, `${prefix}pr-meta-${rowId}`, [
    ...(pr.tasks ? [{kind:'tasks', measureKey:pr.tasks.label, compactKey:presentation.taskFraction, compact:true, tooltip:pr.tasks.label, render:(short, probe) => h_flex().id(groupId('tasks', probe)).min_w(0).h(18).gap(4).items_center()
      .child((probe ? div().size(U.tinyIcon) : self.taskIcon(t, pr.tasks)).id(groupId('task-icon', probe)).flex_none().relative().top(1))
      .child(div().flex_none().whitespace_nowrap().child(short ? presentation.taskFraction : pr.tasks.label))}] : []),
    ...(pr.checks ? [{kind:'checks', measureKey:pr.checks.label, tooltip:pr.checks.label, info:presentation.checkInfo, render:(_short, probe) => {
      const color = pr.checks.state === 'success' ? t.ansi2 : pr.checks.state === 'failure' ? t.ansi1 : t.ansi3;
      const icon = pr.checks.state === 'success' ? svg('mods/custom-workspace-chrome/check.svg').size(U.tinyIcon).text_color(color)
        : pr.checks.state === 'failure' ? svg('mods/custom-workspace-chrome/x.svg').size(U.tinyIcon).text_color(color)
        : div().size(8).rounded_full().bg(color);
      return h_flex().id(groupId('checks', probe)).h(18).gap(4).items_center()
        .child(div().id(groupId('check-icon', probe)).size(U.tinyIcon).flex_none().relative().top(1).flex().items_center().justify_center().child(icon.flex_none()))
        .child(div().flex_none().whitespace_nowrap().underline().child(pr.checks.label));
    }}] : []),
    ...(pr.review ? [{kind:'review', measureKey:`${pr.review}\0${self.stageBoxWidth()}`,  scopedTooltip:true, render:(_short, probe) => self.verdictChip(t,pr,groupId('review',probe),presentation.review,!ghost&&!probe,probe,rowContext)}] : []),
    ...(labels.length ? [{kind:'labels', trailing:true, scopedTooltip:Boolean(stage), tooltip:labelNames, omitted:presentation.omittedLabels, measureKey:`${presentation.labelKey}\0${self.stageBoxWidth()}`,  render:(_short, probe, tooltip) => h_flex().id(groupId('labels', probe)).min_w(0).pr(stage?STAGE_TRAILING_PADDING:TRAILING.slot/2).gap(4).items_center().justify_end().overflow_hidden()
      .children(labels.map((label,index)=>label.stage?self.stageChip(t,pr,!ghost&&!probe,probe,stage):self.labelPill(t,label,`${groupId('label',probe)}-${index}`)
        .when(Boolean(stage&&!probe&&tooltip),el=>el.tooltip(stage.round>99?`${stage.label.name}\n${tooltip}`:tooltip))))}] : []),
  ], ['review', 'labels'],rowContext);
  // Targets end on the shared rail; half-slot label-group padding puts
  // unmanaged label edge on its icon centre. Stages use the local half-gap.
  return h_flex().id(`${prefix}pr-${rowId}`).relative().w_full().h(74).flex_none().pl(8).pr(trailingInset(U.insetControl,LIST_INSET)).py(6).gap(U.gap).items_start().rounded(U.radius)
    .when(!ghost, el => el.cursor_pointer().role('button').accessibility_label(presentation.accessibility)
      .hover(s => s.bg(t.hover)).on_click(event => self.openPull(pr,event))
      .on_mouse_down('right', (event, cx) => { cx.stop_propagation(); self.showPullMenu(pr, cx, event, rowContext); })
      .when(!pr.key, el=>el.on_size_change(size => self.pinMotion?.measureRow(pr.number,size,settings().zoom))
        .on_mouse_move(event => self.pinMotion?.rowPointer(pr.number,event))))
    .child(div().id(`${prefix}pr-state-slot-${rowId}`).w(U.icon).h(20).flex_none().flex().items_center().child(self.pullIcon(t, pr)))
    .child(v_flex().flex_1().min_w(0).gap(3)
      .child(h_flex().id(`${prefix}pr-title-line-${rowId}`).w_full().min_w(0).h(20).flex_none().gap(4).items_center().line_height('20px')
        .child(div().id(`${prefix}pr-title-${rowId}`).flex_1().min_w(0).h(20).truncate().text_size(U.font).font_semibold().text_color(t.foreground).tooltip(pr.title).child(pr.title)))
      .child(byline.line).child(meta.line))
    .when(Boolean(byline.probes),el=>el.child(byline.probes))
    .when(Boolean(meta.probes),el=>el.child(meta.probes));
}

export function swapOverlay(self,t, swap) {
  return div().id(`pin-swap-${swap.id}`).absolute().inset_0().overflow_hidden()
    .on_mouse_down('left', (_e,cx) => cx.stop_propagation()).on_click((_e,cx) => cx.stop_propagation())
    .on_scroll_wheel((_e,cx) => { self.pinMotion.cancel(); cx.notify(); cx.stop_propagation(); })
    .on_size_change((_size,cx) => self.pinMotion.arm(swap,cx))
    .children([...swap.cards].reverse().map(card => div().id(`pin-swap-${swap.id}-${card.pr.number}`).absolute().left(LIST_INSET).right(LIST_INSET)
      .top(swap.phase === 'moving' ? card.to : card.from)
      .transition('top',{duration:PIN_SWAP_MS,easing:'ease-in-out'})
      .bg(t.background).rounded(U.radius).shadow_sm().child(self.pullRow(t,card.pr,true))));
}
