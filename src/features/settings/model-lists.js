// One Settings subpage. Keep all page work behind entry, never a render hook.
import { div, svg } from 'gpui-kit';
import { h_flex, v_flex } from 'gpui-base';
import { U, description, button, dialogScrollBody, tag } from './ui.js';
import { settingsCardInset, actionButton } from './settings-kit.js';
import { editorActionButton } from './modal-layout.js';
import { pluginEnabled } from './plugins.js';
import { reorder, insertionSlot } from './reorder.js';
import { line, text, icon, select, choices, accounts, editor, editRow, open, dismiss } from './model-editors.js';

export function openModels(view,cx,plugin,def) {
  if (view.pluginClosed || !pluginEnabled(plugin)) return;
  view.pluginTextPage = {plugin:plugin.id,key:def.key};
  const machine = view.settingsMachine ?? null;
  const current = () => view.modelPage === page && !view.pluginClosed && view.section === 'plugins' &&
    (view.settingsMachine ?? null) === machine && pluginEnabled(plugin);
  const page = view.modelPage = {view,def,machine,current,session:def.open(machine,current),busy:false,start:{},
    scroll:view.settingsPageScroll?.newPage(),
    menuFocus:cx.focus_handle(),dialogFocus:cx.focus_handle(),gripFocus:cx.focus_handle(),
    switchMachine(next) { if (view.modelPage === page && (view.settingsMachine ?? null) !== machine) openModels(view,next,plugin,def); },
    overlay(t){return editor(t,page);},
    leave(cx,proceed){
      if(!page.session.changes.length)return false;
      page.menu=null;page.dialog={kind:'leave',proceed};page.dialogFocus.focus();cx.notify();return true;
    },
    escape(cx){
      if(page.menu)page.menu=null;
      else if(page.dialog)dismiss(page,cx);
      else if(page.drag.current)page.drag.reset(cx);
      else return false;
      cx.notify();return true;
    },
    refresh(cx){if(!page.dialog)page.run(cx,()=>page.session.refresh());},
    run(cx,fn){
      if(!current()||page.busy)return;
      page.drag.reset();page.menu=null;page.busy=true;page.error=page.notice=null;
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
  page.drag=reorder(page,'list',{cancel:'reset',platform:view.modelPlatform});
  page.refresh(cx);
}

const card = t => v_flex().w_full().flex_none().gap(U.gap).p(settingsCardInset()).rounded(8).border_1().border_color(t.border);
const heading = (t,str) => text(t,str).flex_1().font_semibold().text_size(16);
const small = (t,id,label,fn) => button(t,id,label,fn).h(24).text_size(U.meta).px(6);
const quiet = (t,id,label,fn) => small(t,id,label,fn).border_0().bg('#00000000');
const batch=16, visibleRules=2;
function coordinator(t,p) {
  const s=p.session,d=s.content, pref=s.launch?.preferred, pin=pref?.harness===p.def.accountAgent;
  const options=[['legacy','Profile settings'],['auto','Auto · use fallback order'],...choices(s)];
  const fields=[
    select(t,p,'model-primary',d.fields[0][0],options,!pref?'legacy':pref==='auto'?'auto':String(s.coordinatorModels.findIndex(m=>s.model(m)===s.model(pref))),v=>{
      s.setLaunch(v==='legacy'?null:{preferred:v==='auto'?'auto':{...s.coordinatorModels[v]}});
    },{caption:d.fields[0][1]}),
    select(t,p,'model-login','Account',accounts(s),pref?.accountRef,v=>s.setLaunch({preferred:{...pref,accountRef:v}}),{disabled:!pin,caption:d.fields[1][1]}),
    select(t,p,'model-reason','Effort',s.efforts(pref?.harness),s.launch?.effort,v=>s.setLaunch({effort:v}),{disabled:!s.launch,caption:d.fields[2][1]}),
  ].map((item,i)=>v_flex().min_w(0).gap(4).when(p.narrow||i===0,e=>e.flex_1()).when(!p.narrow&&i>0,e=>e.w(i===1?168:140))
    .child(description(t,d.fields[i][0])).child(item));
  return card(t).when(!!p.notice,e=>e.child(description(t,p.notice).text_color(t.blocked)))
    .child(line().child(svg('mods/custom-settings/agent.svg').size(16).text_color(t.accent)).child(heading(t,d.heading))
    .when(!p.narrow,e=>e.child(tag(t,'model-next','Next start')))
    .child(quiet(t,'model-help','How it works ›',(_e,cx)=>open(p,cx,'help'))))
    .child(line().when(d.live,e=>e.child(div().size(U.statusSize).rounded_full().bg(t.done))).child(description(t,d.current).flex_1().min_w(0)))
    .when(p.narrow,e=>e.child(line().child(fields[0])))
    .child(line().children(p.narrow?fields.slice(1):fields))
    .when(!!d.warning,e=>e.child(description(t,d.warning).text_color(t.blocked)))
    .child(line().border_t(1).border_color(t.border).pt(6).child(text(t,d.order).font_semibold().flex_1())
      .child(quiet(t,'model-order','Edit order ›',(_e,cx)=>open(p,cx,'order',{rows:[...(s.launch?.backups??[])]})).text_color(t.accent)))
    .when(d.backups.length>0,e=>e.child(description(t,d.backups.join(' → '))))
    .children(d.skipped.map(reason=>description(t,reason).text_color(t.blocked))).child(description(t,d.next));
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
function worker(t,p,g,gi,i,cx) {
  const r=g.rows[i], profile=g.list.profiles[i], s=p.session, id=`model-${gi}-${i}`, drag=p.drag;
  const edit=drag.guard((_e,cx)=>editRow(p,cx,gi,i,profile));
  const move=drag.guard((_e,cx)=>open(p,cx,'move',{from:gi,i,gi:gi?0:1}));
  const grip=drag.cursor(icon(t,id+'-move','grip','Move or copy',move).tab_index(0)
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
    }));
  const chip=h_flex().flex_1().min_w(0).h(24).rounded(U.radius).border_1().border_color(t.border).bg(t.surface).items_center()
    .child(quiet(t,id+'-edit',text(t,s.display(r[1])),edit).flex_1().min_w(0).tooltip(r[1])
      .on_mouse_down('left',(e,cx)=>{if(!p.busy)drag.begin(id,e,cx,{meta:{gi,i}});cx.stop_propagation();}))
    .child(icon(t,id+'-remove','close','Remove model',(_e,cx)=>{if(!p.busy){s.edit(gi,i,null);cx.notify();}}));
  const state=g.effective.states[i];
  const color=state.bad||state.low?t.blocked:state.known?t.done:t.muted;
  const status=h_flex().w(87).items_center().justify_end().gap(4).tooltip(r[6])
    .when(state.next&&state.known,e=>e.child(div().size(6).rounded_full().bg(color)))
    .when(!state.next&&state.known&&!state.low,e=>e.child(div().w(27).h(4).rounded(2).bg(t.border).child(div().h(4).rounded(2).w(r[6]).bg(color))))
    .child(text(t,`${state.next?'Next · ':''}${r[6]}`).text_size(11).text_color(color));
  const tools=[quiet(t,id+'-login',text(t,r[3]),edit).tooltip(r[3]).when(p.narrow,e=>e.flex_1()).when(!p.narrow,e=>e.w(110)),
    quiet(t,id+'-floor',r[4],edit).w(42).tooltip('Quota floor'),
    div().w(92).child(select(t,p,id+'-effort','Effort',s.efforts(profile.harness),profile.effort,v=>s.edit(gi,i,{...profile,effort:v}),{compact:true,caption:r[5]}))];
  const row=line().gap(5).h(U.field).child(grip).child(text(t,r[0]).w(16)).child(chip);
  if(!p.narrow)row.child(text(t,r[2]).w(46).text_color(t.muted)).children(tools);
  row.child(status);
  const block=p.narrow?v_flex().py(4).child(row).child(line().pl(30).children(tools)):row;
  return destination(drag.item(block.id(id),id),p,gi,i,t);
}
function group(t,p,g,gi,cx) {
  const s=p.session,start=g.rows.length>(p.start[gi]??0)?p.start[gi]??0:0;
  const add=(_e,cx)=>open(p,cx,'add',{gi});
  // Keep the four levels, first rules and at most one extra rule mounted.
  // Each collapsed rule stays a direct scroll child for Jump to.
  const extra=g.number>visibleRules, expanded=p.openRule===g.number;
  if(extra&&!expanded)return card(t).id(`model-group-${gi}`).child(line()
    .child(text(t,`Rule ${g.number} · ${g.label}`).font_semibold().flex_1().tooltip(g.when))
    .child(quiet(t,`rule-show-${gi}`,`Show models (${g.rows.length}) ›`,(_e,cx)=>{p.openRule=g.number;cx.notify();})));
  const level=({'':2,hard:3,simple:1})[g.key];
  const el=card(t).id(`model-group-${gi}`).child(line().flex_wrap()
    .when(!!level,e=>e.child(h_flex().gap(2).items_end().children([1,2,3].map(n=>div().w(3).h(1+n*4).rounded(1).bg(n>level?t.border:[null,t.done,t.accent,t.ansi3][level])))))
    .when(!level,e=>e.child(text(t,g.number?'✦':'☝').text_color(t.ansi5)))
    .child(text(t,g.label).font_semibold().tooltip(g.when??g.label))
    .when(extra,e=>e.child(quiet(t,`rule-hide-${gi}`,'Hide',(_e,cx)=>{p.openRule=null;cx.notify();})))
    .when(!!g.number,e=>e.child(icon(t,`rule-${gi}`,'pencil','Edit rule',(_e,cx)=>open(p,cx,'rule',{number:g.number,value:g.when}))))
    .child(description(t,p.narrow?'':g.detail).flex_1().min_w(0).truncate())
    .when(!p.narrow,e=>e.child(description(t,'Default effort')))
    .child(div().w(98).child(select(t,p,`group-${gi}-effort`,'Default effort',s.efforts(),g.list?.effort,v=>s.effort(gi,v),{disabled:!g.list,compact:true,caption:g.effort})))
    .child(quiet(t,`group-${gi}-add`,'+ Add model',add)));
  if(!g.rows.length)return el.child(destination(quiet(t,`group-${gi}-empty`,g.empty,add).w_full().text_color(t.muted),p,gi,0,t,true));
  if(!p.narrow)el.child(line().gap(5).pl(29).border_t(1).border_color(t.border).pt(4).children([16,0,46,110,42,92,87].map((w,i)=>
    text(t,s.content.columns[i]).text_color(t.muted).when(!!w,e=>e.w(w)).when(!w,e=>e.flex_1()))));
  el.child(v_flex().w_full().children(g.rows.slice(start,start+batch).map((_,i)=>worker(t,p,g,gi,i+start,cx))));
  const move=delta=>(_e,cx)=>{p.start[gi]=start+delta;cx.notify();};
  if(g.rows.length>batch)el.child(line().child(actionButton(t,`prev-${gi}`,'Previous',move(-batch),{enabled:start>0}))
    .child(description(t,`${start+1}–${Math.min(start+batch,g.rows.length)} / ${g.rows.length}`))
    .child(actionButton(t,`next-${gi}`,'Next',move(batch),{enabled:start+batch<g.rows.length})));
  if(g.hint)el.child(description(t,g.hint));
  return el;
}
export function modelLists(view,t,cx) {
  const p=view.modelPage,s=p.session,d=s.content;
  const stack=dialogScrollBody(v_flex()).w_full().pl(16).py(12);
  if(p.error)return stack.child(description(t,p.error));
  stack.child(view.heading(t,p.def.title??p.def.label));
  if(!d)return stack.child(description(t,p.def.loading));
  const jump=[...d.groups.map(g=>g.label),'Not in use','Reset…'];
  stack.gap(12)
    .on_size_change(({width},cx)=>{const narrow=width/(p.zoom??1)<660;if(p.current()&&narrow!==!!p.narrow){p.narrow=narrow;cx.notify();}})
    .child(coordinator(t,p))
    .child(v_flex().gap(4).child(line().flex_wrap().child(heading(t,d.workers))
      .child(small(t,'model-accounts',`Accounts ${s.facts.catalog.accounts.length}`,(_e,cx)=>open(p,cx,'accounts')))
      .child(small(t,'model-scope',d.scopeLabel,(_e,cx)=>open(p,cx,'scope',{at:{...d.scope.at}})).max_w(190))
      .child(div().w(112).child(select(t,p,'model-jump','Jump to',jump.map((label,i)=>[String(i),label]),'',v=>{
        const rule=d.groups[v]?.number;if(rule>visibleRules)p.openRule=rule;
        p.scroll?.scroll_to_item(Number(v)+3);
      },{caption:'Jump to…'}))))
      .child(line().flex_wrap().child(description(t,d.hint).min_w(0).max_w_full()).child(quiet(t,'model-picking',p.def.pickingLabel+' ›',(_e,cx)=>open(p,cx,'picking')).text_color(t.accent))))
    .children(d.groups.map((g,i)=>group(t,p,g,i,cx)))
    .child(v_flex().gap(8).when(d.owner,e=>e.child(quiet(t,'model-new-rule','+ Add rule',(_e,cx)=>open(p,cx,'rule'))))
      .child(text(t,`Not in use · ${d.unused.length}`).font_semibold()).child(description(t,'Drag a model to a list or select it to choose where it goes.'))
      .child(line().flex_wrap().children(d.unused.slice(p.pool??0,(p.pool??0)+batch).map((m,i)=>{
        const id=`unused-${i}`;
        return small(t,id,s.model(m),p.drag.guard((_e,cx)=>editRow(p,cx,0,-1,s.workerModel(m),null,true)))
          .on_mouse_down('left',(e,cx)=>{p.drag.begin(id,e,cx,{meta:{pool:m}});cx.stop_propagation();});
      }))).when(d.unused.length>batch,e=>e.child(small(t,'model-more-unused','Next models',(_e,cx)=>{p.pool=(p.pool??0)+batch;if(p.pool>=d.unused.length)p.pool=0;cx.notify();})))
      .when(s.scopes.keys().next().value!==s.scope,e=>e.child(quiet(t,'model-remove-scope','Remove override',(_e,cx)=>open(p,cx,'removeScope')).text_color(t.blocked))))
    .child(line().flex_none().flex_wrap().child(quiet(t,'model-reset','Reset to starting levels',(_e,cx)=>open(p,cx,'reset')))
      .child(div().flex_1()).child(quiet(t,'model-original','Original setup',(_e,cx)=>{
        p.run(cx,async()=>{const lines=await s.original();if(p.current())p.dialog={kind:'original',lines};});
      })));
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
