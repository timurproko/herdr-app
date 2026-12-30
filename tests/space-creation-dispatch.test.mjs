// Independent mod policies: actual sidebar handlers, native command pump and Start adapter.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createExecAdmission, EXEC_LEDGER } from '../src/integration/herdr/exec-admission.js';
function element(){const n={attrs:{},kids:[]};let p;p=new Proxy(n,{get:(o,k)=>k in o?o[k]:k==='then'?undefined:k==='when'?(v,f)=>v?f(p):p:k==='child'?v=>{n.kids.push(v);return p;}:k==='children'?v=>{n.kids.push(...v);return p;}:(...v)=>{n.attrs[k]=v;return p;}});return p;}
const find=(n,id)=>Array.isArray(n)?n.map(v=>find(v,id)).find(Boolean):n?.attrs?.id?.[0]===id?n:n?.kids?.map(v=>find(v,id)).find(Boolean);
export async function fixture({machine=null,populated=false,topology=false,platform='windows',showStartPage=true,exec:execute,onRun,sendFailure=false,dropDelivery=false}={}){
 let clock=1000,seq=0;const data=new Map([['custom.spaces.preferences',{version:1,closeOnLastTab:!showStartPage}]]),calls=[],notices=[],tasks=[],commands=[],waiters=[],timers=[];
 const world=topology?['coordinator','herdr-app','xrbuild'].map((id,i)=>({id,machine:'pc2',active:i===0,folder:'/remote',tabs:[{id:id+'-tab',active:true}]})):populated?[{id:'origin',machine,active:true,folder:'/captured',tabs:[{id:'original-tab',active:true}]}]:[];
 let members=world.flatMap(s=>s.tabs.map(t=>({tab:t.id,pane:t.id+'-pane',terminal:t.id+'-terminal',program:{agent:true}})));
 const ready=new Map([[null,'ready'],['pc2','ready']]);
 const host={spaces:()=>world,panes:()=>members,machines:()=>[...ready].map(([name,layout])=>({name,layout})),checking:()=>false,window:()=>({platform}),
  shared:k=>data.get(k),setShared:(k,v)=>data.set(k,JSON.parse(JSON.stringify(v))),notify:n=>notices.push(n),
  nextCommand:()=>commands.length?Promise.resolve(commands.shift()):new Promise(resolve=>waiters.push(resolve)),
  exec:async(...args)=>execute?execute(...args):({code:args[0]==='cmd.exe'&&platform!=='windows'?127:0,stdout:'custom-start-shell'}),
  run:(name,a)=>{calls.push([name,a]);if(name.startsWith('custom-tabs.')){if(sendFailure)throw Error('fixture: dispatch refused');if(dropDelivery)return;const c=name.slice('custom-tabs.'.length);waiters.length?waiters.shift()(c):commands.push(c);return;}
   if(name==='space.new'){const id='new-'+ ++seq,tab=id+'-shell';world.push({id,machine:a.machine||null,folder:a.folder,active:!world.some(s=>s.active),tabs:[{id:tab,name:a.tab,active:true}]});members.push({tab,pane:tab+'-pane',terminal:tab+'-terminal',program:{shell:true}});}
   else if(name==='tab.new'){const s=world.find(s=>s.id===a.space),tab=s.id+'-start';s.tabs.push({id:tab,name:'Start'});members.push({tab,pane:tab+'-pane',mod:a.mod});}
   else if(name==='tab.close'){const s=world.find(s=>s.tabs.some(t=>t.id===a.id));assert.ok(s.tabs.length>1,'Start is present before shell close');s.tabs=s.tabs.filter(t=>t.id!==a.id);members=members.filter(p=>p.tab!==a.id);}
   else if(name==='space.select')world.forEach(s=>s.active=s.id===a.id);
   else if(name==='tab.rename')world.flatMap(s=>s.tabs).find(t=>t.id===a.id).name=a.name;
   else assert.fail('Unexpected native command '+name);
   onRun?.(name,a,world);
  }};
 const defaults={...host,View:class{},div:element,svg:element,h_flex:element,v_flex:element,U:{row:28,control:28,insetControl:24},INLINE_RENAME:{actionGap:2},
  slot:e=>element().child(e),railCentre:e=>e.w(28).self_center(),reorder:()=>({active:false,guard:f=>f,click:f=>f,control:e=>e}),iconButton:(_t,p)=>element().id(p.id).on_click(p.onClick),sidebarSectionHeader:(_t,p)=>element().id(p.id).children(p.children??[]),sidebarDisclosure:element,spaceDirectory:s=>({cwd:s.folder})};
 const actual=new Set(['src/features/spaces/main.js','src/shared/space-actions.js','src/shared/space-preferences.js','src/shared/space-creation-state.js','src/features/tabs/space-creation.js','src/features/tabs/rename-keys.js']);
 async function policy(){const storage=new Map(),context=vm.createContext({sessionStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},Date:class extends Date{static now(){return clock;}},Math,window:{refresh(){}}}),cache=new Map();
  async function load(file){if(cache.has(file))return cache.get(file);const source=fs.readFileSync(file,'utf8'),m=new vm.SourceTextModule(source,{context});cache.set(file,m);
   const imports=new Map([...source.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"]([^'"]+)['"]/g)].map(x=>[x[2],x[1].split(',').map(s=>s.trim().split(/\s+as\s+/)[0])]));
   await m.link(async name=>{let target=path.posix.normalize(path.posix.join(path.posix.dirname(file),name));if(['./space-actions.js','./space-preferences.js','./space-creation-state.js'].includes(name))target='src/shared/'+name.slice(2);if(actual.has(target))return load(target);
    const keys=[...new Set([...(imports.get(name)??[]),...(name==='./host.js'?Object.keys(host):[])])],values=Object.fromEntries(keys.map(k=>[k,k in defaults?defaults[k]:()=>false]));return new vm.SyntheticModule(keys,function(){for(const[k,v]of Object.entries(values))this.setExport(k,v);},{context});});return m;}
  return {storage,async get(file){const m=await load(file);if(m.status!=='evaluated')await m.evaluate();return m.namespace;}};
 }
 const sidebar=await policy(),tabs=await policy();const cx={notify(){},spawn:f=>{const task={f,done:false};tasks.push(task);return task;},sleep:async ms=>{clock+=ms;},timer:{every:(ms,f)=>timers.push(f)}};
 const service=await tabs.get('src/features/tabs/space-creation.js'),owner={};
 const tick=()=>service.startSpaceCreations(owner,cx);tick();
 // Start the real existing command reader, not a competing test-only router.
 const keys=await tabs.get('src/features/tabs/rename-keys.js');keys.startRenameKeys(cx);
 const pump=tasks.shift();pump.f(cx); // parked at native nextCommand; deliberately not awaited
 const Spaces=(await sidebar.get('src/features/spaces/main.js')).default,s=new Spaces();Object.assign(s,{machines:[{name:'pc2',state:'connected'}],reconnecting:{},folded:new Set(),rebuilt:()=>false});
 const click=(entry='header',target=machine)=>{const compact=entry==='compact',rows=world.filter(w=>(w.machine??null)===target).map(w=>({w}));const tree=s.groupRows(target,rows,compact,{},()=>element(),()=>false,()=>element());const id=`machine-${entry==='header'?'add':'new'}-${target??'local'}`;assert.ok(find(tree,id),id);find(tree,id).attrs.on_click[0]();};
 const drain=async()=>{for(let i=0;i<30;i++){await Promise.resolve();while(tasks.length){const task=tasks.shift();await task.f(cx);task.done=true;}tick();}};
 const state=await sidebar.get('src/shared/space-creation-state.js');
 return {click,drain,tick,cx,service,owner,sidebar,tabs,state,calls,notices,data,world,ready,commands,newPolicy:policy,abandon:()=>tasks.splice(0),advance:ms=>{clock+=ms;},time:()=>clock};
}
for(const machine of [null,'pc2'])for(const populated of [false,true])for(const entry of populated?['header','compact']:['header','row','compact']){
 const h=await fixture({machine,populated});h.click(entry);await h.drain();
 assert.equal(h.calls.filter(([name])=>name==='space.new').length,1,`${machine??'local'} ${entry}: click reaches Tabs across policies`);
 const created=h.world.find(s=>s.id.startsWith('new-'));assert.equal(created.machine,machine);assert.equal(created.tabs.length,1);assert.equal(created.tabs[0].name,'Start');assert.equal(created.folder,populated?'/captured':undefined);assert.equal(h.notices.length,0);
 assert.notEqual(h.sidebar.storage,h.tabs.storage);
}
// The 250ms tick need not invalidate other mods while a receiver lease is live.
{
 const h=await fixture(),key=h.state.SPACE_CREATION_LEDGER,first=h.data.get(key);
 for(let i=0;i<4;i++){h.advance(250);h.tick();assert.equal(h.data.get(key),first,'Healthy idle ticks publish no shared state');}
 h.advance(250);h.tick();const renewed=h.data.get(key);
 assert.equal(renewed.receiver.id,first.receiver.id);assert.equal(renewed.receiver.until,h.time()+2000);
 h.click();await h.drain();assert.equal(h.calls.filter(([name])=>name==='space.new').length,1,'Coalescing the idle lease keeps the live receiver usable');
}
// OFF (including missing/legacy-true data) is the native pre-Start path.
for(const machine of [null,'pc2'])for(const populated of [false,true])for(const entry of populated?['header','compact']:['header','row','compact'])for(const absent of [false,true]) {
 const h=await fixture({machine,populated,showStartPage:false,exec:()=>assert.fail('OFF must not probe a platform')});
 if(absent)h.data.delete('custom.spaces.preferences');
 h.advance(3000); // No live Start receiver is needed.
 h.click(entry);await h.drain();
 assert.equal(h.calls.length,1);
 assert.deepEqual(JSON.parse(JSON.stringify(h.calls[0])),['space.new',{machine:machine??'',...(populated?{folder:'/captured'}:{})}]);
 const created=h.world.find(s=>s.id.startsWith('new-'));
 assert.equal(created.tabs.length,1);assert.equal(created.tabs[0].name,undefined);
 assert.equal(h.notices.length,0);
}
for(const machine of [null,'pc2'])for(const failure of ['machine','full','native']) {
 const h=await fixture({machine,showStartPage:false,onRun:name=>{if(failure==='native'&&name==='space.new')throw Error('uncertain native dispatch');}});
 if(failure==='machine')h.ready.set(machine,'unavailable');
 if(failure==='full'){const state=h.state.creationProgress();state.requests=Array.from({length:16},(_,i)=>({token:'pending-'+i,receiver:state.receiver.id,phase:'starting',until:h.time()+45000}));h.state.saveCreationProgress(state);}
 h.click();await h.drain();
 assert.equal(h.calls.filter(([name])=>name==='space.new').length,failure==='machine'?0:1);
 assert.equal(h.notices.length,failure==='full'?0:1,'OFF ignores Start queue saturation but explains native/machine refusal');
 assert.equal(h.calls.some(([name])=>name.startsWith('custom-tabs.')),false,'No submitted creation is replayed through Start');
}
for(const machine of [null,'pc2']) {
 let h;h=await fixture({machine,onRun:(name,_args,world)=>{if(['space.new','tab.new'].includes(name))assert.equal(h.state.creatingSpace(world.at(-1)),true,'Independent lifecycle sees swap protection');}});
 h.click();h.click();await h.drain();assert.equal(h.calls.filter(([n])=>n==='space.new').length,1);assert.match(h.notices[0].body,/already being opened/);
 // A replayed native command does not execute another creation.
 const command=h.calls.find(([n])=>n.startsWith('custom-tabs.'))[0].slice('custom-tabs.'.length);
 h.service.routeSpaceCreation(command,h.cx);await h.drain();assert.equal(h.calls.filter(([n])=>n==='space.new').length,1);
}
for(const machine of [null,'pc2']) {
 const h=await fixture({machine,populated:true});h.click();h.world[0].folder='/changed';h.world[0].active=false;
 h.world.push({id:'later-focus',machine:null,active:true,tabs:[{id:'later-tab',active:true}]});await h.drain();
 assert.equal(h.world.find(s=>s.id.startsWith('new-')).folder,'/captured');assert.equal(h.world.find(s=>s.active).id,'later-focus','Delivery cannot retarget later focus');
}
for(const machine of [null,'pc2']) {
 const h=await fixture({machine});h.click();
 h.data.set('custom.spaces.preferences',{version:1,closeOnLastTab:true});
 await h.drain();
 assert.equal(h.world.find(s=>s.id.startsWith('new-')).tabs[0].name,'Start','Accepted ON intent retains its guarded swap after toggle OFF');
 h.click();await h.drain();
 const native=h.calls.filter(([name])=>name==='space.new');
 assert.equal(native.length,2);assert.equal(native[1][1].argv,undefined,'The next click immediately observes OFF');
 assert.equal(h.notices.length,0);
}
for(const reason of ['machine','receiver','full','send','storage']) {
 const h=await fixture({machine:'pc2',sendFailure:reason==='send'});
 if(reason==='machine')h.ready.set('pc2','unavailable');
 if(reason==='receiver')h.advance(3000);
 if(reason==='full'){const state=h.state.creationProgress();state.requests=Array.from({length:16},(_,i)=>({token:'pending-'+i,key:'key-'+i,receiver:state.receiver.id,phase:'queued',until:h.time()+45000}));h.state.saveCreationProgress(state);}
 if(reason==='storage')h.tabs.storage.set=()=>{throw Error('fixture: storage unavailable');};
 h.click();await h.drain();assert.equal(h.calls.filter(([n])=>n==='space.new').length,0,reason);assert.equal(h.notices.length,1,reason);assert.ok(h.notices[0].body.length<100);
}
{
 const h=await fixture();h.click(); // Request exists, but consumer has not received it yet.
 const restarted=await h.newPolicy(),service=await restarted.get('src/features/tabs/space-creation.js');
 h.advance(2100);service.startSpaceCreations({},h.cx);
 const command=h.calls[0][0].slice('custom-tabs.'.length);service.routeSpaceCreation(command,h.cx);
 assert.equal(h.calls.filter(([n])=>n==='space.new').length,0,'Restart cannot execute old intent');assert.equal(h.notices.length,1);
}
for(const machine of [null,'pc2'])for(const entry of ['header','row','compact'])for(const mode of ['slots','refusal','permanent','permanent-no-tick']) {
 let h,attempts=0,waits=0;const probes=[];
 const admission=createExecAdmission({read:k=>h.data.get(k),write:(k,v)=>h.data.set(k,structuredClone(v)),now:()=>h.time(),sleep:async ms=>{
  h.advance(ms);waits++;if(mode==='slots'&&waits===3){const s=h.data.get(EXEC_LEDGER);s.active=[];h.data.set(EXEC_LEDGER,s);}if(mode!=='permanent-no-tick')h.tick();
 }});
 h=await fixture({machine,topology:machine===null,platform:null,exec:(command,args,options)=>{probes.push({command,options});return admission(()=>{attempts++;
  if(mode.startsWith('permanent')||mode==='refusal'&&attempts<=3)throw Error("'herdr.exec': 16 execs are running already");
  return {code:0,stdout:'custom-start-shell',stderr:''};},[command,args],options);}});
 // The local zero-space fixture also has the screenshot's remote coordinator and two children.
 if(mode==='slots')h.data.set(EXEC_LEDGER,{version:1,sequence:8,waiting:[],active:Array.from({length:8},(_,i)=>({id:String(i),expires:h.time()+60000}))});
 h.click(entry);await h.drain();
 const creations=h.calls.filter(([name])=>name==='space.new');
 if(mode.startsWith('permanent')){assert.equal(creations.length,0);assert.equal(h.notices.length,1);assert.ok(h.time()<=47000,'Preparation has a finite busy deadline');}
 else {assert.equal(creations.length,1);assert.equal(creations[0][1].argv[0],'cmd.exe','Capacity refusal cannot choose POSIX on a Windows target');assert.equal(h.notices.length,0);}
 assert.ok(probes.every(p=>p.options.read===true && typeof p.options.current==='function'),'Platform checks are current-request reads');
 assert.ok(probes.every(p=>p.command==='cmd.exe'),'No POSIX fallback after inconclusive capacity refusal');
 assert.ok(!JSON.stringify(h.notices).includes('execs are running already'));
 assert.equal(h.world.filter(s=>s.id==='coordinator'||s.id==='herdr-app'||s.id==='xrbuild').length,machine===null?3:0,'Existing screenshot work is retained');
}
{
 const h=await fixture();h.click();const copy=await h.newPolicy(),service=await copy.get('src/features/tabs/space-creation.js');
 service.startSpaceCreations({},h.cx);service.routeSpaceCreation(h.calls[0][0].slice('custom-tabs.'.length),h.cx);
 await h.drain();assert.equal(h.calls.filter(([n])=>n==='space.new').length,1,'Duplicate mounted policy cannot steal or replay another owner request');assert.equal(h.notices.length,0);
}
{
 let h;const admission=createExecAdmission({read:k=>h.data.get(k),write:(k,v)=>h.data.set(k,v),now:()=>h.time(),sleep:async ms=>h.advance(ms)}),probes=[];
 h=await fixture({machine:'pc2',exec:(command,args,options)=>{probes.push(command);return admission(()=>({code:127,stdout:'',stderr:'16 execs are running already'}),[command,args],options);}});
 h.click();await h.drain();assert.deepEqual(probes,['cmd.exe'],'Sanitized child refusal with code 127 is not command-not-found');assert.equal(h.notices.length,1);assert.equal(h.calls.filter(([n])=>n==='space.new').length,0);
}
for(const dropped of [true,false]) {
 const h=await fixture({machine:'pc2',dropDelivery:dropped});h.click();
 for(let i=0;i<8;i++)await Promise.resolve();
 const abandoned=h.abandon();h.advance(46000);h.tick();h.tick();
 assert.equal(h.notices.length,1,'Unacknowledged or abandoned requests get one short reason');
 for(const task of abandoned)await task.f(h.cx);
 await h.drain();assert.equal(h.calls.filter(([n])=>n==='space.new').length,0,'Late continuation never replays expired intent');assert.equal(h.notices.length,1);
}
{
 let release;const pending=new Promise(resolve=>{release=resolve;});
 const h=await fixture({machine:'pc2',exec:()=>pending});h.click();for(let i=0;i<8;i++)await Promise.resolve();
 const task=h.abandon()[0],running=task.f(h.cx);for(let i=0;i<8;i++)await Promise.resolve();
 h.advance(46000);h.tick();assert.equal(h.notices.length,1,'Dispatched but hung read gets a lifecycle reason without finally');
 release({code:0,stdout:''});await running;await h.drain();assert.equal(h.calls.filter(([n])=>n==='space.new').length,0);assert.equal(h.notices.length,1);
}
{
 const h=await fixture({onRun:name=>{if(name==='space.new')throw Error("'herdr.exec': 16 execs are running already");}});h.click();await h.drain();
 assert.equal(h.calls.filter(([n])=>n==='space.new').length,1,'Uncertain submitted creation is never replayed');assert.equal(h.notices[0].body,'App is busy. Try again shortly.');
}
{
 const h=await fixture({dropDelivery:true});h.click();h.advance(46000);
 // A click just before the lifecycle tick must not erase the old unexplained token.
 const state=h.state.creationProgress();state.receiver.until=h.time()+2000;h.state.saveCreationProgress(state);
 const action=await h.sidebar.get('src/shared/space-actions.js');action.requestSpaceStart({machine:'pc2'});h.tick();
 assert.equal(h.notices.length,1);assert.match(h.notices[0].body,/interrupted/);
}
console.log('PASS: separate-policy local/remote entry points, screenshot topology, eight busy reservations, native capacity retries, finite busy deadlines, short refusals, one-shot swap protection and interrupted/restart no-replay');
