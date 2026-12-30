import assert from 'node:assert/strict';
import {rowHarness,words,t} from './support/git-row.mjs';
const tick=async()=>{for(let i=0;i<180;i++)await Promise.resolve();};
const row={number:1,url:'https://github.com/owner/repo/pull/1',title:'Recovered first page',state:'OPEN',isDraft:false,commits:{nodes:[{commit:{statusCheckRollup:null}}]}};
for(const state of ['open','closed'])for(const route of ['queued-event','inflight-event','event-wake','render-recheck'])for(const empty of [false,true]){
 let clock=1000000,broken=true,releaseFirst;const timers=[],queries=[];
 const failed={code:1,stderr:'HTTP 401: Bad credentials'},stateRow=state==='closed'?{...row,state:'MERGED',mergedAt:new Date(clock-1000).toISOString()}:row;
 const data={data:{repository:{open:{totalCount:state==='open'&&!empty?1:0},closed:{totalCount:state==='closed'&&!empty?1:0},pullRequests:{nodes:empty?[]:[stateRow],pageInfo:{hasNextPage:false,endCursor:null}}}}};
 const h=await rowHarness({globals:{Date:class extends Date{static now(){return clock;}}},host:{exec:async(_cmd,args)=>{
  if(args[1]==='user')return {code:0,stdout:'fixture-user'};
  const query=args.find(arg=>arg.startsWith('query='));queries.push(query);
  if(broken && route==='inflight-event' && queries.length===1)return new Promise(resolve=>releaseFirst=resolve);
  // Counts-only recovery used to succeed without ever populating the cold page.
  return broken?failed:{code:0,stdout:JSON.stringify(query.includes(':pullRequest(')?{data:{repository:{pr1:stateRow}}}:data)};
 }}}),p=h.panel;
 p.aggregate=null;p.shown=()=>true;p.view=state;p.loadRelatedPull=()=>{};
 h.cx.timer={after(ms,fn){timers.push({at:clock+ms,fn});}};
 p.loadPulls(state,h.cx,true);await tick();assert.equal(p.pulls[state],null);
 if(route==='inflight-event'){
  assert.equal(p.pullLoading,true);p.queueWebhook({repository:'owner/repo'},h.cx);assert.equal(queries.length,1,'An event coalesces behind the in-flight first page');releaseFirst(failed);await tick();
 }else{
  assert.equal(p.repositoryOwner().pullRechecks[state].event,false);assert.match(p.pullError,/sign in/);p.queueWebhook({repository:'owner/repo'},h.cx);await tick();
 }
 assert.equal(p.pulls[state],null);assert.match(p.pullError,/sign in/);assert.equal(queries.length,2,'One failing first page and one coalesced event catch-up');
 if(route==='event-wake'||route==='render-recheck'){
  // Defend against an already-queued event recheck while its page is still null.
  p.recheckPullRead(state,h.facts.pullFailure(failed),h.cx,{event:true});assert.equal(p.repositoryOwner().pullRechecks[state].event,true);
 }
 const deadline=p.repositoryOwner().pullRechecks[state].retryAt;broken=false;clock=deadline;
 if(route==='render-recheck'){
  assert.equal(p.pullsDue(state),true);p.loadPulls(state,h.cx);
 }else for(const timer of [...timers].filter(timer=>timer.at===deadline))timer.fn(h.cx);
 await tick();
 assert.ok(p.pulls[state],'Recovery must publish a first page, not counts alone');assert.equal(p.pulls[state].length,empty?0:1);if(!empty)assert.equal(p.pulls[state][0].title,'Recovered first page');
 assert.equal(p.repositoryOwner().pullRechecks[state],null);assert.equal(p.pullError,null);assert.equal(p.pullsDue(state),false);
 assert.ok(queries.every(query=>query.includes('pullRequests(first:')||query.includes(':pullRequest(')),'Cold events use first-page reads and normal hydration, never count-only probes');
 assert.equal(queries.filter(query=>query.includes('pullRequests(first:')).length,3,'Sign-in recovery needs one first-page request');
 assert.equal(queries.length,state==='closed'&&!empty?4:3,'Closed hydration remains bounded; no duplicate recovery reads');
 const recovered=queries.length;
 for(let i=0;i<5;i++){if(p.pullsDue(state))p.loadPulls(state,h.cx);await tick();}
 for(const timer of [...timers].filter(timer=>timer.at===deadline))timer.fn(h.cx);await tick();
 assert.equal(queries.length,recovered,'Recovered content cannot read once per render or revive retired rechecks');
 assert.doesNotMatch(words(h.render(()=>p.renderPulls(t))).join(' '),/Loading|Refreshing…|sign in|not responding/);
}
console.log('PASS cold page plus failed event recovery, queued/event/render rechecks, first-page publication and no counts-only/render loop on either tab');
