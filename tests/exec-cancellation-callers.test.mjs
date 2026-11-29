// Cancellation metadata must survive domain adapters, never become error UI.
import assert from 'node:assert/strict';
import {obsoleteExec} from '../src/integration/herdr/exec-admission.js';
import {loadMod} from '../tools/plugin-harness.mjs';
const cancelled=obsoleteExec(),fail=async()=>{throw cancelled;};
const base={checking:()=>false,appHome:()=>'/fixture',shared:()=>null,setShared(){},exec:fail,hc:fail};
{
 const {on,readFleetStatus,checkPlugin,privateAction}=await loadMod({host:base,entry:'export {on,readFleetStatus} from "./plugins/crew/plugin.js";export {checkPlugin} from "./plugins.js";export {privateAction} from "./plugins/api.js";'});
 for(const work of [()=>on('pc2',['read'],{read:true}),()=>readFleetStatus('pc2'),()=>checkPlugin({prerequisites:[{check:fail}]}),()=>privateAction('trello',{}, {})])await assert.rejects(work,e=>e===cancelled,'Adapter preserves the cancellation object');
 const real=await checkPlugin({prerequisites:[{check:async()=>{throw Error('Permission denied');}}]});assert.equal(real[0].status,'error');assert.equal(real[0].detail,'Permission denied');
}
{
 const notices=[];let error=cancelled;
 const reject=async()=>{throw error;},plugin={id:'cancel',name:'Cancellation fixture',hooks:{open:reject},events:{update:reject},transforms:{start:reject},gates:{launch:reject}};
 const api=await loadMod({host:{...base,shared:()=>({cancel:{enabled:true}}),notify:notice=>notices.push(notice)},modules:{'plugins/index.js':{default:[plugin]}},entry:'export {runPluginHook,pluginEvent,pluginTransform,pluginGate} from "./plugins.js";'});
 for(const work of [()=>api.runPluginHook('open',{}),()=>api.pluginTransform('start',[],{}),()=>api.pluginGate('launch')])await assert.rejects(work,e=>e===cancelled);
 api.pluginEvent('update');for(let i=0;i<10;i++)await Promise.resolve();assert.equal(notices.length,0,'No cancellation toast from plugin events or hooks');
 error=Error('Permission denied');api.pluginEvent('update');for(let i=0;i<10;i++)await Promise.resolve();assert.equal(notices.length,1,'Cancelled events do not suppress a later genuine failure');assert.equal(notices[0].body,'Permission denied');
}
{
 const {runtimeStatus,localStatus}=await loadMod({host:base,entry:'export {runtimeStatus,localStatus} from "./plugins/trello/actions.js";'});
 await assert.rejects(runtimeStatus({}),e=>e===cancelled);await assert.rejects(localStatus({}),e=>e===cancelled);
 const real=await loadMod({host:{...base,exec:async()=>{throw Error('Real transport failure');}},entry:'export {runtimeStatus} from "./plugins/trello/actions.js";'});
 assert.equal((await real.runtimeStatus({})).statusLabel,'Unavailable','Real setup failures retain their actionable status');
}
{
 let failure=cancelled;
 const {loadProfiles,cachedProfiles}=await loadMod({host:{...base,knownAgents:async()=>{throw failure;}},modules:{'profiles.js':'src/shared/profiles.js'},entry:'export {loadProfiles,cachedProfiles} from "./profiles.js";'});
 assert.deepEqual(Array.from(await loadProfiles('pc2')),Array.from(cachedProfiles('pc2')),'Profile supersession returns the safe current cache, not a failure');
 failure=Error('Real discovery failure');await assert.rejects(loadProfiles('pc2'),e=>e===failure);
}
{
 const jobs=[],view={};let calls=0;
 const {openBrowser}=await loadMod({host:{...base,settings:()=>({}),exec:async()=>{calls++;throw cancelled;}},modules:{
  'folder-browser.js':'src/features/settings/folder-browser.js','gpui-kit':{div(){},svg(){}},'gpui-base':{h_flex(){},v_flex(){},Popover:{}},
  'ui.js':{U:{},menuSurface(){},control(){},itemHover(){},emptyState(){},dropdownPlacement(){}},
  'settings-kit.js':{KIT:{picker:{height:400}},pickerHeader(){},pickerListHeight:()=>300,pickerFooter(){},changeCount(){}},
 },entry:'export {openBrowser} from "./folder-browser.js";'});
 const cx={spawn:fn=>jobs.push(fn(cx)),notify(){},sleep:async()=>{}};openBrowser(view,cx,'folders','pc2','/saved');await Promise.all(jobs);
 assert.equal(calls,1,'Cancellation cannot launch the missing-path fallback');assert.equal(view.folderBrowser.error,null);assert.equal(view.folderBrowser.loading,false);
}
{
 const state=new Map(),jobs=[],reports=[{id:'retained-report'}];let execute=fail;
 state.set('custom.usage.local.cache',{version:5,reports});
 const {refresh,cache}=await loadMod({host:{...base,shared:k=>state.get(k),setShared:(k,v)=>state.set(k,v),window:()=>({active:true}),exec:(...args)=>execute(...args),readTextFile:async()=> 'fixture bridge'},entry:'export {refresh,cache} from "./plugins/usage/store.js";'});
 const cx={spawn:fn=>jobs.push(fn(cx)),notify(){},sleep:async()=>{}};
 refresh(null,cx,{force:true});await Promise.all(jobs);
 assert.equal(cache(null).reports,reports);assert.equal(cache(null).error??null,null);assert.equal(cache(null).loading,false,'Cancelled collector releases only its own busy flag');
 let reject;execute=()=>new Promise((_resolve,no)=>reject=no);refresh(null,cx,{force:true});
 for(let i=0;i<20;i++)await Promise.resolve();assert.equal(typeof reject,'function');
 const newer={version:5,reports,loading:true,generation:0,request:'replacement',collectionRequest:'replacement',started:Date.now()};
 state.set('custom.usage.local.cache',newer);reject(cancelled);await Promise.all(jobs);
 assert.equal(state.get('custom.usage.local.cache'),newer,'Old cancellation cannot clear a replacement collector');
}
console.log('PASS cancellation remains typed through Crew, fleet, plugin checks, private actions and Trello; profiles, folder picker and Usage retain quiet last-good state');
