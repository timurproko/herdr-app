// Real Settings refresh controllers + shared feedback UI, with cached/read-only fixtures.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
function element(){const node={attrs:{},kids:[]};let el;el=new Proxy(node,{get:(o,k)=>k in o?o[k]:k==='when'?(yes,fn)=>yes?fn(el):el:k==='child'?v=>{o.kids.push(v);return el;}:(...args)=>{o.attrs[k]=args;return el;}});return el;}
const shell={key:'bash',name:'Bash',run:['bash']};
const facts={platform:'windows',running:true,elevated:false,supported:true,savedMode:'standard',remember:false};
const context=vm.createContext({}),cache=new Map();
const noop=()=>{};
let relaunch=null;
const profiles={applyProfileVisibility:(_machine,items)=>items,cachedProfiles:()=>[],composeProfiles:()=>[],loadProfiles:async()=>[{key:'a1',available:true}],
  cachedTerminalShells:()=>[shell],warmTerminalShells:async()=>[shell],loadTerminalShells:async()=>[shell]};
for(const name of ['updateProfile','addProfile','removeProfile','moveProfile','validateProfile','composeTerminals','selectedTerminal','updateTerminal','moveTerminal','validateTerminal','profileConfig','selectTerminalShell'])profiles[name]=noop;
const mocks={
  'gpui-kit':{div:element,svg:element,image:element},
  'gpui-base':{h_flex:element,v_flex:element,Input:{},InputState:{},Popup:{},Popover:{},Scrollbar:{vertical:element}},
  './host.js':{settings:()=>({}),window:()=>({platform:'windows'}),machines:()=>[],openOverlay:()=>assert.fail('Refresh opens no dialogs'),appHome:()=>'/fixture',shared:()=>relaunch,setShared:(_key,value)=>{assert.ok(relaunch);relaunch=value;},
    exec:async(_command,args)=>{
      const {request}=JSON.parse(args.at(-1));
      if(request.action==='status'&&relaunch)return {code:0,stdout:JSON.stringify({request:request.request,state:relaunch.outcome})};
      assert.equal(request.action,'inspect');return{code:0,stdout:JSON.stringify(facts)};
    }},
  './profiles.js':profiles,
  './profile-drag.js':Object.fromEntries(['cancelProfileDrag','startProfileDrag','overProfileDrag','finishProfileDrag'].map(name=>[name,noop])),
  './terminal-drag.js':Object.fromEntries(['cancelTerminalDrag','terminalDragValid','startTerminalDrag','overTerminalDrag','finishTerminalDrag'].map(name=>[name,noop])),
  './modal-layout.js':{M:{bodyInset:16},...Object.fromEntries(['sectionAction','sectionRow','sectionStack','editorActionButton'].map(name=>[name,noop]))},
  './settings-kit.js':{settingsSectionRow:(_t,el)=>el.pr(14)},
  './plugins.js':{pluginById:()=>null,pluginIsEnabled:()=>false,pluginSetting:()=>null},
};
function moduleFor(file){if(!cache.has(file))cache.set(file,new vm.SourceTextModule(fs.readFileSync(file,'utf8'),{context,identifier:file}));return cache.get(file);}
const main=new vm.SourceTextModule('import * as p from "./profiles-ui.js"; import * as t from "./terminals-ui.js"; import * as c from "./permissions.js"; import * as ui from "./ui.js"; export {p,t,c,ui};',{context});
await main.link(name=>{
  if(mocks[name]){const key=`mock:${name}`;if(!cache.has(key))cache.set(key,new vm.SyntheticModule(Object.keys(mocks[name]),function(){for(const[k,v]of Object.entries(mocks[name]))this.setExport(k,v);},{context}));return cache.get(key);}
  // Shared ui files are packaged into Settings from src/ui (customization.json).
  return moduleFor(['./ui.js','./reorder.js'].includes(name)?path.join(root,'src/ui',name.slice(2)):path.join(root,'src/features/settings',name));
});
await main.evaluate();
const {p,t,c,ui}=main.namespace;
const source=fs.readFileSync(path.join(root,'src/features/settings/main.js'),'utf8').replace(/^import .*\r?\n/gm,'').replace('export default class Settings','class Settings');
const Settings=vm.runInNewContext(source+'\nSettings',{...ui,...p,...t,...c,View:class{},h_flex:element,settingsSections:()=>[],window:()=>({}),pluginPageRefresh:()=>null});
for(const [section,id,reload]of [['profiles','st-profile-refresh',p.reloadProfiles],['terminals','st-terminal-refresh',t.reloadTerminals],['core','st-core-refresh',c.reloadPermissions]]){
  const owner=Object.assign(new Settings(),{section,profileMachine:null,profileSerial:0,profileShells:[shell],profileShellMachine:null,profileShellLoading:false,permissionDrafts:new Map(),permissionPolls:new Set(),machineSection:()=>true,machinePicker:element});
  let clock=0;const timers=[],jobs=[];
  const cx={notify(){},stop_propagation(){},spawn:fn=>jobs.push(fn),timer:{after:(ms,fn)=>{assert.equal(ms,600);const timer={at:clock+ms,fn,cancelled:false};timers.push(timer);return{cancel:()=>{timer.cancelled=true;}};}}};
  const advance=ms=>{clock+=ms;for(let i=0;i<timers.length;){if(timers[i].at<=clock){const timer=timers.splice(i,1)[0];if(!timer.cancelled)timer.fn(cx);}else i++;}};
  const drain=async()=>{while(jobs.length)await jobs.shift()(cx);};
  const busy=()=>Boolean(section==='profiles'?owner.profileLoading:section==='terminals'?owner.profileShellLoading:owner.terminalPermissions?.get(owner.profileMachine)?.loading);
  const button=()=>owner.headerTools({}).kids.find(node=>node.attrs.id?.[0]===id);
  const check=expected=>{assert.equal(button().attrs.tooltip,undefined);assert.ok(button().attrs.accessibility_label[0]);assert.equal(button().attrs.disabled[0],expected,section);assert.equal(button().kids[0].attrs.spin?.[0],expected?900:undefined,section);};

  // Initial entry, including warm terminal caches which never set the real loading flag.
  reload(owner,cx);check(true);await drain();assert.equal(busy(),false);check(true);
  if(section==='profiles')assert.equal(owner.profileItems[0].available,true,'Fresh profiles are applied immediately');
  if(section==='terminals')assert.equal(owner.profileShells[0],shell,'Warm cached terminals remain visible');
  if(section==='core')assert.equal(owner.terminalPermissions.get(null).result.running,true,'Core facts update without a fake delay');
  advance(599);check(true);advance(1);check(false);

  // Leaving and returning to this already-loaded section restarts feedback.
  owner.section='look';advance(50);owner.section=section;reload(owner,cx);await drain();check(true);
  advance(300);owner.section='look';owner.section=section;reload(owner,cx);await drain();
  advance(300);check(true); // The first entry's original deadline must not clear this hold.
  advance(299);check(true);advance(1);check(false);

  // Explicit header refresh keeps duplicate-click protection and the same minimum.
  const original=button();original.attrs.on_click[0]({},cx);const count=jobs.length;
  original.attrs.on_click[0]({},cx);assert.equal(jobs.length,count);await drain();check(true);
  advance(600);check(false);

  // A different machine does not inherit old feedback, but its own reload gets 600ms.
  reload(owner,cx);await drain();advance(300);owner.profileMachine='pc2';check(false);
  reload(owner,cx);await drain();advance(300);check(true);advance(300);check(false);
  const scheduled=timers.length;button();button();assert.equal(timers.length,scheduled,'Rendering never schedules a feedback timer');
  if(section==='core')for(const outcome of ['complete','failed']) {
    relaunch={request:`poll-${outcome}`,state:'restarting',started:Date.now()-3000,outcome};
    c.pollPermissionRelaunch(owner,cx);await jobs.shift()(cx);
    assert.equal(busy(),true,'Poll completion starts a fresh inspection');
    const quiet=button();assert.equal(quiet.attrs.disabled[0],true);
    assert.equal(quiet.attrs.opacity,undefined);assert.equal(quiet.kids[0].attrs.spin,undefined);
    quiet.attrs.on_click[0]({},cx);assert.equal(jobs.length,1);
    await drain();check(false);assert.equal(timers.length,scheduled,'Reconciliation starts no feedback timer');
  }
}
// Intelligence opens immediately, with busy controlled by the active read.
{
  const owner=Object.assign(new Settings(),{section:'intelligence',machineSection:()=>true,machinePicker:element});
  const timers=[];let calls=0;
  const cx={notify(){},stop_propagation(){},timer:{after(ms,fn){assert.equal(ms,600);timers.push(fn);}}};
  const enter=machine=>owner.modelPage={machine,def:{refresh:'Refresh models'},busy:true,refresh(){calls++;this.busy=true;}};
  const button=()=>owner.headerTools({}).kids.find(n=>n.attrs.id?.[0]==='st-models-refresh');
  const click=node=>node.attrs.on_click[0]({},cx);
  function check(busy){
    const node=button();assert.equal(node.attrs.disabled[0],busy);
    assert.equal(node.kids[0].attrs.spin?.[0],busy?900:undefined);
    assert.equal(node.attrs.accessibility_label[0],'Refresh models');
  }
  const first=enter(null);check(true);click(button());assert.equal(calls,0);
  first.busy=false;check(false);assert.equal(timers.length,0);
  const original=button();click(original);click(original);check(true);assert.equal(calls,1);
  first.busy=false;check(true);timers.shift()(cx);check(false);
  click(button());timers.shift()(cx);check(true); // Slow read outlives the minimum.
  const second=enter('remote');first.busy=false;check(true);
  second.error='Read failed';second.busy=false;check(false);
  click(button());check(true);
  const reopened=enter('remote');reopened.busy=false;check(false);
  timers.shift()(cx);check(false);
}
console.log('PASS: Intelligence, Profiles/Terminals/Core entry, cached re-entry, machine changes, manual clicks and immediate real results');
