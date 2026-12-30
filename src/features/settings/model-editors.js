import { div } from 'gpui-kit';
import { h_flex, v_flex, InputState, Input, Scrollbar, Checkbox } from 'gpui-base';
import { U, description, button, iconButton, menuRow, dialogSurface, dialogHeader, dialogScrollFrame, dialogScrollBody, dialogScrollbar, searchField } from './ui.js';
import { actionInput, checkboxMark, optionDropdown } from './settings-kit.js';
import { M, modalFooter } from './modal-layout.js';

export const line = () => h_flex().w_full().items_center().gap(U.gap);
export const text = (t,str) => div().min_w(0).truncate().text_size(U.meta).text_color(t.foreground).child(str);
export const icon = (t,id,name,label,onClick,available=true) => iconButton(t,{id,icon:`mods/custom-settings/${name}.svg`,label,tooltip:label,onClick,available});
export function keyboardAction(element,t,activate){
  return element.tab_index(0).focus(el=>el.bg(t.hover)).on_key_down((e,cx)=>{
    if(['enter','space',' '].includes(e.key)){cx.stop_propagation();activate(e,cx);}
  });
}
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
const pageSize=24;
function pickerPage(d,cx,limit){
  d.limit=limit;
  // Allow for pinned checks, a custom ID and Show more.
  while(d.focusRows.length<limit+2+(d.checked?.size??0))d.focusRows.push(cx.focus_handle());
}
export function open(p,cx,kind,values={}) {
  if(!p.current()||p.busy)return;
  p.menu=null;
  const d=p.dialog={kind,...values};
  if(kind==='add'){
    d.focusRows=[];d.scroll=p.view.settingsPageScroll?.newPage();d.content=p.session.content;
    if(d.replace){
      d.original=p.session.modelLabel(d.replace);
      d.selected=d.original.key;
    }else if(!d.coordinator)d.checked=new Map();
    pickerPage(d,cx,pageSize);
  }
  if(['add','edit','rule'].includes(kind)) {
    d.input=InputState.new({value:String(d.value??''),placeholder:kind==='add'?'Find a model or provider':kind==='edit'?'No floor':''});
    d.input.on('change',(_e,cx)=>{if(p.current()&&p.dialog===d){d.error=null;d.selected=null;d.limit=pageSize;d.scroll?.scroll_to_item(0);cx.notify();}});
  }
  if(kind==='add')d.input.focus();else p.dialogFocus.focus();
  cx.notify();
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
  const bodyId='model-editor-body', picker=d.kind==='add';
  const bodyRows=[], actions=[];
  let title, search, destructive;
  const live=()=>p.current()&&p.dialog===d&&(!picker||d.content===s.content)&&(!p.busy||d.kind==='leave');
  const action=(id,label,fn,{primary=false,enabled=true,danger=false}={})=>{
    const activate=(_e,cx)=>{
      if(!live()||!enabled)return;
      const error=fn(cx);
      if(error){d.error=error;cx.notify();}else if(p.dialog===d)dismiss(p,cx);
    };
    const available=enabled&&(!p.busy||d.kind==='leave');
    const control=button(t,`model-${id}`,label,activate,{primary,enabled:available});
    const item=available?keyboardAction(control,t,activate):control;
    if(danger)destructive=item.text_color(t.ansi1);
    else actions.push(item);
    return activate;
  };
  const note=str=>bodyRows.push(description(t,str));
  const field=(id,label,options,value,apply,caption)=>bodyRows.push(v_flex().gap(4).child(description(t,label))
    .child(select(t,p,`model-${id}`,label,options,value,apply,{caption})));
  const input=label=>bodyRows.push(actionInput(t,{id:'model-input',label,widget:Input.new(d.input)}));
  const target=()=>field('target','Destination',data.groups.map((g,i)=>[String(i),g.label]),String(d.gi),v=>d.gi=Number(v));
  const confirm=(label,fn)=>action('save',label,fn,{primary:true});
  switch(d.kind){
    case 'leave':
      title='Discard changes?';note('Leaving drops the local draft. A write already sent to the machine cannot be cancelled.');
      confirm('Discard',cx=>{dismiss(p,cx);d.proceed(cx);});break;
    case 'reset':
      title='Reset to starting levels?';note('Reset global lists and rules to their opening values. Overrides and the coordinator stay unchanged.');
      confirm('Reset levels',()=>s.reset());break;
    case 'order': {
      title=`${data.heading} fallback order`;
      note('A preferred choice goes first and is not retried. Auto starts at row 1.');
      d.rows.forEach((row,i)=>{
        function shift(by){return (_e,cx)=>{if(!live())return;d.rows.splice(i,1);if(by)d.rows.splice(i+by,0,row);cx.notify();};}
        bodyRows.push(line().child(text(t,String(i+1))).child(v_flex().flex_1().min_w(0).child(text(t,s.model(row)))
          .when(row.harness===def.accountAgent,e=>e.child(select(t,p,`backup-login-${i}`,'Account',accounts(s),row.accountRef,v=>d.rows[i]={...row,accountRef:v},{caption:s.login(row,true)}))))
          .child(icon(t,`backup-up-${i}`,'arrow-up','Move up',shift(-1),i>0))
          .child(icon(t,`backup-down-${i}`,'arrow-down','Move down',shift(1),i+1<d.rows.length))
          .child(icon(t,`backup-remove-${i}`,'close','Remove',shift(0))));
      });
      field('backup','Model',choices(s),d.index,v=>{d.index=v;d.choice=s.launchModel(s.coordinatorModels[v]);});
      if(d.choice?.harness===def.accountAgent)field('backup-account','Account',accounts(s),d.choice.accountRef,v=>d.choice.accountRef=v);
      bodyRows.push(button(t,'backup-add','Add',(_e,cx)=>{if(!live()||!d.choice)return;d.rows.push(d.choice);d.choice=d.index=null;cx.notify();},
        {enabled:!!d.choice && (d.choice.harness!==def.accountAgent || !!d.choice.accountRef) && d.rows.length<32}));
      confirm('Use order',()=>s.backups(d.rows));break;
    }
    case 'move': {
      const g=data.groups[d.from];title='Move or copy';note(`${s.model(g.list.profiles[d.i])} · ${g.label} · ${d.i+1} of ${g.rows.length}`);
      for(const by of [-1,1]) bodyRows.push(button(t,`model-move-${by}`,by<0?'Move up':'Move down',(_e,cx)=>{
        if(live()){s.move(d.from,d.i,d.from,d.i+(by<0?-1:2));dismiss(p,cx);}
      },{enabled:by<0?d.i>0:d.i+1<g.rows.length}));
      target();const send=copy=>s.move(d.from,d.i,d.gi,data.groups[d.gi].rows.length,copy);
      action('copy','Copy here',()=>send(true));confirm('Move here',()=>send(false));break;
    }
    case 'add': {
      title='Add model';
      const query=d.input.value().trim(), q=query.toLowerCase(), limit=d.limit;
      const models=d.coordinator?s.coordinatorChoices:s.workerChoices;
      const matches=models.filter(m=>m.search.includes(q));
      if(d.original&&!q){
        // Keep even a saved alias or unlisted model visible without adding it to discovery.
        const index=matches.findIndex(m=>m.key===d.original.key);
        matches.unshift(index<0?{...d.original,currentOnly:true}:matches.splice(index,1)[0]);
      }
      const rows=[];
      matches.slice(0,limit).forEach((choice,i)=>rows.push({...choice,id:`pick-${i}`}));
      if(matches.length>limit)rows.push({more:true,id:'more',caption:'Show more'});
      // A qualified prefix can itself be a valid ID; a matching keyword is just a search.
      if(query&&!s.catalogIds.has(query)&&(!matches.length||query.includes('/')))rows.push({...s.customChoice(query,d.coordinator),custom:query,id:'custom',caption:`Use ${query}`});
      else if(query&&!matches.length)note('This model is not available for this choice.');
      const identity=row=>row.key??`custom:${row.custom}`;
      const {checked}=d;
      if(checked){
        // Pin only checks that aren't already visible on this page. Pinned
        // choices are not search hits and never affect custom-ID eligibility.
        const visible=new Set(rows.filter(row=>!row.more).map(identity));
        const hidden=[...checked.values()].filter(row=>!visible.has(identity(row)));
        rows.unshift(...hidden.map((row,i)=>({...row,id:`pinned-${i}`,pinned:true})));
      }
      const selected=rows.find(row=>!row.more&&identity(row)===d.selected);
      const current=()=>live()&&d.input.value().trim()===query;
      const accept=action('accept',checked?`Accept (${checked.size})`:'Accept',()=>{
        if(current()&&checked?.size)return s.addModels(d.gi,checked.values());
        if(current()&&selected&&identity(selected)===d.selected)return s.acceptModel(d.coordinator,d.gi,selected,d.i);
        return 'Select a model.';
      },{primary:true,enabled:checked?checked.size>0:!!selected&&identity(selected)!==d.original?.key});
      function choose(index,cx){
        if(!current())return;
        if(index<0){d.input.focus();return;}
        const row=rows[index];if(!row)return;
        if(!checked&&!row.more){d.selected=identity(row);d.error=null;}
        d.focusRows[index].focus();d.scroll?.scroll_to_item(index);cx.notify();
      }
      function activate(i,cx,desired){
        if(!current())return;
        const row=rows[i];
        if(row.more){pickerPage(d,cx,limit+pageSize);cx.notify();return;}
        if(checked){
          const key=identity(row);
          if(desired??!checked.has(key))checked.set(key,row);
          else checked.delete(key);
          d.error=null;pickerPage(d,cx,limit);
          if(row.pinned&&!checked.has(key)){d.input.focus();cx.notify();return;}
        }
        choose(i,cx);
      }
      const keys=i=>(e,cx)=>{
        if(!current())return;
        // Focusable menu rows receive a native click on Space/Enter release.
        // Space toggles only there. Enter accepts instead, even if a disabled
        // or rejected acceptance leaves this row mounted across a rerender.
        d.enterRow=null;
        if(e.key==='down'||(i>=0&&e.key==='up'))choose(i+(e.key==='down'?1:-1),cx);
        else if(i>=0&&['space',' '].includes(e.key)){
          if(checked)return;
          activate(i,cx);
        }else if(e.key==='enter'&&rows[i]?.more)activate(i,cx);
        else if(e.key==='enter'){
          if(i>=0)d.enterRow=identity(rows[i]);
          accept(e,cx);
        }
        else return;
        cx.stop_propagation();
      };
      search=searchField(t,d.input,{id:'model-search'}).flex_none().on_key_down(keys(-1));
      rows.forEach((row,i)=>{
        const use=row.currentOnly?'current':row.entry&&!row.custom?[...(data.uses.get(row.key)??['not in use'])].join(', '):'';
        const label=row.entry&&!row.custom?line().min_w(0).child(text(t,row.brand).w(68).flex_none().text_color(t.muted))
          .child(text(t,row.name).flex_1().tooltip(row.caption)):row.caption;
        const trailing=use?text(t,use).max_w(112).text_color(t.muted).tooltip(use):null;
        const chosen=checked?checked.has(identity(row)):row===selected;
        const check=checked&&!row.more?Checkbox.new(`model-check-${row.id}`).checked(chosen).tab_index(-1)
          .accessibility_label(row.caption).on_change((value,cx)=>{cx.stop_propagation();activate(i,cx,value);})
          .child(checkboxMark(t,chosen)):null;
        bodyRows.push(menuRow(t,{id:`model-${row.id}`,icon:check,label,trailing,highlighted:chosen,
          accessibility:[row.caption,use,chosen?'selected':''].filter(Boolean).join(', '),onClick:(_e,cx)=>{
            if(d.enterRow===identity(row)){d.enterRow=null;return;}
            activate(i,cx,!chosen);
          }})
          .on_mouse_down('left',()=>{d.enterRow=null;})
          .when(chosen,e=>e.bg(t.selected).border_1().border_color(t.accent))
          .track_focus(d.focusRows[i]).tab_index(0).focus(el=>el.bg(chosen?t.selected:t.hover)).on_key_down(keys(i)));
      });break;
    }
    case 'edit': {
      const row=d.row; title=d.i<0?'Add model':'Edit model';note(s.model(row));if(d.pool)target();
      if(row.harness===def.accountAgent)field('account','Account',accounts(s,true),row.accountRef??'',v=>row.accountRef=v||null,s.login(row));
      else note('Uses the provider login.');
      field('effort','Reasoning effort',s.efforts(row.harness),row.effort,v=>row.effort=v);
      input('Quota floor (%)');note('Auto uses the list effort. Below the floor, try this choice last.');
      confirm(d.i<0?'Add model':'Done',()=>{
        const n=d.input.value().trim();if(n && (!Number.isFinite(Number(n)) || Number(n)<0 || Number(n)>100))return 'Use a floor between 0 and 100.';
        return s.edit(d.gi,d.i,{...row,floor:n?Number(n):null},d.pos);
      });break;
    }
    case 'rule':
      title='Edit rule';input('When');
      if(d.number===data.scope.rules.length)action('remove','Delete',cx=>open(p,cx,'removeRule',{number:d.number}),{danger:true});
      confirm('Apply',()=>s.rule(d.number,d.input.value()));break;
    case 'removeRule': title='Remove rule?';note('Remove its list and description from this draft.');confirm('Remove',()=>s.rule(d.number,null));break;
  }
  // GPUI consumes a builder on attachment. Assemble the whole body from fresh
  // rows; the picker uses that body as its viewport for keyboard scroll reveal.
  const body=dialogScrollBody(v_flex()).w_full().gap(picker?U.rowGap:10).children(bodyRows);
  const viewport=(picker?body:div().child(body.flex_none()))
    .id(bodyId).w_full().min_h(0).when(picker,e=>e.h_full())
    .when(!picker,e=>e.max_h(400)).overflow_y_scroll()
    .when(!!d.scroll,el=>el.track_scroll(d.scroll));
  const cancel=(_e,cx)=>{if(p.dialog===d)dismiss(p,cx);};
  const cancelButton=button(t,'model-cancel',actions.length?'Cancel':'Done',cancel);
  return div().absolute().inset_0().bg('#00000077').flex().items_center().justify_center().on_mouse_down('left',(_e,cx)=>cx.stop_propagation())
    // Native list scrolling runs first. Don't pass edge or backdrop wheel events to Settings.
    .on_scroll_wheel((_e,cx)=>cx.stop_propagation())
    .when(picker,e=>e.p(M.bodyInset))
    .child(dialogSurface(t,v_flex()).id('model-dialog').track_focus(p.dialogFocus).w(480).max_w_full().overflow_hidden()
      .when(picker,e=>e.h(540).max_h_full())
      .child(dialogHeader(t,title,cancel))
      .when(picker,e=>e.child(div().flex_none().px(M.bodyInset).pt(U.gap).child(search)))
      .child(dialogScrollFrame(div()).when(picker,e=>e.flex_1())
        .child(viewport)
        .child(dialogScrollbar(Scrollbar.vertical(bodyId),{mode:'always'})))
      .when(Boolean(d.error),e=>e.child(description(t,d.error).px(16).text_color(t.blocked)))
      .child(modalFooter(t,h_flex()).gap(U.gap).justify_end()
        .when(!!destructive,e=>e.child(destructive).child(div().flex_1()))
        .child(picker?keyboardAction(cancelButton,t,cancel):cancelButton).children(actions)));
}
