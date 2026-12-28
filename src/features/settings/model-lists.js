// Ordered model lists use the same subpage, card insets and controls as other
// plugin settings. Data, choices and command lifetimes belong to the declaration.
import { div } from 'gpui-kit';
import { h_flex, v_flex } from 'gpui-base';
import { U, description, control } from './ui.js';
import { settingsCardInset, actionButton } from './settings-kit.js';
import { pluginEnabled } from './plugins.js';

export function openModels(view,cx,plugin,def) {
  if (view.pluginClosed || !pluginEnabled(plugin)) return;
  view.pluginTextPage = {plugin:plugin.id,key:def.key};
  const machine = view.settingsMachine ?? null;
  const current = () => view.modelPage === page && !view.pluginClosed && view.section === 'plugins' &&
    (view.settingsMachine ?? null) === machine && pluginEnabled(plugin);
  const page = view.modelPage = {def,machine,current,session:def.open(machine,current),busy:false,
    switchMachine(next) { if (view.modelPage === page && (view.settingsMachine ?? null) !== machine) openModels(view,next,plugin,def); },
    refresh(cx) {
      if (!current() || page.busy) return;
      page.busy = true; page.error = null;
      cx.spawn(async cx => {
        if (!current()) return;
        try { await page.session.refresh(); }
        catch (e) { page.error = e.code ? e.message : def.failed; }
        if (current()) { page.busy = false; cx.notify(); }
      });
      cx.notify();
    }};
  page.refresh(cx);
}

const line = () => h_flex().w_full().items_center().gap(U.gap);
const card = t => v_flex().w_full().gap(U.gap).p(settingsCardInset()).rounded(8).border_1().border_color(t.border);
const text = (t,str) => div().min_w(0).truncate().text_size(U.meta).text_color(t.foreground).child(str);
const heading = (t,str) => text(t,str).flex_1().font_semibold().text_size(16);
const batch = 16;
function rows(t,page,g,gi) {
  const start = page.start?.[gi] ?? 0;
  const cell = (r,i,w) => text(t,r[i]).tooltip(r[i]).when(!w,e=>e.flex_1()).when(!!w,e=>e.w(w).flex_none());
  const row = r => page.narrow ? v_flex().gap(4).py(4)
    .child(line().child(cell(r,0,20)).child(cell(r,1)).child(cell(r,6,78)))
    .child(line().pl(28).child(cell(r,3)).child(cell(r,4,50)).child(cell(r,5,80)))
    : line().h(U.field).children([20,0,46,118,42,90,78].map((w,i)=>cell(r,i,w)));
  const move = delta => (_e,cx) => { (page.start ??= {})[gi] = start + delta; cx.notify(); };
  return v_flex().w_full().when(!page.narrow,e=>e.child(row(page.session.content.columns).h(22).opacity(0.7)))
    .children(g.rows.slice(start,start+batch).map(row))
    .when(g.rows.length>batch,e=>e.child(line().child(actionButton(t,`prev-${gi}`,'Previous',move(-batch),{enabled:start>0}))
      .child(description(t,`${start+1}–${Math.min(start+batch,g.rows.length)} / ${g.rows.length}`))
      .child(actionButton(t,`next-${gi}`,'Next',move(batch),{enabled:start+batch<g.rows.length}))));
}
export function modelLists(view,t) {
  const p = view.modelPage, data = p.session.content;
  if (p.error || !data) return description(t,p.error || p.def.loading);
  const field = ([label,value]) => v_flex().flex_1().min_w(0).gap(4).child(description(t,label))
    .child(control(t,h_flex()).px(10).items_center().child(text(t,value).tooltip(value)));
  return v_flex().id('model-lists').w_full().gap(12).pr(16).on_size_change(({width},cx)=>{
    const narrow = width < 610;
    if(p.current() && narrow!==Boolean(p.narrow)){p.narrow=narrow;cx.notify();}
  }).child(card(t).child(heading(t,data.heading)).child(description(t,data.current))
    .child((p.narrow?v_flex():line()).gap(U.gap).children(data.fields.map(field)))
    .child(text(t,data.order).font_semibold()).when(data.backups.length>0,e=>e.child(description(t,data.backups.join(' → '))))
    .children(data.skipped.map(reason=>description(t,reason).text_color(t.blocked))).child(description(t,data.next)))
    .child(heading(t,data.workers)).child(description(t,data.hint))
    .when(data.scopes.length>1,e=>e.child(line().flex_wrap().children(data.scopes.map((label,i)=>
      actionButton(t,`scope-${i}`,label,(_e,cx)=>{p.start={};p.session.select(i);cx.notify();}).w_auto()))))
    .children(data.groups.map((g,i)=>card(t).child(line().child(text(t,g.label).font_semibold().flex_1().tooltip(g.when??g.label))
      .when(!!g.detail,e=>e.child(description(t,g.detail))).child(description(t,g.effort)))
      .child(g.rows.length?rows(t,p,g,i):description(t,g.empty))));
}
