import assert from 'node:assert/strict';
import {EntryAdapter,entryIdentity,entryKey,catchingUp} from '../src/plugins/git/mod/entry-adapter.js';

const old=entryIdentity({cwd:'/repo',on:'pc2',terminal:'pc2/old',space:'s',tab:'old'});
const next=entryIdentity({...old,terminal:'pc2/new',tab:'new'});
const rows=Object.freeze([Object.freeze({number:3,title:'Painted source'})]);
const published=Object.freeze({identity:old,painted:true,committed:true,rows,pinned:rows[0],busy:false});
const prior=JSON.stringify(published);
assert.equal(catchingUp(published,old),published,'Unchanged consumption retains its immutable value');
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
console.log('PASS entry adapter coalesces one render-only wake, defers all controller work, completes after a single render and projects immutable context-safe busy feedback');
