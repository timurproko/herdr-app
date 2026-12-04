import {div} from 'gpui-kit';
import {v_flex,h_flex,InputState,Input} from 'gpui-base';
import {appHome,exec,writeTextFile,theme} from './host.js';
import {U,field,button,textButton,switchControl,dialogSurface,dialogHeader,dialogBody} from './ui.js';
import {optionsPopover} from './panel-kit.js';
export function initializeMenu(v,cx){v.menuFocus=cx.focus_handle?.();v.menuTriggerFocus=cx.focus_handle?.();}
export function copyReview(v,text,cx,token=v.record?.token){
 if(!v.current(token)||typeof text!=='string'||!text)return false;
 try{v.error=null;cx.write_to_clipboard(text);v.menuNotice='Copied';cx.notify();return true;}catch{v.error='Could not write to the GUI clipboard.';cx.notify();return false;}
}
export function menuRows(v){const editable=!v.snapshot?.ended&&!v.snapshot?.terminal&&!v.snapshot?.takeover&&!v.snapshot?.outdated;return [
 {id:'reload',label:'Reload artifact',available:editable},
 {id:'snapshot',label:'Copy DOM snapshot',available:true},
 {id:'export',label:'Export standalone HTML',available:true},
 {id:'publish',label:'Publish link',available:editable},
 {id:'end',label:'End session',available:editable,danger:true},
];}
export function conversationOptions(v,t,cx){
 const token=v.record?.token,valid=()=>Boolean(token&&v.current(token)&&v.snapshot&&!v.controlBusy&&!v.busy);
 const file=v.snapshot?.file??'',short=file.length>54?'…'+file.slice(-53):file;
 return optionsPopover(t,{panel:true,id:'conversation-options',triggerId:'conversation-options-trigger',label:'Conversation options',focus:v.menuFocus,triggerFocus:v.menuTriggerFocus,state:v,key:token,currentKey:()=>v.record?.token,canOpen:valid,
  capture:()=>({token,file}),rows:menuRows(v),
  controls:[{heading:'Editing',render:()=>h_flex().px(8).h(U.row).gap(8).items_center().child(div().flex_1().min_w(0).truncate().tooltip(file).text_size(U.meta).child(short||'Path unavailable')).child(textButton(t,'conversation-copy-path','Copy',null,(_e,cx)=>copyReview(v,file,cx,token),{enabled:Boolean(file)&&valid()}))}],
  onChoose:(item,cx,opening)=>chooseMenu(v,item.id,cx,opening.token)});
}
export function chooseMenu(v,id,cx,token=v.record?.token){
 if(!v.current(token))return;v.options=null;cx.notify();
 if(id==='end'||id==='publish'){openSessionDialog(v,id,cx);return;}
 if(id==='export'){exportReview(v,cx);return;}
 cx.spawn(async cx=>{await v.control(async ask=>{const value=await ask(id);if(id==='snapshot')copyReview(v,value.text,cx,token);else v.menuNotice='Artifact reload requested';},cx,{editable:id!=='snapshot'});});
}
export function exportReview(v,cx){
 cx.spawn(async cx=>{await v.control(async(ask,token)=>{
  let item,destination;
  const command=(name,value,count)=>exec('node',[`${appHome()}/.customizations/runtime/lib/lavish/files.cjs`,name,appHome(),...(value?[value]:[]),...(count!=null?[String(count)]:[])],{on:null,timeout:name==='save-open'?150000:15000,current:()=>v.current(token)});
  try{
   item=await ask('exportBegin');if(!Number.isSafeInteger(item.size)||item.size<0||item.size>8388608)throw Error('Export too large');
   const selected=await command('save-open');if(selected.code!==0)throw Error('Save dialog failed');destination=JSON.parse(selected.stdout);if(destination.cancelled)return;
   if(!/^[a-f0-9]{32}$/.test(destination.id))throw Error('Invalid destination');let count=0;
   for(let offset=0;offset<item.size;offset+=20480){const chunk=await ask('exportChunk',{id:item.id,offset});if(typeof chunk.base64!=='string'||chunk.base64.length>27308)throw Error('Invalid export chunk');await writeTextFile(`${appHome()}/data/lavish/selections/${destination.id}/${count++}.json`,JSON.stringify({base64:chunk.base64}));}
   if(!v.current(token))throw Error('Review changed');const result=await command('save-commit',destination.id,count);if(result.code!==0||!JSON.parse(result.stdout).saved)throw Error('Save failed');
   v.menuNotice=`Exported (${item.warnings} unresolved assets, ${item.notices} notices). CDN/remote references may still require network.`;
  }finally{
   if(item&&v.current(token))await ask('exportRelease',{id:item.id}).catch(()=>{});
   if(destination?.id&&/^[a-f0-9]{32}$/.test(destination.id))await exec('node',[`${appHome()}/.customizations/runtime/lib/lavish/files.cjs`,'cleanup',appHome(),destination.id],{on:null,timeout:10000}).catch(()=>{});
  }
 },cx,{editable:false});});
}
export function openSessionDialog(v,kind,cx){
 if(v.dialog||!v.current()||v.controlBusy)return;
 const entry=v.dialog={kind,token:v.record.token,protected:true,generate:true,confirmed:false};
 if(kind==='publish'){
  entry.password=InputState.new({placeholder:'Password'});entry.password.set_masked(true);
  entry.password.on('change',(_e,cx)=>cx.notify());
  cx.spawn(async cx=>{await v.control(async ask=>{const status=await ask('publishStatus');if(v.dialog===entry)v.publishResult=status.result;},cx,{editable:false});});
 }
 const close=()=>{if(v.dialog!==entry)return;entry.password?.set_value('');v.publishResult=null;v.dialog=null;cx.notify();};
 entry.close=close;
 entry.focus=cx.focus_handle?.();entry.focus?.focus();cx.notify();
}
export function publishDescription(result){
 if(!result)return 'The artifact and inlined local assets will be uploaded to third-party ht-ml.app. Public links are readable by anyone with the link; password protection requires the password too. The update key is issued once. Publishing again creates a second page; there is no delete/unpublish.';
 const warnings=` ${result.warnings??0} unresolved assets; ${result.notices??0} notices. Copy one-time credentials before closing.`;
 if(result.outcome==='published')return 'Published. '+(result.public===true?'PUBLIC: anyone with the link can read it.':'Password-protected when a password was supplied.')+warnings;
 if(result.outcome==='published-incomplete')return 'PUBLISHED, but the result is incomplete. Keep every returned field. Missing URL/key may be unrecoverable; do not publish again to retry.'+warnings;
 if(result.outcome==='rejected')return 'Rejected: no publication was confirmed. This action will not retry automatically.';
 if(result.outcome==='pending')return 'Publishing is in progress. Do not retry; refresh the result explicitly.';
 return 'UNKNOWN: the page may already be live. The URL/update key may be lost. Do not retry: another publish creates a second page.'+warnings;
}
export function renderSessionDialog(v,entry,close){
 const t=theme(),valid=v.current(entry.token),result=entry.kind==='publish'?(v.publishResult??(entry.confirmed?{outcome:'pending'}:null)):null;
 const body=v_flex().gap(10)
  .child(div().text_size(U.meta).child(!valid?'Review changed; close this dialog.':entry.kind==='end'?'End this session without sending? Any unsent text, queued annotations or images will NOT be sent. This is different from Send & End.':publishDescription(result)));
 if(entry.kind==='publish'&&!result&&valid){
  body.child(h_flex().gap(8).items_center().child(div().flex_1().child('Password-protected')).child(switchControl(t,'publish-protected',entry.protected,(_e,cx)=>{entry.protected=!entry.protected;cx.notify();},{enabled:!v.controlBusy,label:'Password-protected'})));
  if(entry.protected){body.child(h_flex().gap(8).items_center().child(div().flex_1().child('Generate password')).child(switchControl(t,'publish-generate',entry.generate,(_e,cx)=>{entry.generate=!entry.generate;cx.notify();},{enabled:!v.controlBusy,label:'Generate password'})));if(!entry.generate)body.child(field(t,Input.new(entry.password).id('publish-password').w_full()).h(U.field));}
 }
 if(result)for(const[key,label]of [['url','URL'],['siteId','Site ID'],['password','Password'],['updateKey','Update key']])if(result[key])body.child(v_flex().gap(4).child(div().text_size(U.meta).child(label+': '+result[key])).child(textButton(t,'publish-copy-'+key,'Copy '+label,null,(_e,cx)=>copyReview(v,result[key],cx,entry.token),{enabled:valid})));
 if(v.error)body.child(div().text_size(U.meta).text_color(t.ansi1).child(v.error));
 const confirm=()=>{
  if(!v.current(entry.token)||v.dialog!==entry||v.controlBusy||entry.confirmed||result)return;entry.confirmed=true;
  const password=entry.protected&&!entry.generate?entry.password?.value()??'':'';if(password.length>256||entry.kind==='publish'&&entry.protected&&!entry.generate&&!password){entry.confirmed=false;v.error='Enter a password or choose Generate password.';v.cx.notify();return;}
  v.cx.spawn(async cx=>{const ok=await v.control(async ask=>{
   if(entry.kind==='end'){await ask('end');v.menuNotice='Session ended without sending';}
   else{const response=await ask('publish',{password,generate:entry.protected&&entry.generate});if(v.dialog===entry)v.publishResult=response.result;}
  },cx);entry.password?.set_value('');if(entry.kind==='end'&&ok)close();});
 };
 entry.confirm=confirm;
 return dialogSurface(t,v_flex()).w_full().max_w(500).max_h(650).when(Boolean(entry.focus),el=>el.track_focus(entry.focus)).on_key_down((event,cx)=>{if(event.key==='escape'){cx.stop_propagation();close();}})
  .child(dialogHeader(t,entry.kind==='end'?'End Lavish session':'Publish link',close)).child(dialogBody(body).overflow_y_scrollbar())
  .child(h_flex().p(16).gap(8).justify_end().child(button(t,'session-dialog-close',result?'Close':'Cancel',close))
   .when(Boolean(result),el=>el.child(button(t,'publish-refresh','Refresh result',(_e,cx)=>{cx.spawn(async cx=>{await v.control(async ask=>{const response=await ask('publishStatus');if(v.dialog===entry)v.publishResult=response.result;},cx,{editable:false});});},{enabled:valid&&!v.controlBusy})))
   .when(!result,el=>el.child(button(t,'session-dialog-confirm',entry.kind==='end'?'End session':entry.protected?'Publish protected link':'Publish PUBLIC link',confirm,{danger:entry.kind==='end',primary:true,enabled:valid&&!v.controlBusy&&!entry.confirmed}))));
}
