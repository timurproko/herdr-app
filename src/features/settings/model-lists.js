// One Settings subpage. Keep all page work behind entry, never a render hook.
import { div, svg } from 'gpui-kit';
import { h_flex, v_flex } from 'gpui-base';
import { U, description, button, control, slot, dialogScrollBody, tag } from './ui.js';
import { KIT, settingsCardInset, actionButton, countLabel } from './settings-kit.js';
import { M, editorActionButton } from './modal-layout.js';
import { programIcon } from './program-icon.js';
import { PLUGINS, pluginEnabled } from './plugins.js';
import { reorder, insertionSlot } from './reorder.js';
import { line, text, icon, select, accounts, keyboardAction, editor, editRow, open, dismiss } from './model-editors.js';

const coordinatorNotices=d=>d ? [d.warning,d.discovery,d.omitted,d.effortReason,...d.skipped,d.next].filter(Boolean) : [];

export function openModels(view,cx,plugin,def,installed) {
  if (view.pluginClosed || view.section!==def.section || !pluginEnabled(plugin)) return;
  const machine = view.settingsMachine ?? null;
  const current = () => view.modelPage === page && !view.pluginClosed && view.section === def.section &&
    (view.settingsMachine ?? null) === machine && pluginEnabled(plugin);
  const page = view.modelPage = {view,def,machine,current,session:def.open(machine,current,installed),busy:false,start:{},
    scroll:view.settingsPageScroll?.newPage(),
    fieldFocus:{'model-login':cx.focus_handle(),'model-reason':cx.focus_handle(),'model-profile':cx.focus_handle()},
    menuFocus:cx.focus_handle(),pickerFocus:cx.focus_handle(),dialogFocus:cx.focus_handle(),gripFocus:cx.focus_handle(),
    switchMachine(next) { if (view.modelPage === page && (view.settingsMachine ?? null) !== machine) openModels(view,next,plugin,def,installed); },
    overlay(t){return editor(t,page);},
    cardSurface(t,surface){
      const {cards,session}=page, keys=session.cardOrder;
      const preview=cards.preview('model-card',t,{label:page.labels?.get(cards.view?.id)});
      return cards.surface(surface,{scrollOffset:()=>typeof page.scroll?.offset==='function'?page.scroll.offset()?.y??0:0,release:(_,cx)=>{
        const next=cards.dropOrder(keys,cx);
        if(next&&keys===session.cardOrder&&current()&&!page.busy&&!page.dialog)session.reorderCards(next);
      }}).when(!!preview,e=>e.child(preview));
    },
    leave(cx,proceed){
      if(!page.session.changes.length)return false;
      page.menu=null;page.dialog={kind:'leave',proceed};page.dialogFocus.focus();cx.notify();return true;
    },
    escape(cx){
      if(page.menu)page.menu=null;
      else if(page.dialog)dismiss(page,cx);
      else if(page.drag.current)page.drag.reset(cx);
      else if(page.cards.current)page.cards.cancel(cx);
      else return false;
      cx.notify();return true;
    },
    refresh(cx,manual=true){
      if(page.dialog||page.busy||!current())return;
      // Hold only confirmed notices (none on entry) until both reads settle.
      // A new refresh may supersede a slow profile check, even on this page.
      const refresh=page.refreshing={notices:page.refreshing?.notices??coordinatorNotices(page.session.content),remaining:2};
      const settle=()=>{if(--refresh.remaining===0&&page.refreshing===refresh)page.refreshing=null;};
      page.run(cx,()=>page.session.refresh(manual).finally(settle));
      // Do not hold editing or the page spinner on native CLI detection.
      cx.spawn(async cx=>{if(current()){await page.session.discover(manual).finally(settle);if(current())cx.notify();}});
    },
    run(cx,fn){
      if(!current()||page.busy)return;
      page.cards.reset();page.drag.reset();page.menu=null;page.busy=true;page.error=page.notice=null;
      cx.spawn(async cx=>{
        if(!current())return;
        try{page.notice=await fn();page.start={};}
        catch(e){
          const message=page.session.reconcile?'Settings may have changed. Refresh before editing again.':e.code?e.message:def.failed;
          if(page.session.content&&!page.session.reconcile&&e.code!=='unsupported')page.notice=message;
          else page.error=message;
        }
        if(current()){page.busy=false;if(page.notice||page.error)page.scroll?.scroll_to_item(0);cx.notify();}
      });
      cx.notify();
    }};
  page.cards=reorder(page,'list',{key:'cards',platform:view.modelPlatform});
  page.drag=reorder(page,'list',{cancel:'reset',platform:view.modelPlatform});
  page.refresh(cx,false);
}

