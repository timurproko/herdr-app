import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
function element(){let value;return value=new Proxy({},{get:()=>()=>value});}
const memory=new Map(),storage={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
const tokens={p:JSON.stringify(['p','p',0,0]),q:JSON.stringify(['q','q',0,0])};let pane='p',shown=true;
const requests=[],jobs=[],buttons=new Map();
class Connection{
 constructor(record,cx,current){this.record=record;this.current=current;}
 request(action,text,offset){assert.ok(this.current());return new Promise((resolve,reject)=>requests.push({token:this.record.token,action,text,offset,resolve,reject}));}
 async close(){this.closed=true;}
}
const input={new:({value=''})=>{let text=value;const events={};return {value:()=>text,on:(key,fn)=>events[key]=fn,set_value:v=>{text=v;events.change?.();},type:v=>{text=v;events.change?.();}};}};
const records=Object.fromEntries(Object.keys(tokens).map(p=>[p,{pane:p,tab:p,key:'0123456789abcdef',nonce:p,generation:0,epoch:0,ready:true,witnessedAt:Date.now(),expires:Date.now()+15000}]));
const api=await loadMod({mod:'custom-lavish',globals:{sessionStorage:storage},host:{theme:()=>({}),shared:key=>key==='custom.lavish.tabs'?records:0,setShared(){},layout:()=>({children:[{id:'panel',hidden:!shown},{id:'panel-body',active:'conversation'}]})},modules:{
 'gpui-kit':{View:class{},div:element},'gpui-base':{v_flex:element,h_flex:element,TextareaState:input,Textarea:{new:element}},
 'plugins.js':{pluginIsEnabled:()=>true},'sidebar-title.js':{sidebarTitle:element},'panel-state.js':{changePanel(){},panelTab:()=>({}),activePanelContext:()=>({pane:{mod:'custom-browser',pane}})},
 'panel-kit.js':{panelMessage:element,headerTool:element},'ui.js':{U:{},field:element,button:(t,id,label,onClick)=>{buttons.set(id,onClick);return element();},textButton:element,headerTools:element,reveal:element,switchControl:element},'connection.js':{ReviewConnection:Connection},'menu.js':{initializeMenu(){},conversationOptions:element,renderSessionDialog:element},
},entry:"export {default as Conversation} from './main.js';"});
const cx={notify(){},spawn(fn){jobs.push(fn(cx));}},c=new api.Conversation();c.init(null,cx);
const snapshot=(draft='',revision=1)=>({key:'0123456789abcdef',revision,chat:[],queued:[],total:0,offset:0,draft,ended:false,busy:false,terminal:false,presence:'waiting'});
const finish=async(result=snapshot())=>{const r=requests.at(-1);r.resolve(result);await Promise.all(jobs.splice(0));};
c.tick();assert.equal(requests.at(-1).action,'read');c.input.type('latest native writing');await finish(snapshot('old chrome value'));assert.equal(c.input.value(),'latest native writing');assert.equal(c.dirty,true);
c.tick();assert.equal(requests.at(-1).action,'draft');assert.equal(requests.at(-1).text,'latest native writing');await finish(snapshot('latest native writing'));assert.equal(c.dirty,false);
c.send(false);assert.equal(requests.at(-1).action,'send');requests.at(-1).reject(Error('uncertain'));await Promise.all(jobs.splice(0));assert.equal(c.recoveryDraft,'latest native writing');assert.equal(c.dirty,false);assert.equal(c.drafts.has(tokens.p),false);
c.retryAt=0;c.tick();assert.equal(requests.at(-1).action,'read','uncertain send never automatically replays');await finish(snapshot(''));
assert.equal(c.input.value(),'');assert.equal(c.recoveryDraft,'latest native writing','unconfirmed text remains recoverable alongside authoritative queue/history');
c.render(cx);const staleSend=buttons.get('conversation-send');
pane='q';c.tick();assert.equal(requests.at(-1).token,tokens.q);await finish(snapshot('second review draft'));assert.equal(c.input.value(),'second review draft');const beforeStale=requests.length;staleSend({},cx);assert.equal(requests.length,beforeStale,'a retired render cannot send the newly selected session');
pane='p';c.tick();await finish(snapshot(''));assert.equal(c.recoveryDraft,'latest native writing','another session cannot consume recovery text');
c.tick();c.input.type('click during read');c.send(false);c.send(false);assert.ok(c.queuedSend);await finish(snapshot(''));assert.equal(requests.at(-1).action,'send');assert.equal(requests.at(-1).text,'click during read');await finish(snapshot(''));assert.equal(c.queuedSend,null);
shown=false;const count=requests.length;c.tick();c.send(true);assert.equal(requests.length,count,'hidden panel starts no reads or sends');
shown=true;c.tick();await finish(snapshot());
const control=c.control(async ask=>{await ask('annotation',{enabled:true});});assert.equal(requests.at(-1).action,'annotation');assert.equal(JSON.parse(requests.at(-1).text).enabled,true);
const duringControl=requests.length;c.send(false);assert.equal(requests.length,duringControl,'a menu/upload action excludes sends');pane='q';requests.at(-1).resolve(snapshot());assert.equal(await control,false,'a late control result cannot publish to another session');assert.equal(c.controlBusy,false);
pane='p';c.tick();await finish(snapshot());
assert.equal(await c.control(async()=>{throw Error('Local picker/save refused before RPC');}),false);
const actionFailure=c.error;assert.match(actionFailure,/action did not finish/);assert.equal(requests.at(-1).action,'read','Action failure starts safe read recovery, never a write retry');
await finish(snapshot());assert.equal(c.error,actionFailure,'A successful background read must not erase the action failure');assert.equal(c.readError,null);
c.tick();requests.at(-1).reject(Error('Read failed'));await Promise.all(jobs.splice(0));assert.equal(c.error,actionFailure,'Read failure cannot overwrite the action failure');assert.match(c.readError,/read/);
c.retryAt=0;c.tick();await finish(snapshot());assert.equal(c.readError,null);assert.equal(c.error,actionFailure,'Read reconnect clears only its own error');
c.dismissError(tokens.q);assert.equal(c.error,actionFailure,'A stale dismissal cannot clear the current session error');c.dismissError(tokens.p);assert.equal(c.error,null);
assert.equal(await c.control(async()=>{throw Error('Refused again');}),false);await finish(snapshot());assert.ok(c.error);
const retried=c.control(async ask=>{await ask('annotation',{enabled:false});});assert.equal(c.error,null,'Only explicit retry or dismissal clears action failure');requests.at(-1).resolve(snapshot());assert.equal(await retried,true);await finish(snapshot());
await c.close();assert.equal(c.closed,true);
console.log('PASS native Conversation read/edit races, uncertain send recovery, no action replay, session isolation and hidden-panel admission');
