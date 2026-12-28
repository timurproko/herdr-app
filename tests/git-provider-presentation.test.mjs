import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
const plain=value=>JSON.parse(JSON.stringify(value));
const freeze=value=>{if(value&&typeof value==='object'){for(const child of Object.values(value))freeze(child);Object.freeze(value);}return value;};
const state={'custom.plugins':{crew:{enabled:true}},'custom.spaces.preferences':{connectFleetToCoordinator:true},'custom.fleet.generation':7};
const groups=[{id:'coordinator',active:true,tabs:[{id:'c',active:true}]},{id:'fm-crew-home',tabs:[{id:'w'}]}];
const all=[{tab:'c',pane:'cp',terminal:'owner',cwd:'D:/repo'},{tab:'w',pane:'wp',terminal:'worker'}];
const list=[{address:'owner',state:'live',labels:{'custom.crew.home':'1'}},{address:'worker',state:'live',labels:{'crew.task':'ship','crew.home':'home','herdr.space':'fm-crew-home'}}];
const hosts=[{name:null,layout:'ready'}],status={home:'C:/crew-home/.crew',owner:{terminal:'owner',live:true},tasks:[{id:'ship',terminal:'worker',state:'working',pr:'https://github.com/example/repo/pull/109'}]};
const disk=new Map(),jobs=[];let release,hold=true,reads=0,writes=0,fileReads=0,fileWrites=0,collections=0;
const response=()=>({code:0,stdout:JSON.stringify({code:0,stdout:Buffer.from(JSON.stringify(status)).toString('base64'),stderr:''})});
const host={shared:key=>state[key],setShared:(key,value)=>{writes++;state[key]=plain(value);},
  spaces:()=>{collections++;return groups;},panes:()=>{collections++;return all;},terminals:()=>{collections++;return list;},machines:()=>{collections++;return hosts;},
  checking:()=>false,appHome:()=>'/disposable-memory-only',
  readTextFile:async path=>{fileReads++;return disk.get(path)??null;},writeTextFile:async(path,text)=>{fileWrites++;disk.set(path,text);},
  hc:()=>{reads++;return hold?new Promise(resolve=>{release=()=>resolve(response());}):Promise.resolve(response());},
  exec(){assert.fail('A provider identity projection cannot start Git/process IO');},notify(){}};
const cx={spawn(fn){const task=Promise.resolve().then(()=>fn(cx));jobs.push(task);return task;},notify(){}};
const options={mod:'custom-changes',host,modules:{'directory.js':{paneDirectory:pane=>({cwd:pane?.cwd??null})}},
  entry:'export * as r from "./plugins.js";export * as d from "./plugins/crew/fleet-diagnostics.js";export {fleetPullContext} from "./plugins/crew/fleet.js";'};
const owner=await loadMod(options);
owner.r.pluginEvent('spaces.refresh',{cx,force:true});for(let i=0;i<32;i++)await Promise.resolve();assert.equal(typeof release,'function');
// A separate mod copy has not witnessed this running verification. Merely
// painting a passive identity must not register that witness for later actions.
const consumer=await loadMod(options),snapshot=freeze(plain({groups,all,list,hosts}));
const before={reads,writes,fileReads,fileWrites,collections};
const projection=consumer.r.pluginPullPresentations(['coordinator','fm-crew-home'],{snapshot});
assert.equal(projection.coordinator.displayOnly,true);assert.equal(projection.coordinator.stale,true);assert.equal(projection['fm-crew-home'],null);
assert.deepEqual({reads,writes,fileReads,fileWrites,collections},before,'A frozen-input batch makes no native collections, IO, publication or persistence calls');
release();while(jobs.length)await Promise.all(jobs.splice(0));await owner.d.flushFleetLog();
assert.equal(consumer.r.pluginPullContext('coordinator'),null,'A passive peek must not turn the completed persisted token into runtime verification');
// The existing lifecycle verification, not a frame or cached projection, gives
// this consumer its own current proof.
consumer.r.pluginEvent('workspace.context.refresh',{cx,space:'coordinator'});while(jobs.length)await Promise.all(jobs.splice(0));
const readCount=reads;owner.r.pluginEvent('spaces.refresh',{cx});for(let i=0;i<32;i++)await Promise.resolve();
assert.equal(reads,readCount+1,'Only the existing recurring Spaces owner performs requested verification');
assert.equal(consumer.r.pluginPullContext('coordinator'),null,'A controller/lifecycle query witnesses the active verification, not an old display');
release();while(jobs.length)await Promise.all(jobs.splice(0));await consumer.d.flushFleetLog();
const verified=consumer.r.pluginPullContext('coordinator');assert.ok(verified&&!verified.stale);assert.equal(verified.links[0].url,status.tasks[0].pr);
const warm=consumer.r.pluginPullPresentations(['coordinator'],{snapshot}).coordinator;
assert.equal(warm.scope,verified.scope);assert.equal(warm.displayOnly,true);
let paintToken,queued;
consumer.r.withPullTopology((_topology,token)=>{
 paintToken=token;
 assert.equal(consumer.r.pluginPaintPullContext('coordinator',{token}).scope,verified.scope);
 queued=Promise.resolve().then(()=>consumer.r.pluginPaintPullContext('coordinator',{token}));
});
assert.equal(consumer.r.pluginPaintPullContext('coordinator',{token:paintToken}),null,'A later call cannot reuse a paint lease');
// The public live API deliberately has no prepared-native-input override.
list[0]={...list[0],address:'replacement'};all[0]={...all[0],terminal:'replacement'};
assert.equal(consumer.r.pluginPullContext('coordinator'),null);
assert.equal(consumer.r.pluginPullContext('coordinator',{snapshot}),null,'The registry cannot pass captured collections into a live lookup');
assert.equal(await queued,null,'A task cannot use the old paint lease after owner replacement');
assert.equal(consumer.fleetPullContext('coordinator',{snapshot,observe:false,contexts:[warm]}),null,'A captured native model cannot grant later live authority');
assert.equal(consumer.r.pluginPullPresentations(['coordinator'],{snapshot}).coordinator.scope,warm.scope,'Old captured display remains values only');
const current=consumer.r.pluginPullPresentations(['coordinator'],{snapshot:freeze(plain({groups,all,list,hosts}))}).coordinator;
assert.notEqual(current.scope,warm.scope,'A replacement owner cannot inherit a cached home scope');
const fake={id:'fake',defaultEnabled:true,pullContextRevision:()=>3,pullContext:()=>({kind:'tasks',scope:'display',links:[],displayOnly:true}),pullPresentationContexts:({spaces})=>spaces.map(()=>({kind:'tasks',scope:'display',links:[]}))};
const registry=await loadMod({host:{shared:()=>null},modules:{'plugins/index.js':{default:[fake]}},entry:'export * from "./plugins.js";'});
assert.equal(registry.pluginPullContext('space'),null,'The live registry rejects display-only contributions');
assert.equal(registry.pluginPullPresentations(['space'],{snapshot:{}}).space.displayOnly,true);
assert.equal(registry.pluginPullRevisions().fake,3);
console.log('PASS passive provider input batches: captured collections only, zero work/publication/persistence, no witness promotion, fresh live guards and replacement-owner isolation');