const card = t => v_flex().w_full().flex_none().gap(U.gap).p(settingsCardInset()).rounded(8).border_1().border_color(t.border);
const heading = (t,str) => line().child(text(t,str).flex_1().font_semibold().text_size(16).accessibility_label(str));
const small = (t,id,label,fn,enabled=true) => button(t,id,label,fn,{enabled}).h(KIT.actionHeight).text_size(U.meta).px(KIT.compactPadding);
const quiet = (t,id,label,fn,enabled=true) => small(t,id,label,fn,enabled).border_0().bg('#00000000');
const textCell = (t,id,label) => text(t,label).id(id).px(0).justify_start();
const batch=16, visibleRules=2;
// Align from the right: Default effort / Add model / grip sit above Effort / Floor / grip.
const columnGap=U.gap, actionInset=U.insetControl+columnGap;
const accountWidth=156, effortWidth=98, addWidth=92;
const profileWidth=addWidth+actionInset;
const columns=()=>line().gap(columnGap);
const accountColumn=(cell,narrow)=>narrow?cell.flex_1():cell.w(accountWidth).flex_none();
const effortColumn=cell=>cell.w(effortWidth).flex_none();
const floorCell=label=>h_flex().w(addWidth).flex_none().justify_end().child(label);
function coordinator(t,p) {
  const s=p.session,d=s.content, pref=s.launch?.preferred, pin=pref?.harness===p.def.accountAgent;
  const fields=[
    select(t,p,'model-primary',d.fields[0][0],[],null,null,{compact:true,caption:d.fields[0][1],
      onPick:cx=>open(p,cx,'add',{coordinator:true})}),
    select(t,p,'model-login','Account',accounts(s),pref?.accountRef,v=>s.setLaunch({preferred:{...pref,accountRef:v}}),{compact:true,disabled:!pin,caption:d.fields[1][1]}),
    select(t,p,'model-reason','Effort',s.efforts(pref?.harness,true,pref),s.launch?.effort,v=>s.setLaunch({effort:v}),{compact:true,disabled:!s.launch,caption:d.fields[2][1]}),
    select(t,p,'model-profile','Profile',s.profiles??[],pref?.harness,v=>s.setProfile(v),{
      compact:true,disabled:!pref||pref==='auto'||s.discovering,caption:d.fields[3][1],
      optionIcon:(option=d.profile)=>option ? programIcon(option[2]??{icon:'icons/shell.svg',tint:true},t.foreground) : null,
    }),
  ].map((item,i)=>v_flex().min_w(0).gap(U.descriptionGap)
    .when(i===0,e=>e.flex_1())
    .when(i===1,e=>accountColumn(e,p.narrow))
    .when(i===2,e=>p.narrow?e.flex_1():effortColumn(e))
    .when(i===3,e=>p.narrow?e.flex_1():e.w(profileWidth).flex_none())
    .child(description(t,d.fields[i][0])).child(item));
  return card(t).id('model-coordinator')
    .when(p.narrow,e=>e.child(columns().child(fields[0])))
    .child(columns().when(!p.narrow,e=>e.child(fields[0]))
      .child(fields[1]).child(fields[2]).when(!p.narrow,e=>e.child(fields[3])))
    .when(p.narrow,e=>e.child(columns().child(fields[3])));
}

