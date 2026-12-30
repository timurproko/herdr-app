import { div } from 'gpui-kit';
import { h_flex, v_flex, InputState, Input, Scrollbar } from 'gpui-base';
import { U, description, button, iconButton, menuRow, dialogSurface, dialogHeader, dialogScrollFrame, dialogScrollBody, dialogScrollbar, searchField } from './ui.js';
import { actionInput, optionDropdown } from './settings-kit.js';
import { modalFooter } from './modal-layout.js';
import { pluginIsEnabled } from './plugins.js';

export const line = () => h_flex().w_full().items_center().gap(U.gap);
export const text = (t,str) => div().min_w(0).truncate().text_size(U.meta).text_color(t.foreground).child(str);
export const icon = (t,id,name,label,onClick,available=true) => iconButton(t,{id,icon:`mods/custom-settings/${name}.svg`,label,tooltip:label,onClick,available});
export const pairs = values => values.map(v=>[v,v]);
export const accounts = (s,auto=false) => [...(auto?[['','Auto']]:[]),...s.accounts.map(a=>[a.accountRef,a.label])];
const choices = s => s.coordinatorModels.map((p,i)=>[String(i),s.model(p)]);
export function select(t,p,id,label,options,value,apply,{compact=false,caption,disabled=false,onPick}={}) {
  const open=p.menu===id, modal=p.dialog;
  const live=()=>p.current() && modal===p.dialog && !p.busy;
  return optionDropdown(t,{id,label,options,value,open,compact,fit:true,caption,disabled:disabled||p.busy,focus:onPick?p.pickerFocus:p.menuFocus,
    onPick:onPick && (cx=>{if(live()&&!modal)onPick(cx);}),
    onOpen:(yes,cx)=>{if(!live())return;if(yes || p.menu===id)p.menu=yes?id:null;cx.notify();},
    onSelect:(v,cx)=>{if(live()&&p.menu===id){p.menu=null;apply(v,cx);cx.notify();}}});
}
export function open(p,cx,kind,values={}) {
  if(!p.current()||p.busy)return;
  p.menu=null;
  const d=p.dialog={kind,...values};
  if(['add','custom','edit','rule'].includes(kind)) {
    d.input=InputState.new({value:String(d.value??''),placeholder:kind==='add'?'Find a model, provider or agent':kind==='edit'?'No floor':''});
    d.input.on('change',(_e,cx)=>{if(p.current()&&p.dialog===d){d.error=null;d.limit=24;cx.notify();}});
  }
  p.dialogFocus.focus();cx.notify();
}
export function dismiss(p,cx) {
  p.menu=null;p.dialog=null;p.view.handle?.focus();cx?.notify();
}
export function editRow(p,cx,gi,i,row,pos,pool=false) {
  open(p,cx,'edit',{gi,i,row:{...row},pos,pool,value:row.floor});
}

