import assert from 'node:assert/strict';
import {projectRepositoryEntry as project} from '../src/plugins/git/mod/entry-projection.js';
const row=(number,state='open')=>({number,state,title:`PR ${number}`,headRefName:`branch-${number}`,labels:[{name:'UI',color:'abcdef'}]});
const target={cwd:'/b',on:null,terminal:'worker',space:'worker-space',pullNumber:1};
const saved={repository:true,root:'/cached',repo:{name:'owner/repo'},pulls:{open:[row(1),row(2)],closed:[]},counts:{open:2,closed:0},pages:{open:{cursor:'next',hasMore:true}},seed:true};
const input={target,view:'open',context:JSON.stringify(['/a',null]),current:null,saved,association:{known:true,number:1}};
const entry=project(input);
assert.equal(entry.cold,false);assert.equal(entry.section,true);assert.equal(entry.repository.counts.open,2);assert.equal(entry.repository.seed,true);
assert.equal(entry.pinned,entry.rows[0],'Freezing an unowned seed preserves row/pin identity rather than duplicating the pin');
assert.equal(entry.repository.pulls.open[0],entry.pinned);assert.equal(entry.refresh.busy,true);assert.equal(entry.refresh.disabled,true);
assert.equal(entry.repository.displayOnly,true);assert.ok(Object.isFrozen(entry)&&Object.isFrozen(entry.rows[0].labels[0]));
saved.pulls.open[0].title='later';saved.counts.open=99;
assert.equal(entry.rows[0].title,'PR 1');assert.equal(entry.repository.counts.open,2);
assert.throws(()=>{entry.rows[0].labels[0].name='changed';},TypeError);
const scope=JSON.stringify(['/a',null]),current={...saved,root:'/a',counts:{open:2,closed:0},committed:true};
for(const pinned of [current.pulls.open[0],null]) {
  const previous={context:scope,repo:'owner/repo',state:'open',rows:current.pulls.open,pinned};
  const waiting=project({target:{cwd:'/a',on:null,pullNumber:2},view:'open',context:scope,current,previous,association:{known:false}});
  assert.equal(waiting.cold,false);assert.equal(waiting.retained,true);assert.equal(waiting.pinned?.number??null,pinned?.number??null,'Unresolved footer cannot prefer the destination tab over the actual painted pin/no-pin');
  assert.deepEqual(waiting.rows.map(pr=>pr.number),[1,2]);
}
const unknown=project({...input,target:{cwd:'/unknown',on:null},saved:null,association:{known:false}});
assert.equal(unknown.cold,true);assert.equal(unknown.rows.length,0);
const noFolder=project({...input,target:{cwd:null,on:null},association:{known:true}});
assert.equal(noFolder.feedback,'No folder');assert.equal(noFolder.rows.length,0);assert.equal(noFolder.refresh.visible,false);
const empty={...saved,seed:false,root:'/known',pulls:{open:[],closed:[]},counts:{open:0,closed:0}};
assert.equal(project({...input,saved:empty,target:{cwd:'/b',on:null},association:{known:true}}).feedback,'No open pull requests');
const partial={...saved,root:null,pulls:{open:[],closed:[row(9,'merged')]}};
assert.equal(project({...input,saved:partial,target:{cwd:'/b',on:null},association:{known:true,number:9}}).cold,true,'A task subset with no matching rows cannot invent an authoritative empty page');
const unread={...current,pulls:{open:null,closed:[row(9,'merged')]}};
const folded=project({target:{cwd:'/a',on:null},view:'open',context:scope,current:unread,folded:true,association:{known:true,number:9}});
assert.equal(folded.quiet,true);assert.equal(folded.feedback,null);assert.equal(folded.cold,false,'A known pin in the other tab does not turn a quiet folded group into Loading');
const bootstrap=project({target:{cwd:'/a',on:null},view:'open',context:scope,
  current:{...unread,pulls:{open:null,closed:null}},folded:true,association:{known:true}});
assert.equal(bootstrap.quiet,false);assert.equal(bootstrap.cold,true);assert.equal(bootstrap.feedback,'Loading…','Saved folds cannot hide a known-association first-page bootstrap');
const active=project({target:{cwd:'/a',on:null},view:'open',context:scope,current:unread,related:row(9),folded:true,association:{known:true,number:9}});
assert.equal(active.pinned.number,9);assert.equal(active.cold,false);assert.equal(active.rows.length,1,'Independent known pin remains visible over an unread folded group');
const moved=project({target:{cwd:'/a',on:null},view:'closed',context:scope,current:unread,related:row(9),association:{known:true,number:9}});
assert.equal(moved.rows.length,0,'A fresh related state cannot leave its duplicate in the frozen sibling tab');
const absent=project({target:{cwd:'/a',on:null},view:'open',context:scope,current,association:{known:true,number:99},absentScope:JSON.stringify([scope,'owner/repo',99])});
assert.equal(absent.cold,false);assert.equal(absent.pinned,null);assert.equal(absent.lineActive,false,'Scoped authoritative absence does not invent admission activity');
for(const root of ['/a',null]) {
  const deferred=project({target:{cwd:'/a',on:null},view:'open',context:scope,
    current:{...current,root,deferrals:{root:true}},association:{known:false}});
  assert.equal(deferred.cold,false,'Quiet root uncertainty retains qualified warm cache, including a missing cached root');
  assert.equal(deferred.mask,false);assert.deepEqual(deferred.rows.map(pr=>pr.number),[1,2]);
  assert.equal(deferred.pinned,null,'Unresolved destination association cannot invent a pin');
  assert.equal(deferred.associationResolved,false);assert.equal(deferred.refresh.visible,true);
}
assert.throws(()=>project({...input,target:{...target,callback(){}}}),/values only/);
console.log('PASS immutable pure entry facts, shared pin identity, actual painted pin/no-pin, cold/empty distinctions, quiet unread groups, cross-tab state and scoped absence');
