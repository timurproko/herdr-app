import assert from 'node:assert/strict';
import {EntryAdapter,entryIdentity,entryKey} from '../src/plugins/git/mod/entry-adapter.js';
import {projectRepositoryEntry} from '../src/plugins/git/mod/entry-projection.js';
import {snapshotValue} from '../src/plugins/git/mod/snapshot-values.js';
import {recoverFrame,framePart} from '../src/plugins/git/mod/frame-recovery.js';

const old=entryIdentity({cwd:'/repo',on:'pc2',terminal:'pc2/old',space:'s',tab:'old'});
const next=entryIdentity({...old,terminal:'pc2/new',tab:'new'});
const seed=[{number:3,state:'open',title:'Painted source'}];
const published=snapshotValue({identity:old,painted:true,committed:true,rows:seed,pinned:seed[0],busy:false});
const rows=published.rows;
// Drive the actual production selector with value facts and a native receipt,
// rather than retaining the superseded prototype catch-up implementation.
const catchingUp=(publication,place)=>{
  const scope=JSON.stringify([publication.identity.cwd,publication.identity.on]);
  const same=entryKey(publication.identity)===entryKey(place);
  return projectRepositoryEntry({target:place,view:'open',context:scope,
    current:{root:publication.identity.cwd,repo:{name:'owner/repo'},generation:0,committed:publication.committed,pulls:{open:publication.rows,closed:[]}},
    association:{known:same,number:same?publication.pinned?.number:null},catchingUp:!same,
    previous:publication.painted?{context:scope,repo:'owner/repo',state:'open',generation:0,rows:publication.rows,pinned:publication.pinned}:null});
};
const prior=JSON.stringify(published),matching=catchingUp(published,old);
assert.equal(matching.rows[0],published.rows[0],'Unchanged consumption structurally shares immutable row values');
assert.equal(matching.refresh.disabled,false);
const retained=catchingUp(published,next);
assert.equal(retained.rows,rows);
assert.equal(retained.pinned,rows[0],'Destination tab cannot change the painted source pin');
assert.equal(retained.cold,false);
assert.equal(retained.refresh.disabled,true);
assert.equal(retained.refresh.busy,true);
assert.equal(catchingUp({...published,pinned:null},next).pinned,null,'No-pin source also stays coherent');
for(const place of [{...next,cwd:'/other'},{...next,on:null}]) {
  const frame=catchingUp(published,place);
  assert.deepEqual(frame.rows,[]);
  assert.equal(frame.pinned,null);
  assert.equal(frame.cold,true);
  assert.equal(frame.refresh.disabled,true);
}
assert.equal(catchingUp({...published,painted:false},next).rows.length,0,'Unpainted facts are not a retained layout');
assert.equal(JSON.stringify(published),prior);
assert.throws(()=>{retained.identity.cwd='mutated';},TypeError);
assert.throws(()=>{retained.refresh.disabled=false;},TypeError);

let rendering=false,turns=0,reads=0,notifies=0,live=next,publication=published;
const tasks=[];
const cx={spawn(fn){const task=fn(cx);tasks.push(task);return task;},notify(){assert.equal(rendering,false);notifies++;}};
const adapter=new EntryAdapter(async view=>{
  assert.equal(rendering,false,'Controller turn must not start inline with render');
  turns++;
  const identity=entryIdentity(live);
  reads++;
  await Promise.resolve();
  publication=Object.freeze({identity,painted:false,committed:true,rows:Object.freeze([]),pinned:null,busy:false});
  view.notify();
});
const render=()=>{
  rendering=true;
  try {
    adapter.observe(live,publication.identity,cx);
    return catchingUp(publication,live);
  } finally { rendering=false; }
};
const frame=render();
assert.equal(frame.refresh.disabled,true);
assert.equal(turns,0);
assert.equal(reads,0);
assert.equal(notifies,0);
assert.equal(publication,published,'Recording a request is the only synchronous controller-adapter write');
for(let i=0;i<20;i++)render();
assert.equal(tasks.length,1,'Duplicate mismatch frames request only one queued turn');
// No second render is needed to execute or complete the read/publication.
while(tasks.length)await Promise.all(tasks.splice(0));
assert.equal(turns,1);
assert.equal(reads,1);
assert.equal(notifies,1);
assert.equal(entryKey(publication.identity),entryKey(next));
assert.equal(adapter.requested,null);
render();
assert.equal(tasks.length,0,'A matching publication causes no request or other side effect');

