import { div } from 'gpui-kit';
import { h_flex, v_flex, InputState, Input, Scrollbar, Checkbox } from 'gpui-base';
import { U, description, button, buttonGroup, iconButton, itemHover, menuRow, dialogSurface, dialogHeader, dialogScrollFrame, dialogScrollBody, dialogScrollbar, searchField } from './ui.js';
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
export function select(t,p,id,label,options,value,apply,{compact=false,caption,disabled=false,onPick,optionIcon}={}) {
  const open=p.menu===id, modal=p.dialog, content=p.session.content, trigger=p.fieldFocus?.[id];
  const live=()=>p.current() && modal===p.dialog && content===p.session.content && !p.busy;
  const row=trigger&&{trigger,keyboard:open&&p.menuKeyboard,index:p.menuIndex,
    move(by,cx){if(live()&&p.menu===id){p.menuKeyboard=true;p.menuIndex=(p.menuIndex+by+options.length)%options.length;cx.notify();}},
    hover(index,cx){if(live()&&p.menu===id&&p.menuIndex!==index){p.menuKeyboard=false;p.menuIndex=index;cx.notify();}}};
  return optionDropdown(t,{id,label,options,value,open,compact,row,fit:true,caption,optionIcon,disabled:disabled||p.busy,focus:onPick?p.pickerFocus:p.menuFocus,
    onPick:onPick && (cx=>{if(live()&&!modal)onPick(cx);}),
    onOpen:(yes,cx,keyboard)=>{
      if(!live()||(!yes&&p.menu!==id))return;
      p.menu=yes?id:null;p.menuKeyboard=!!keyboard;p.menuIndex=Math.max(0,options.findIndex(([v])=>v===value));
      if(!yes&&keyboard)trigger?.focus();cx.notify();
    },
    onSelect:(v,cx,keyboard)=>{if(live()&&p.menu===id){p.menu=null;p.notice=null;apply(v,cx);if(keyboard)trigger?.focus();cx.notify();}}});
}
const pageSize=24;
function pickerPage(d,cx,limit){
  d.limit=limit;
  // Allow for pinned checks and Show more.
  while(d.focusRows.length<limit+1+(d.checked?.size??0))d.focusRows.push(cx.focus_handle());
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
    // The footer is built once every action is known, so its buttons can share one width.
    const spec={id:`model-${id}`,label,onClick:activate,primary,enabled:available,keyboard:available};
    if(danger)destructive=spec;
    else actions.push(spec);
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
        // Bring the current model and its provider forward only if still offered.
        const rank=m=>m.key===d.original.key?0:m.provider===d.original.provider?1:2;
        if(matches.some(m=>m.key===d.original.key))matches.sort((a,b)=>rank(a)-rank(b));
      }
      const rows=matches.slice(0,limit).map((choice,i)=>({...choice,id:`pick-${i}`}));
      if(matches.length>limit)rows.push({more:true,id:'more',key:'more',caption:'Show more'});
      const {checked}=d;
      if(checked){
        // Pin only checks that aren't already visible on this page.
        const visible=new Set(rows.map(row=>row.key));
        const hidden=[...checked.values()].filter(row=>!visible.has(row.key));
        rows.unshift(...hidden.map((row,i)=>({...row,id:`pinned-${i}`,pinned:true})));
      }
      const selected=rows.find(row=>!row.more&&row.key===d.selected);
      const current=()=>live()&&d.input.value().trim()===query;
      const accept=action('accept',checked?`Accept (${checked.size})`:'Accept',()=>{
        if(current()&&checked?.size)return s.addModels(d.gi,checked.values());
        if(current()&&selected&&selected.key===d.selected)return s.acceptModel(d.coordinator,d.gi,selected,d.i);
        return 'Select a model.';
      },{primary:true,enabled:checked?checked.size>0:!!selected&&selected.key!==d.original?.key});
      function choose(index,cx){
        if(!current())return;
        if(index<0){d.input.focus();return;}
        const row=rows[index];if(!row)return;
        if(!checked&&!row.more){d.selected=row.key;d.error=null;}
        d.focusRows[index].focus();d.scroll?.scroll_to_item(index);cx.notify();
      }
      function activate(i,cx,desired){
        if(!current())return;
        const row=rows[i];
        if(row.more){pickerPage(d,cx,limit+pageSize);cx.notify();return;}
        if(checked){
          const {key}=row;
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
          if(i>=0)d.enterRow=rows[i].key;
          accept(e,cx);
        }
        else return;
        cx.stop_propagation();
      };
      search=searchField(t,d.input,{id:'model-search'}).flex_none().on_key_down(keys(-1));
      rows.forEach((row,i)=>{
        const use=row.more?'':[...(data.uses.get(row.key)??['not in use'])].join(', ');
        const label=row.brand!==undefined?line().min_w(0).child(text(t,row.brand).w(68).flex_none().text_color(t.muted))
          .child(text(t,row.short).flex_1().tooltip(row.caption)):row.caption;
        const trailing=use?text(t,use).max_w(112).text_color(t.muted).tooltip(use):null;
        const chosen=checked?checked.has(row.key):row===selected;
        const check=checked&&!row.more?Checkbox.new(`model-check-${row.id}`).checked(chosen).tab_index(-1)
          .accessibility_label(row.caption).on_change((value,cx)=>{cx.stop_propagation();activate(i,cx,value);})
          .child(checkboxMark(t,chosen)):null;
        bodyRows.push(menuRow(t,{id:`model-${row.id}`,icon:check,label,trailing,highlighted:chosen,
          accessibility:[row.caption,use,chosen?'selected':''].filter(Boolean).join(', '),onClick:(_e,cx)=>{
            if(d.enterRow===row.key){d.enterRow=null;return;}
            activate(i,cx,!chosen);
          }})
          .on_mouse_down('left',()=>{d.enterRow=null;})
          // Hover can replace the focus fill. Reserve a quiet focus mark without shifting the row.
          .border_l(2).border_color('#00000000').hover(el=>el.bg(chosen?t.selected:t.hover))
          .track_focus(d.focusRows[i]).tab_index(0)
          .focus(el=>el.bg(itemHover(t,chosen)).border_color(t.muted)).on_key_down(keys(i)));
      });
      if(!matches.length)note('No matching models');
      break;
    }
    case 'edit': {
      const row=d.row; title=d.i<0?'Add model':'Edit model';note(s.model(row));if(d.pool)target();
      if(row.harness===def.accountAgent)field('account','Account',accounts(s,true),row.accountRef??'',v=>row.accountRef=v||null,s.login(row));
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
  // Cancel and the actions beside it are one group: each as wide as the widest label.
  // Delete stays apart on the left at its own width.
  const keyed=(spec,control)=>spec.keyboard?keyboardAction(control,t,spec.onClick):control;
  const specs=[{id:'model-cancel',label:actions.length?'Cancel':'Done',onClick:cancel,keyboard:picker},...actions];
  const footerButtons=buttonGroup(t,specs.map(({keyboard,...spec})=>spec)).map((control,i)=>keyed(specs[i],control));
  const destructiveButton=destructive&&keyed(destructive,
    button(t,destructive.id,destructive.label,destructive.onClick,{enabled:destructive.enabled})).text_color(t.ansi1);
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
        .when(!!destructive,e=>e.child(destructiveButton).child(div().flex_1()))
        .children(footerButtons)));
}