function destination(element,p,gi,i,t,empty=false){
  const {drag,session:s}=p, slot=e=>empty?0:insertionSlot(e,i,'y');
  const active=drag.active && drag.target?.gi===gi && drag.target?.i===i;
  return element.relative().when(active,e=>e.child(drag.marker(`model-drop-${gi}-${i}`,t.accent,{edge:drag.target.slot===i?'before':'after'})))
    .on_mouse_move((e,cx)=>{if(drag.current)drag.over(e,{gi,i,slot:slot(e)},cx);})
    .on_mouse_up('left',(e,cx)=>{
      if(!drag.current)return;
      const drop=drag.take(drag.current.id,cx);
      if(!p.current()||p.busy||drop?.kind!=='drop')return;
      if(drop.meta.pool)editRow(p,cx,gi,-1,s.workerModel(drop.meta.pool),slot(e));
      else p.notice=s.move(drop.meta.gi,drop.meta.i,gi,slot(e),!!e.modifiers?.alt);
      cx.stop_propagation();cx.notify();
    });
}
function worker(t,p,g,gi,i) {
  const [,login,effort,floor]=g.rows[i], profile=g.list.profiles[i], s=p.session, id=`model-${gi}-${i}`, drag=p.drag;
  const {caption:model,provider}=s.modelLabel(profile);
  const account=profile.harness===p.def.accountAgent?login:p.accountLabels?.get(provider)??login;
  const replace=drag.click((_e,cx)=>{
    if(!p.dialog&&s.content.groups[gi]===g)open(p,cx,'add',{gi,i,replace:profile});
  });
  const edit=drag.click((_e,cx)=>editRow(p,cx,gi,i,profile));
  const move=drag.click((_e,cx)=>open(p,cx,'move',{from:gi,i,gi:g.moveTarget}));
  const grip=icon(t,id+'-move','grip','Move or copy',move,!p.busy).tab_index(p.busy?-1:0)
    .when(!p.busy,e=>drag.cursor(e))
    .when(p.moved===id,e=>e.track_focus(p.gripFocus))
    .on_mouse_down('left',(e,cx)=>{if(!p.busy)drag.begin(id,e,cx,{meta:{gi,i}});cx.stop_propagation();})
    .on_key_down((e,cx)=>{
      if(!p.current()||p.busy)return;
      if(e.key==='enter'||e.key==='space')move(e,cx);
      else if(e.modifiers?.alt&&['up','down'].includes(e.key)){
        const to=i+(e.key==='up'?-1:1);
        if(to>=0&&to<g.rows.length){s.move(gi,i,gi,to>i?i+2:i-1);p.start[gi]=Math.floor(to/batch)*batch;p.moved=`model-${gi}-${to}`;p.gripFocus.focus();}
      }else return;
      cx.stop_propagation();cx.notify();
    });
  const chip=control(t,h_flex()).flex_1().min_w(0).overflow_hidden().h(KIT.actionHeight).items_center()
    .child(keyboardAction(quiet(t,id+'-model',text(t,model).flex_1(),replace,!p.busy),t,replace).min_w(0).justify_start().flex_1().tooltip(model).accessibility_label(`Replace ${model}`))
    .child(icon(t,id+'-remove','close','Remove model',(_e,cx)=>{if(!p.busy&&p.current()&&s.content.groups[gi]===g){s.edit(gi,i,null);cx.notify();}},!p.busy));
  const tools=[accountColumn(textCell(t,id+'-login',account).tooltip(account),p.narrow),
    effortColumn(div()).child(select(t,p,id+'-effort','Effort',s.efforts(profile.harness),profile.effort,v=>s.edit(gi,i,{...profile,effort:v}),{compact:true,caption:effort})),
    floorCell(text(t,floor)).id(id+'-floor').tooltip('Quota floor')];
  const pencil=keyboardAction(icon(t,id+'-edit','pencil','Edit model',edit,!p.busy),t,edit);
  const row=columns().h(p.narrow?KIT.actionHeight:U.field).child(chip).child(pencil);
  if(!p.narrow)row.children(tools);
  row.child(grip);
  const block=p.narrow?v_flex().w_full().py(4).gap(columnGap).child(row).child(columns().pr(actionInset).children(tools)):row;
  // A press in a row stays in the row.
  block.on_mouse_down('left',(_e,cx)=>cx.stop_propagation());
  return destination(drag.item(block.id(id),id),p,gi,i,t);
}
const cardBody=t=>v_flex().w_full().border_t(1).border_color(t.border).pt(U.descriptionGap);
function groupHeader(t,key,label,controls,{hint,edit,count}={}){
  const level=({normal:2,hard:3,simple:1})[key];
  const unused=key==='unused';
  const asset=unused?'custom-workspace-chrome/archive':key==='on-demand'?'custom-settings/pointer':'custom-workspace-chrome/star-filled';
  const mark=level?h_flex().gap(2).items_end().children([1,2,3].map(n=>div().w(3).h(1+n*4).rounded(1).bg(n>level?t.border:[null,t.done,t.accent,t.ansi3][level])))
    :svg(`mods/${asset}.svg`).size(U.smallIcon).text_color(unused?t.muted:t.ansi5);
  const title=h_flex().flex_1().min_w(72).items_center().gap(U.descriptionGap)
    .child(text(t,label).font_semibold().flex_shrink(1).when(!!hint,e=>e.tooltip(hint)))
    .when(!!edit,e=>e.child(edit))
    .when(count!=null,e=>e.child(countLabel(t,`${count} ${count===1?'model':'models'}`).flex_none()));
  return line().flex_wrap().justify_end()
    .child(h_flex().flex_1().min_w(72+U.smallIcon+columnGap).items_center().gap(columnGap)
      .child(slot(mark,U.smallIcon)).child(title))
    .child(controls);
}
const grip=(t,p,key)=>p.cards.cardGrip(t,`model-grip-${key}`,p.labels.get(key),svg('mods/custom-settings/grip.svg'),p.hovered===key,!p.busy).size(U.insetControl);
function group(t,p,g,gi,key) {
  const s=p.session,start=g.rows.length>(p.start[gi]??0)?p.start[gi]??0:0;
  const add=(_e,cx)=>open(p,cx,'add',{gi});
  // Keep the four levels, first rules and at most one extra rule mounted.
  const extra=g.number>visibleRules, expanded=p.openRule===g.number;
  // Wrap the controls together rather than stranding the grip on its own line.
  const controls=h_flex().items_center().gap(columnGap).flex_none();
  if(extra&&!expanded)return card(t).id(`model-group-${gi}`).child(groupHeader(t,key,g.collapsedLabel,
    controls.child(quiet(t,`rule-show-${gi}`,`Show models (${g.rows.length}) ›`,(_e,cx)=>{p.openRule=g.number;cx.notify();},!p.busy))
      .child(grip(t,p,key)),{hint:g.when||g.collapsedLabel}));
  controls.when(extra,e=>e.child(quiet(t,`rule-hide-${gi}`,'Hide',(_e,cx)=>{p.openRule=null;cx.notify();},!p.busy)))
    .when(!p.narrow,e=>e.child(description(t,'Default effort')))
    .child(effortColumn(div()).on_mouse_down('left',(_e,cx)=>cx.stop_propagation()).child(select(t,p,`group-${gi}-effort`,'Default effort',s.efforts(),g.list?.effort,v=>s.effort(gi,v),{disabled:!g.list,compact:true,caption:g.effort})))
    .child(keyboardAction(small(t,`group-${gi}-add`,'+ Add model',add,!p.busy).w(addWidth),t,add))
    .child(grip(t,p,key));
  const edit=g.number&&icon(t,`rule-${gi}`,'pencil','Edit rule',(_e,cx)=>open(p,cx,'rule',{number:g.number,value:g.when}),!p.busy);
  const el=card(t).id(`model-group-${gi}`).child(groupHeader(t,key,g.label,controls,{hint:g.when||g.label,edit}));
  if(!g.rows.length){
    if(g.empty)el.child(quiet(t,`group-${gi}-empty`,g.empty,add,!p.busy).w_full().text_color(t.muted));
    return destination(el,p,gi,0,t,true);
  }
  // Compact controls are centered in a taller hit row. Count its top inset once.
  const table=cardBody(t).gap(Math.max(0,U.descriptionGap-(U.field-KIT.actionHeight)/2));
  if(!p.narrow){
    const [model,account,effort,floor]=s.content.columns.map(label=>text(t,label).text_color(t.muted));
    table.child(columns().child(model.flex_1()).child(div().size(U.insetControl).flex_none())
      .child(accountColumn(account,false)).child(effortColumn(effort)).child(floorCell(floor))
      .child(div().size(U.insetControl).flex_none()));
  }
  el.child(table.child(v_flex().w_full().children(g.rows.slice(start,start+batch).map((_,i)=>worker(t,p,g,gi,i+start)))));
  const move=delta=>(_e,cx)=>{p.start[gi]=start+delta;cx.notify();};
  if(g.rows.length>batch)el.child(line().child(actionButton(t,`prev-${gi}`,'Previous',move(-batch),{enabled:!p.busy&&start>0}))
    .child(description(t,`${start+1}–${Math.min(start+batch,g.rows.length)} / ${g.rows.length}`))
    .child(actionButton(t,`next-${gi}`,'Next',move(batch),{enabled:!p.busy&&start+batch<g.rows.length})));
  if(g.hint)el.child(description(t,g.hint));
  return el;
}
function unused(t,p,d){
  const s=p.session, start=(p.pool??0)<d.unused.length?p.pool??0:0;
  const chip=(m,i)=>{
    const id=`unused-${i}`, {brand,short,caption}=s.modelLabel(m);
    const add=p.drag.click((_e,cx)=>editRow(p,cx,d.normal,-1,s.workerModel(m),null,true));
    const content=h_flex().min_w(0).items_center().gap(U.descriptionGap)
      .when(!!brand,e=>e.child(text(t,brand).text_color(t.muted)))
      .child(text(t,short));
    const pill=tag(t,id,caption,{content}).max_w_full().rounded(U.control).role('button').accessibility_label(caption)
      .on_click(add).on_mouse_down('left',(e,cx)=>{
        if(p.current()&&!p.busy)p.drag.begin(id,e,cx,{meta:{pool:m}});
        cx.stop_propagation();
      });
    if(p.busy)return pill.disabled(true).opacity(0.4);
    return p.drag.cursor(p.drag.item(keyboardAction(pill,t,add),id,{hover:e=>e.bg(t.selected),tooltip:caption}));
  };
  return card(t).id('model-unused')
      .child(groupHeader(t,'unused','Not in use',grip(t,p,'unused'),{count:d.columns?d.unused.length:null}))
      .child(cardBody(t).gap(U.descriptionGap)
      .child(description(t,'Drag a model to a list or select it to choose where it goes.'))
      .child(line().flex_wrap().children(d.unused.slice(start,start+batch).map(chip))))
      .when(d.unused.length>batch,e=>e.child(small(t,'model-more-unused','Next models',(_e,cx)=>{
        p.pool=start+batch<d.unused.length?start+batch:0;cx.notify();
      },!p.busy)));
}