// One local editor at a time; cancelling never mutates the selected list.
export function editor(t,p) {
  const d=p.dialog, s=p.session, data=s.content, def=p.def;
  const body=dialogScrollBody(v_flex()).w_full().flex_none().gap(10);
  const bodyId='model-editor-body';
  const actions=[];
  let title;
  const live=()=>p.current()&&p.dialog===d&&(!p.busy||d.kind==='leave');
  const action=(id,label,fn,primary=false,enabled=true)=>actions.push(button(t,`model-${id}`,label,(_e,cx)=>{
    if(!live()||!enabled)return;
    const error=fn(cx);
    if(error){d.error=error;cx.notify();}else if(p.dialog===d)dismiss(p,cx);
  },{primary,enabled:enabled&&(!p.busy||d.kind==='leave')}));
  const note=str=>body.child(description(t,str));
  const field=(id,label,options,value,apply,caption)=>body.child(v_flex().gap(4).child(description(t,label))
    .child(select(t,p,`model-${id}`,label,options,value,apply,{caption})));
  const input=label=>body.child(actionInput(t,{id:'model-input',label,widget:Input.new(d.input)}));
  const target=()=>field('target','Destination',data.groups.map((g,i)=>[String(i),g.label]),String(d.gi),v=>d.gi=Number(v));
  const confirm=(label,fn)=>action('save',label,fn,true);
  const pick=(id,label,fn)=>menuRow(t,{id,label,onClick:(_e,cx)=>{if(live())fn(cx);}});
  switch(d.kind){
    case 'leave':
      title='Discard changes?';note('Leaving drops the local draft. A write already sent to the machine cannot be cancelled.');
      confirm('Discard',cx=>{dismiss(p,cx);d.proceed(cx);});break;
    case 'reset':
      title='Reset to starting levels?';note('Reset the lists and rules in this scope to the opening snapshot. Other overrides and the coordinator stay unchanged.');
      confirm('Reset levels',()=>s.reset());break;
    case 'original':
      title=s.receipt?'Original setup · backup':'Original setup';d.lines.forEach(note);
      if(s.changes.length)note('Apply or discard your draft before conversion or restore.');
      else if(s.receipt)action('restore','Restore…',cx=>open(p,cx,'restore'));
      else if(s.facts.saved.policyVersion==='legacy')action('convert','Convert…',cx=>open(p,cx,'convert'));
      break;
    case 'restore': case 'convert': {
      const restore=d.kind==='restore';
      title=restore?'Restore this backup?':'Convert original setup?';
      note(restore?'Replace the saved setup with this backup. The current version will be backed up.':'Keep the saved choices and convert them to the new format.');
      confirm(restore?'Restore':'Convert',cx=>{p.run(cx,()=>s.publish(restore,!restore));});break;
    }
    case 'order': {
      title=`${data.heading} fallback order`;
      note('A preferred choice goes first and is not retried. Auto starts at row 1.');
      d.rows.forEach((row,i)=>{
        function shift(by){return (_e,cx)=>{if(!live())return;d.rows.splice(i,1);if(by)d.rows.splice(i+by,0,row);cx.notify();};}
        body.child(line().child(text(t,String(i+1))).child(v_flex().flex_1().min_w(0).child(text(t,s.model(row)))
          .when(row.harness===def.accountAgent,e=>e.child(select(t,p,`backup-login-${i}`,'Account',accounts(s),row.accountRef,v=>d.rows[i]={...row,accountRef:v},{caption:s.login(row,true)}))))
          .child(icon(t,`backup-up-${i}`,'arrow-up','Move up',shift(-1),i>0))
          .child(icon(t,`backup-down-${i}`,'arrow-down','Move down',shift(1),i+1<d.rows.length))
          .child(icon(t,`backup-remove-${i}`,'close','Remove',shift(0))));
      });
      field('backup','Provider, model & agent',choices(s),d.index,v=>{d.index=v;d.choice={...s.coordinatorModels[v]};});
      if(d.choice?.harness===def.accountAgent)field('backup-account','Account',accounts(s),d.choice.accountRef,v=>d.choice.accountRef=v);
      body.child(button(t,'backup-add','Add',(_e,cx)=>{if(!live()||!d.choice)return;d.rows.push(d.choice);d.choice=d.index=null;cx.notify();},
        {enabled:!!d.choice && (d.choice.harness!==def.accountAgent || !!d.choice.accountRef) && d.rows.length<32}));
      confirm('Use order',()=>s.backups(d.rows));break;
    }
    case 'move': {
      const g=data.groups[d.from];title='Move or copy';note(`${g.rows[d.i][1]} · ${g.label} · ${d.i+1} of ${g.rows.length}`);
      for(const by of [-1,1]) body.child(button(t,`model-move-${by}`,by<0?'Move up':'Move down',(_e,cx)=>{
        if(live()){s.move(d.from,d.i,d.from,d.i+(by<0?-1:2));dismiss(p,cx);}
      },{enabled:by<0?d.i>0:d.i+1<g.rows.length}));
      target();const send=copy=>s.move(d.from,d.i,d.gi,data.groups[d.gi].rows.length,copy);
      action('copy','Copy here',()=>send(true));confirm('Move here',()=>send(false));break;
    }
    case 'add': {
      title='Add model';
      body.child(searchField(t,d.input,{id:'model-search'}));
      const q=d.input.value().trim().toLowerCase(), limit=d.limit??24;
      const launch=(cx,choice)=>{s.setLaunch(choice);dismiss(p,cx);};
      if(d.coordinator&&!q)body
        .child(pick('model-profile','Profile settings',cx=>launch(cx,null)))
        .child(pick('model-auto','Auto · use fallback order',cx=>launch(cx,{preferred:'auto'})));
      const models=d.coordinator?s.coordinatorModels:s.facts.catalog.models;
      const matches=models.filter(m=>`${s.model(m)} ${m.provider??''} ${m.model}`.toLowerCase().includes(q));
      if(!matches.length)note('No matching model. Try a custom ID.');
      body.children(matches.slice(0,limit).map((m,i)=>pick(`model-pick-${i}`,s.model(m),cx=>{
        if(d.coordinator)launch(cx,{preferred:{...m}});
        else editRow(p,cx,d.gi,-1,s.workerModel(m));
      })));
      if(matches.length>limit)body.child(pick('model-more','Show more',cx=>{d.limit=limit+24;cx.notify();}));
      action('custom','Enter model ID',cx=>open(p,cx,'custom',{gi:d.gi,coordinator:d.coordinator,agent:def.agents[0]}));break;
    }
    case 'custom':
      title='Enter model ID';field('agent','Agent',pairs(def.agents),d.agent,v=>d.agent=v);input('Model ID');
      confirm('Continue',cx=>{
        const model=d.input.value().trim();
        if(!model || /\s/.test(model) || (d.agent!==def.accountAgent&&!/^[^/]+\/.+/.test(model)))return 'Enter a model ID, including provider/ for provider logins.';
        if(d.coordinator)return s.customLaunch(d.agent,model);
        editRow(p,cx,d.gi,-1,{harness:d.agent,model,effort:'auto'});
      });break;
    case 'edit': {
      const row=d.row; title=d.i<0?'Add model':'Edit model';note(s.model(row));if(d.pool)target();
      if(row.harness===def.accountAgent)field('account','Account',accounts(s,true),row.accountRef??'',v=>row.accountRef=v||null,s.login(row));
      else note('This agent uses the provider login.');
      field('effort','Reasoning effort',s.efforts(row.harness),row.effort,v=>row.effort=v);
      input('Quota floor (%)');note('Auto uses the list effort. Below the floor, try this choice last.');
      confirm(d.i<0?'Add model':'Done',()=>{
        const n=d.input.value().trim();if(n && (!Number.isFinite(Number(n)) || Number(n)<0 || Number(n)>100))return 'Use a floor between 0 and 100.';
        return s.edit(d.gi,d.i,{...row,floor:n?Number(n):null},d.pos);
      });break;
    }
    case 'scope': {
      title='Project, role & coordinator overrides';const a=d.at;
      field('owner','Coordinator policy',[['','Global policy'],...accounts(s)],a.coordinatorRef,v=>a.coordinatorRef=v||undefined);
      field('project','Project',[['','All projects'],...pairs(s.projects)],a.project,v=>a.project=v||undefined);
      field('role','Role',[['','All roles'],...pairs(def.roles)],a.role,v=>a.role=v||undefined);note(def.overrideHelp);
      body.children(data.scopes.map((label,i)=>pick(`scope-${i}`,label,cx=>{s.select(i);p.start={};dismiss(p,cx);})));
      confirm('Open or create',()=>{p.start={};return s.openScope(a);});break;
    }
    case 'rule':
      title='Edit rule';input('When');
      if(d.number===data.scope.rules.length)action('remove','Remove rule',cx=>open(p,cx,'removeRule',{number:d.number}));
      confirm('Done',()=>s.rule(d.number,d.input.value()));break;
    case 'removeRule': title='Remove rule?';note('Remove its list and description from this draft.');confirm('Remove',()=>s.rule(d.number,null));break;
    case 'removeScope': title='Remove this override?';note('This scope will inherit again. Its dependent overrides will also be removed.');confirm('Remove',()=>s.removeScope());break;
    case 'accounts': {
      title=`Accounts on ${p.machine || 'this computer'}`;note(def.accountHelp);
      const catalog=s.facts.catalog;
      for(const [i,a] of [...catalog.accounts,...(catalog.providers??[]).filter(r=>r.login==='provider-managed')].entries()){
        const label=a.label??a.provider;
        body.child(pick(`account-${i}`,`${label} · ${a.availability??'Provider login'}`,cx=>open(p,cx,'detail',{label,account:a})));
      }
      body.child(button(t,'model-discover',p.busy?'Refreshing…':'Refresh',(_e,cx)=>{if(live())p.run(cx,()=>s.discover());},{enabled:!p.busy}));
      break;
    }
    case 'detail': {
      title=d.label;note(def.accountHelp);
      const facts=s.quota().filter(q=>d.account.accountRef?q.accountRef===d.account.accountRef:q.provider===d.account.provider&&!q.accountRef);
      if(!facts.length)note('Quota unknown');
      for(const q of facts)note(`${s.model(q)} · ${q.remaining==null?q.status:q.remaining+'%'}`);
      action('accounts','Accounts',cx=>open(p,cx,'accounts'));break;
    }
  }
  if(['accounts','detail'].includes(d.kind)&&pluginIsEnabled(def.usage.plugin))confirm('Open Usage',()=>{p.view.openModelUsage(def.usage,p.machine);});
  return div().absolute().inset_0().bg('#00000077').flex().items_center().justify_center().on_mouse_down('left',(_e,cx)=>cx.stop_propagation())
    // Native list scrolling runs first. Don't pass edge or backdrop wheel events to Settings.
    .on_scroll_wheel((_e,cx)=>cx.stop_propagation())
    .child(dialogSurface(t,v_flex()).id('model-dialog').track_focus(p.dialogFocus).w(480).max_w_full().overflow_hidden()
      .child(dialogHeader(t,title,(_e,cx)=>dismiss(p,cx)))
      .child(dialogScrollFrame(div())
        .child(div().id(bodyId).w_full().min_h(0).max_h(400).overflow_y_scroll().child(body))
        .child(dialogScrollbar(Scrollbar.vertical(bodyId),{mode:'always'})))
      .when(Boolean(d.error),e=>e.child(description(t,d.error).px(16).text_color(t.blocked)))
      .child(modalFooter(t,h_flex()).gap(8).justify_end().child(button(t,'model-cancel',actions.length?'Cancel':'Done',(_e,cx)=>dismiss(p,cx))).children(actions)));
}
