// Independent production mod graphs, reactive shared-key subscriptions and rendered
// dialog/footer/Settings trees. No live credentials, Herdr process or network.
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadMod} from '../tools/plugin-harness.mjs';
import {realUi} from './support/panel-kit.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
function element(asset){const node={attrs:asset?{asset:[asset]}:{},kids:[]};let p;return p=new Proxy(node,{get:(n,k)=>k in n?n[k]:k==='then'?undefined:k==='when'?(yes,fn)=>yes?fn(p):p:['child','trigger','content'].includes(k)?c=>{if(c!=null)n.kids.push(c);return p;}:k==='children'?c=>{n.kids.push(...c);return p;}:(...args)=>{n.attrs[k]=args;return p;}});}
const flatten=n=>n&&typeof n==='object'?[n,...(n.kids??[]).flatMap(flatten)]:[];
const words=n=>typeof n==='string'?n:(n?.kids??[]).map(words).join(' ');
const find=(tree,id)=>flatten(tree).find(n=>n.attrs.id?.[0]===id);
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
const ui=realUi(element);
async function fixture(machine,provider){
 const state=new Map(),jobs=[],consumers=[],dirty=new Set();let reading=null,claims=0,collects=0,wire=[],held=null,transportFailure=null;
 const field=provider==='claude'?'claudeResets':'codexResets';
 const grant={typeId:'full',name:'Full reset',grantId:'grant',left:2,usable:true,covers:['weekly']};
 const account={id:'fixture',email:'fixture@example.test',...(provider==='claude'?{organizationId:'org'}:{})};
 const entry={id:provider+':fixture',sourceId:provider,sourceLabel:provider==='claude'?'Claude':'Codex',account,checkedAt:Date.now(),fetchedAt:new Date().toISOString(),
  report:{status:'available',windows:[{id:'weekly',label:'Weekly',usedPct:100}],resetCredits:{available:2,applicable:2},[field]:{available:2,groups:[grant]}}};
 const fresh={...entry,report:{...entry.report,windows:[{id:'weekly',label:'Weekly',usedPct:5}],[field]:{available:1,groups:[{...grant,left:1,grantId:'next'}]}}};
 const sibling={...entry,id:provider+':other',account:{...account,id:'other'},report:{...entry.report,windows:[{id:'weekly',label:'Weekly',usedPct:30}]}};
 wire=[entry,sibling];
 const scope=host=>`custom.usage.${host===null?'local':'remote:'+host}`;
 for(const host of [null,'pc2']) {
  state.set(scope(host)+'.preferences',{enabled:true,summary:true,remaining:true,claudeAutomatic:false,automaticReset:true,resetSelections:[JSON.stringify([provider,account.id,account.organizationId??null,'full'])],pins:[JSON.stringify([entry.id,'weekly'])]});
  state.set(scope(host)+'.cache',{version:5,reports:[entry,sibling],at:Date.now(),loading:false});
 }
 async function consumer(kind,host=machine){
  const owner={kind,props:kind==='summary'?{summary:true}:{usageMachine:host},keys:new Set(),tree:null,view:null};
  const hostApi={checking:()=>false,shared:key=>{reading?.keys.add(key);return state.get(key);},setShared:(key,value)=>{state.set(key,structuredClone(value));for(const c of consumers)if(c.keys.has(key))dirty.add(c);},
   spaces:()=>[{active:true,machine}],machines:()=>[{name:'pc2',layout:'ready'}],window:()=>({active:true}),props:()=>owner.props,layout:()=>({id:'sidebar',size:{px:248}}),settings:()=>({zoom:1}),
   focused:()=>null,terminals:()=>[],panes:()=>[],appHome:()=>'/fixture',home:()=>null,openOverlay(){},closeOverlay(){},notify(){},
   readTextFile:async file=>/\/tokens(-[a-z]+)?\.cjs$/.test(String(file))?null:'synthetic collector',exec:async(_command,args)=>{
    const request=JSON.parse(args.at(-1));
    if(args[0].endsWith('reset-journal.cjs'))return {code:0,stdout:JSON.stringify({requestId:'fixture-request',observed:true,finished:true})};
    if(request.action){claims++;wire=[fresh,sibling];return {code:0,stdout:'{"result":"reset"}'};}
    collects++;const snapshot=structuredClone(wire),wait=held;held=null;if(wait){wait.entered.resolve();await wait.release.promise;}
    if(transportFailure instanceof Error)throw transportFailure;
    if(transportFailure)return transportFailure;
    return {code:0,stdout:JSON.stringify({reports:snapshot})};
   }};
  const modules={
   'gpui-kit':{View:class{},div:element,svg:element,image:element},
   'gpui-base':{h_flex:()=>element().flex(),v_flex:()=>element().flex().flex_col(),Toggle:{new:element},Scrollbar:{vertical:element},ScrollHandle:{new:()=>({scroll_to_item(){}})},HoverCard:{new:element},Popover:{new:element},Popup:{new:element},Input:{new:element},InputState:{new:element},Textarea:{new:element},TextareaState:{new:element},Checkbox:{new:id=>element().id(id)}},
   'ui.js':ui,'look.js':{liveTheme:()=>({foreground:'#fff',muted:'#aaa',surface:'#222',border:'#444',done:'#0f0'})},'machine-picker.js':{machinePicker:element},
   'space-color-state.js':{currentSpaceColor(){}},'plugins-ui.js':'src/features/settings/plugins-ui.js','settings-kit.js':'src/ui/settings-kit.js','modal-layout.js':'src/ui/modal-layout.js',
   'model-lists.js':'src/features/settings/model-lists.js','model-editors.js':'src/features/settings/model-editors.js','program-icon.js':'src/ui/program-icon.js',
   'folder-browser.js':{folderBrowser:element,openBrowser(){},closeBrowser(){}},'directory.js':{spaceDirectory:()=>({cwd:null})},
   'settings-page.js':'src/plugins/usage/mod/settings-page.js','plugins-updates.js':{recordPluginUpdate(){}},
   'settings-requests.js':{settingsGroups(){},settingsCommands(){}},
   'plugins-operations.js':{pluginMachineContext(){},runPluginFixes(){},beginPluginUpdateCheck(){}},
  };
  if(process.env.USAGE_STORE_FIXTURE)modules['plugins/usage/store.js']=path.relative(root,process.env.USAGE_STORE_FIXTURE);
  owner.api=await loadMod({mod:'custom-usage',host:hostApi,modules,entry:'export {default as Usage} from "./main.js";export * as store from "./store.js";export {usagePage} from "./settings-page.js";export * as renderer from "./plugins-ui.js";'});
  owner.cx={spawn:fn=>jobs.push(()=>fn(owner.cx)),sleep:async()=>{},notify:()=>dirty.add(owner),focus_handle:()=>({focus(){}}),timer:{every(){},after(){}}};
  if(kind==='settings')owner.view={settingsMachine:host,heading:element,row:(_t,label,_about,control)=>element().child(label).child(control),toggle:element};
  else {owner.view=new owner.api.Usage();owner.view.init({},owner.cx);}
  owner.render=()=>{reading=owner;owner.keys.clear();try{owner.tree=kind==='settings'?owner.api.renderer.pluginPage(owner.view,{},owner.api.usagePage):owner.view.render(owner.cx);}finally{reading=null;}return owner.tree;};
  consumers.push(owner);owner.render();return owner;
 }
 const settle=async()=>{let limit=100;while((jobs.length||dirty.size)&&limit--){while(jobs.length)await jobs.shift()();for(const c of [...dirty]){dirty.delete(c);c.render();}}assert.ok(limit>0,'Reactive rendering settles');};
 return {state,scope,entry,fresh,sibling,consumer,settle,jobs,dirty,get claims(){return claims;},get collects(){return collects;},setWire:value=>{wire=value;},failTransport:value=>{transportFailure=value;},hold:()=>{held={entered:deferred(),release:deferred()};return held;}};
}
for(const machine of [null,'pc2'])for(const provider of ['claude','codex'])for(const origin of ['manual','automatic'])for(const initiallyOpen of [false,true]) {
 const f=await fixture(machine,provider),summary=await f.consumer('summary'),settings=await f.consumer('settings');
 let dialog=initiallyOpen?await f.consumer('dialog'):null;
 const header=flatten(settings.tree).find(n=>n.attrs.accessibility_label?.[0]===`${provider==='claude'?'Claude':'Codex'}, collapsed. Expand`);
 header.attrs.on_click[0]({},settings.cx);await f.settle();
 if(dialog)assert.match(words(dialog.tree),/0%/);
 const before=f.collects,store=summary.api.store;
 if(origin==='automatic') {
  store.updatePreferences(machine,{automaticReset:true});store.refresh(machine,summary.cx,{force:true});
 }else {
  const result=await store.claimReset(machine,{provider,accountId:f.entry.account.id,organizationId:f.entry.account.organizationId,grantId:'grant'});
  assert.equal(result.result,'reset');await store.refreshAfterReset(machine,summary.cx,f.entry.id,result.epoch);
 }
 await f.settle();assert.equal(f.claims,1);
 if(!dialog){const reads=f.collects;dialog=await f.consumer('dialog');await f.settle();assert.equal(f.collects,reads,'Opening dialog starts no fresh read');}
 assert.match(words(summary.tree),/95%/,JSON.stringify({machine,provider,origin,initiallyOpen,keys:[...summary.keys],tree:summary.tree,cache:store.cache(machine)}));
 assert.match(words(dialog.tree),/95%/);assert.match(words(settings.tree),/1 available/);
 assert.equal(f.collects-before,origin==='automatic'?2:1,'One shared follow-up, not a read per consumer');
 assert.ok(dialog.keys.has(`custom.usage.${machine===null?'local':'remote:'+machine}.cache`));
 if(!process.env.USAGE_STORE_FIXTURE) {
  const other=machine===null?'pc2':null,peer=await f.consumer('dialog',other);await f.settle();assert.match(words(peer.tree),/95%/,'Known same-account peer uses the same fresh facts');
  const borrowed=peer.api.store.cache(other).reports.find(e=>e.id===f.entry.id);assert.equal(borrowed.actionRead,null,'Peer display publication grants no action authority');
 }
}
// Held pre-reset reply on another machine cannot restore old facts or lose siblings.
if(!process.env.USAGE_STORE_FIXTURE)for(const machine of [null,'pc2']) {
 const f=await fixture(machine,'codex'),summary=await f.consumer('summary'),other=machine===null?'pc2':null,peer=await f.consumer('dialog',other);await f.settle();
 const held=f.hold();peer.api.store.refresh(other,peer.cx,{force:true});const old=f.jobs.shift()();await held.entered.promise;
 const result=await summary.api.store.claimReset(machine,{provider:'codex',accountId:'fixture',grantId:'grant'});
 await summary.api.store.refreshAfterReset(machine,summary.cx,f.entry.id,result.epoch);await f.settle();
 assert.match(words(peer.tree),/95%/);held.release.resolve();await old;await f.settle();assert.match(words(peer.tree),/95%/);
 assert.equal(peer.api.store.cache(other).reports.find(e=>e.id===f.sibling.id).report.windows[0].usedPct,30);
}
if(!process.env.USAGE_STORE_FIXTURE) {
 // A read begun after confirmation but before the shared follow-up also cannot
 // overwrite a newer publication when its older server snapshot settles late.
 const f=await fixture(null,'codex'),summary=await f.consumer('summary'),peer=await f.consumer('dialog','pc2');await f.settle();
 const result=await summary.api.store.claimReset(null,{provider:'codex',accountId:'fixture',grantId:'grant'});
 f.setWire([f.entry,f.sibling]);const held=f.hold();peer.api.store.refresh('pc2',peer.cx,{force:true});const old=f.jobs.shift()();await held.entered.promise;
 f.setWire([f.fresh,f.sibling]);await summary.api.store.refreshAfterReset(null,summary.cx,f.entry.id,result.epoch);await f.settle();
 held.release.resolve();await old;await f.settle();assert.match(words(peer.tree),/95%/);
 f.state.set('custom.usage.generation',1);assert.equal(peer.api.store.cache('pc2').reports[0].report.windows[0].usedPct,5,'Enable-generation change cannot restore pre-reset peer data');
 // The next actual read may replace the display, never borrowing action evidence.
 summary.api.store.refresh(null,summary.cx,{force:true});await f.settle();assert.equal(f.claims,1);
}
if(!process.env.USAGE_STORE_FIXTURE)for(const machine of [null,'pc2']) {
 const f=await fixture(machine,'claude'),summary=await f.consumer('summary'),dialog=await f.consumer('dialog'),settings=await f.consumer('settings');await f.settle();
 const cacheKey=f.scope(machine)+'.cache',savedPins=JSON.stringify(summary.api.store.preferences(machine).pins);
 const unrelated={...f.entry,id:'other-organization',account:{...f.entry.account,organizationId:'different-org'}};
 f.state.set(cacheKey,{...f.state.get(cacheKey),reports:[...f.state.get(cacheKey).reports,unrelated]});
 const result=await summary.api.store.claimReset(machine,{provider:'claude',accountId:'fixture',organizationId:'org',grantId:'grant'});
 f.setWire([{...f.entry,report:{status:'error',error:'Synthetic follow-up refusal'}},f.sibling,unrelated]);
 await summary.api.store.refreshAfterReset(machine,summary.cx,f.entry.id,result.epoch);await f.settle();
 assert.match(words(dialog.tree),/Refresh required/);assert.match(words(dialog.tree),/Last known usage/);
 assert.equal(summary.api.store.cache(machine).reports[0].report.error,'Synthetic follow-up refusal');
 assert.doesNotMatch(words(settings.tree),/1 available/);
 assert.equal(summary.api.store.cache(machine).reports.find(e=>e.id===unrelated.id).report.windows[0].usedPct,100,'Different organization is untouched');
 assert.equal(JSON.stringify(summary.api.store.preferences(machine).pins),savedPins);assert.equal(f.claims,1,'Failed follow-up does not replay a reset');
}
if(!process.env.USAGE_STORE_FIXTURE)for(const machine of [null,'pc2'])for(const open of [false,true])for(const failure of [new Error('Synthetic transport exception'),{code:1,stdout:''},{code:0,stdout:'not-json'}]) {
 const f=await fixture(machine,'codex'),summary=await f.consumer('summary'),settings=await f.consumer('settings');
 let dialog=open?await f.consumer('dialog'):null;await f.settle();
 const result=await summary.api.store.claimReset(machine,{provider:'codex',accountId:'fixture',grantId:'grant'});
 f.failTransport(failure);await summary.api.store.refreshAfterReset(machine,summary.cx,f.entry.id,result.epoch);await f.settle();
 if(!dialog){const reads=f.collects;dialog=await f.consumer('dialog');await f.settle();assert.equal(f.collects,reads);}
 assert.match(find(summary.tree,'usage-summary-open').attrs.accessibility_label[0],/0% left/,'Failed follow-up retains the depleted quota, never a fabricated refill');
 assert.match(words(dialog.tree),/Last known usage/);assert.match(words(dialog.tree),/Refresh required/);
 const choice=settings.api.usagePage.fields.find(field=>field.key==='automatic-reset').checkboxGroups.groups(machine)[1].groups[0].options[0];
 assert.equal(choice.trailing,undefined);assert.equal(f.claims,1);
}
console.log(`PASS: independent reactive rendered consumers, local/remote Claude/Codex manual/automatic reset, dialog closed/open${process.env.USAGE_STORE_FIXTURE?' (baseline same-machine path)':' and peer/late-read/transport-failure/isolation coherence'}`);