// Only the outer blocks move. Row actions always receive the original group index.
function workerCards(t,p,d){
  const keys=p.session.cardOrder, blocks=new Map();
  p.accountLabels=PLUGINS.find(plugin=>plugin.modelAccountLabels&&pluginEnabled(plugin))?.modelAccountLabels(p.machine);
  p.labels=new Map([['unused','Not in use']]);
  d.groups.forEach((g,i)=>{
    const key=g.key||'normal';
    p.labels.set(key,g.label);
    blocks.set(key,v_flex().w_full().flex_none().child(group(t,p,g,i,key)));
  });
  blocks.set('unused',v_flex().w_full().flex_none().child(unused(t,p,d)));
  return keys.map(key=>p.cards.card(blocks.get(key).id(`model-card-${key}`),key,keys,t,{
    id:'model-card',scale:p.zoom,canDrop:p.session.canDropCards,canStart:()=>p.current()&&!p.busy&&!p.dialog&&!p.drag.current&&keys===p.session.cardOrder
  }).on_hover((over,cx)=>{
    const next=over?key:p.hovered===key?null:p.hovered;
    if(p.hovered!==next){p.hovered=next;cx.notify();}
  }));
}
export function modelLists(view,t,cx) {
  const page=view.modelPage,s=page.session,d=s.content??s.pending;
  // Pending controls capture an inert view, not the live one that will become
  // editable after the read. Even a delayed event can't target fresh rows.
  const p=s.content?page:{...page,busy:true,current:()=>false,
    session:{content:d,cardOrder:s.cardOrder,accounts:[],efforts:()=>[],modelLabel:s.modelLabel}};
  const stack=dialogScrollBody(v_flex(),{trailingInset:M.bodyInset}).w_full().pl(M.bodyInset).py(12);
  if(p.error)return stack.child(description(t,p.error));
  const notices=page.refreshing?.notices??coordinatorNotices(s.content);
  stack.child(view.heading(t,p.def.title??p.def.label));
  stack.gap(U.gutter)
    .on_size_change(({width},cx)=>{const narrow=width/(page.zoom??1)<660;if(page.current()&&narrow!==!!page.narrow){page.narrow=narrow;cx.notify();}})
    .child(heading(t,d.heading))
    .child(coordinator(t,p))
    .children([...new Set(p.notice?[p.notice,...notices]:notices)].map(message=>description(t,message).w_full().text_color(t.blocked)))
    .child(heading(t,d.workers))
    .children(workerCards(t,p,d))
    .child(line().flex_none().child(quiet(t,'model-reset','Reset to starting levels',(_e,cx)=>open(p,cx,'reset'),!p.busy)));
  return p.drag.surface(stack,{release:(_,cx)=>p.drag.reset(cx)});
}

export function modelActions(view,t) {
  const p=view.modelPage,s=p.session,enabled=!p.busy&&!p.error&&!s.reconcile&&!p.dialog;
  return line().h(U.field).child(description(t,s.invalid??p.notice??'Next start and new work only').flex_1().min_w(0))
    .child(editorActionButton(button(t,'models-discard','Discard',(_e,cx)=>{
      if(!p.current()||p.busy)return;s.discard();p.notice=null;p.start={};cx.notify();
    },{enabled})))
    .child(editorActionButton(button(t,'models-apply','Apply',(_e,cx)=>{
      if(!enabled||!p.current()||s.invalid||!s.changes.length)return;
      p.run(cx,()=>s.publish());
    },{enabled:enabled&&!s.invalid,primary:true})));
}