// The requested turn resolves the latest live context, never authority captured
// by an abandoned frame. Closing retires a queued wake without executing it.
live={...next,cwd:'/latest'};
render();
live={...live,cwd:'/newer'};
while(tasks.length)await Promise.all(tasks.splice(0));
assert.equal(publication.identity.cwd,'/newer');
const closed=new EntryAdapter(()=>{throw Error('Closed adapter executed');});
closed.observe(next,old,cx);closed.close();
while(tasks.length)await Promise.all(tasks.splice(0));

let continued=0;
const follow=new EntryAdapter(()=>{continued++;if(continued===1)follow.request(cx);});
follow.request(cx);
while(tasks.length)await Promise.all(tasks.splice(0));
assert.equal(continued,2,'A completion wake inside a turn is not lost');
// Strict entry-shell contract: exactly the two approved effect categories.
// The builder gets frozen facts; any domain write, read scheduling, persistence
// or notify during construction fails rather than being hidden by the shell.
const allowedMarkers=new Set(['renderAttempt','renderRetryPending','reportedRenderError','renderComponent','failedFrame']);
const {TaskTurns}=await import('../src/plugins/git/mod/task-turns.js');const taskTurns=new TaskTurns();
const contractJobs=[],effects=[];
let category=null,inFrame=false,controllerRuns=0;
const within=(name,fn)=>{const previous=category;category=name;try{return fn();}finally{category=previous;}};
const owner=new Proxy({view:'open',shown:()=>true},{set(target,key,value){
  assert.equal(category,'frame-recovery',`Unexpected render write ${String(key)}`);
  assert.ok(allowedMarkers.has(key),`Non-instrumentation owner write ${String(key)}`);
  effects.push({category,key});target[key]=value;return true;
}});
const contractCx={spawn(fn){
  assert.equal(inFrame,false,'No host task is registered during render');
  effects.push({category,operation:'spawn'});
  const task=fn(contractCx);contractJobs.push(task);return task;
},notify(){assert.equal(inFrame,false,'Render cannot notify');},timer:{after(){throw Error('Healthy frame armed a retry timer');}}};
const contractEntry=new EntryAdapter(()=>{assert.equal(inFrame,false);controllerRuns++;});
const contractRender=()=>{
  inFrame=true;
  try{return within('frame-recovery',()=>recoverFrame(owner,()=>framePart(owner,'panel',()=>within('builder',()=>{
    within('entry-wake',()=>{contractEntry.observe(next,published.identity,taskTurns.context());effects.push({category});});
    return catchingUp(published,next);
  }))));}finally{inFrame=false;}
};
assert.equal(contractRender().refresh.disabled,true);
assert.equal(controllerRuns,0);
assert.deepEqual([...new Set(effects.map(effect=>effect.category))].sort(),['entry-wake','frame-recovery']);
assert.equal(effects.filter(effect=>effect.category==='entry-wake').length,1);
assert.equal(effects.filter(effect=>effect.operation==='spawn').length,0);
assert.equal(owner.renderAttempt,null);
assert.equal(taskTurns.waiting.size,1);
taskTurns.flush(contractCx);
while(contractJobs.length)await Promise.all(contractJobs.splice(0));
assert.equal(controllerRuns,1);
console.log('PASS entry contract permits only frame instrumentation and one coalesced post-layout identity wake; controller work waits, one-render completion and immutable context-safe feedback hold');
