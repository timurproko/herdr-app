import assert from 'node:assert/strict';
import {rowHarness,find} from './support/git-row.mjs';
import {PresentationMemory} from '../src/plugins/git/mod/presentations.js';
let building=false,releaseRoot;const calls=[];
const ready={number:7,title:'Ready 7',state:'OPEN',url:'https://github.com/owner/repo/pull/7',headRefName:'main',headRefOid:'head',commits:{nodes:[{commit:{statusCheckRollup:null}}]}};
const h=await rowHarness({host:{shared:()=>0,spaces:()=>[],panes:()=>[],terminals:()=>[],machines:()=>[],
  exec:(command,args,options)=>{
    assert.equal(building,false,'Private transport never starts in the content frame');calls.push({command,args,options});
    if(command==='git'&&args[0]==='rev-parse')return new Promise(resolve=>{releaseRoot=resolve;});
    if(command==='git')return Promise.resolve({code:0,stdout:'main'});
    if(args[0]==='repo')return Promise.resolve({code:0,stdout:JSON.stringify({nameWithOwner:'owner/repo',url:'https://github.com/owner/repo'})});
    const query=args.find(arg=>arg.startsWith('query='));
    assert.ok(query,'Only canonical/page/target reads are expected');
    const repository=query.includes('pullRequests(first:')?{open:{totalCount:1},closed:{totalCount:0},pullRequests:{nodes:[ready],pageInfo:{endCursor:null,hasNextPage:false}}}:{pr7:ready};
    return Promise.resolve({code:0,stdout:JSON.stringify({data:{repository}})});
  }}});
const p=h.panel;
// This test isolates ordinary repository admission. Provider policy is an inert
// contribution here; actual provider/cached-coordinator cases have their own suite.
p.aggregate={context:null,presentations:new PresentationMemory(),stop(){}};
p.syncAggregate=()=>false;p.syncChecksFallback=()=>{};
p.agentLinks={cachedRepository:()=> 'owner/repo',related:()=>null,refresh(){}};
p.notices={sync:()=>null,stop(){}};p.motionObserved=true;p.motionReduced=true;p.headerHovered=true;
Object.assign(h.place,{cwd:'/source',terminal:'source',space:'source-space'});
p.context=JSON.stringify(['/source',null]);p.root='/source';p.repo={name:'owner/repo'};
p.pulls={open:[h.facts.pullRow({number:1,title:'Source 1',state:'OPEN'},'owner')],closed:[]};p.counts={open:1,closed:0};p.commitRepository();
const prior=p.repositoryPublication.value;
const owner=p.repositoryController,mutators=new Set(['reset','restore','remember','refresh','loadPulls','commit','publishPull','reconcilePulls']);
p.repositoryController=new Proxy(owner,{
  get(target,key,receiver){const result=Reflect.get(target,key,receiver);return mutators.has(key)?(...args)=>{assert.equal(building,false,`No ${key} during render`);return result.apply(receiver,args);}:result;},
  set(target,key,value,receiver){assert.equal(building,false,`No repository ${String(key)} mutation during render`);return Reflect.set(target,key,value,receiver);},
});
let spawns=0;const cx={...h.cx,timer:{after:()=>({cancel(){}})},spawn(fn){spawns++;return fn(cx);}};
Object.assign(h.place,{cwd:'/first-destination',terminal:'first',space:'destination-space'});
let request,tree;
for(let frame=0;frame<12;frame++) {
  tree=(()=>{building=true;try{return p.render(cx);}finally{building=false;}})();
  assert.ok(find(tree,'git-refresh').attrs.disabled[0]);
  assert.equal(find(tree,'pr-1'),undefined,'A different folder cannot borrow its source list');
  request??=p.entryAdapter.requested;assert.equal(p.entryAdapter.requested,request,'Duplicate frames keep one entry wake');
}
assert.equal(spawns,0,'Neither entry nor diagnostic recovery registers tasks during render');
assert.equal(p.taskTurns.waiting.size,1,'Duplicate frames describe one post-layout job');
assert.equal(calls.length,0);assert.equal(p.context,JSON.stringify(['/source',null]));assert.equal(p.repositoryPublication.value,prior);
// The queued turn must re-read native identity, not replay a captured frame.
Object.assign(h.place,{cwd:'/latest-destination',terminal:'latest'});
find(tree,`git-work-${p.taskTurns.revision}`).attrs.on_size_change[0]({width:1,height:1},cx);
assert.equal(spawns,1,'The accepted same-size layout registers exactly one entry wake');
for(let i=0;i<64;i++)await Promise.resolve();
assert.equal(calls.length,1);assert.equal(calls[0].options.cwd,'/latest-destination');
releaseRoot({code:0,stdout:'/latest-destination'});
// No additional render and no direct controller tick: actual completion hooks
// must drive branch, canonical, page, selection and immutable publication.
for(let i=0;i<256;i++)await Promise.resolve();
assert.equal(p.root,'/latest-destination');assert.equal(p.repo.name,'owner/repo');
assert.equal(p.pulls.open.length,1);assert.equal(p.pulls.open[0].number,7);assert.equal(p.counts.open,1);
assert.equal(p.loading,false);assert.equal(p.pullLoading,false);assert.equal(p.entryAdapter.requested,null);
assert.ok(calls.every(call=>call.options.cwd==='/latest-destination'));
assert.equal(p.repositoryController.published.work.root,false);assert.equal(p.repositoryController.published.work.page,false);
assert.equal(prior.pulls.open[0].number,1,'Later publications cannot rewrite the source snapshot');
assert.throws(()=>{prior.pulls.open[0].title='rewritten';},TypeError);
console.log('PASS actual ordinary panel: one coalesced post-frame admission, scope-safe busy projection, fresh queued identity and complete reads/publication without another render');
