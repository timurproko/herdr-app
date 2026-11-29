import assert from 'node:assert/strict';
import {rowHarness,words,t} from './support/git-row.mjs';
const tick=async()=>{for(let i=0;i<180;i++)await Promise.resolve();};
const row={number:1,url:'https://github.com/owner/repo/pull/1',title:'Healthy',state:'OPEN',isDraft:false,commits:{nodes:[{commit:{statusCheckRollup:null}}]}};
for(const failedPath of ['page','event']){
 let clock=1000000,broken=true;const timers=[],calls=[];
 const h=await rowHarness({globals:{Date:class extends Date{static now(){return clock;}}},host:{exec:async(_command,args)=>{
  calls.push(args);if(broken)return {code:1,stderr:'HTTP 502 Bad Gateway'};
  return {code:0,stdout:JSON.stringify({data:{repository:{pullRequests:{nodes:[],pageInfo:{hasNextPage:false,endCursor:null}},open:{totalCount:0},closed:{totalCount:0}}}})};
 }}}),p=h.panel;
 p.aggregate=null;p.shown=()=>true;p.pulls.open=[];p.pulls.closed=[];p.commitRepository();p.loadRelatedPull=()=>{};
 h.cx.timer={after(ms,fn){timers.push({at:clock+ms,fn});}};
 if(failedPath==='page')p.loadPulls('open',h.cx,true);else p.queueWebhook({repository:'owner/repo'},h.cx);await tick();
 const deferred=p.pullDeferrals.open;assert.ok(deferred);const deadline=p.readWake.due,wake=timers.find(timer=>timer.at===deadline);assert.ok(wake);
 p.setView('closed',h.cx);broken=false;clock=deadline;wake.fn(h.cx);await tick();
 assert.equal(p.pullDeferrals.open,deferred,'A successful sibling tab cannot clear an unresolved Open failure');
 p.setView('open',h.cx);p.flushWebhook(h.cx);await tick();assert.equal(p.pullDeferrals.open,null);assert.equal(p.pullError,null);
 clock=1300001;assert.equal(p.outageNotice(),null);assert.doesNotMatch(words(h.render(()=>p.renderPulls(t))).join(' '),/GitHub is not responding|502/);
 const after=calls.length;wake.fn(h.cx);await tick();assert.equal(calls.length,after,'Consumed event/page retry cannot resurrect an outage');
}
// A fresh event snapshot also clears a targeted association deferral it resolves.
{
 let clock=1000000,broken=true;const timers=[];
 const h=await rowHarness({globals:{Date:class extends Date{static now(){return clock;}}},host:{exec:async()=>broken?{code:1,stderr:'HTTP 502 Bad Gateway'}:{code:0,stdout:JSON.stringify({data:{repository:{pullRequests:{nodes:[row],pageInfo:{hasNextPage:false,endCursor:null}},open:{totalCount:1},closed:{totalCount:0}}}})}}}),p=h.panel;
 p.aggregate=null;p.shown=()=>true;p.pulls.open=[];p.pulls.closed=[];p.commitRepository();p.agentPull=1;p.agentResolved=JSON.stringify(h.place);
 h.cx.timer={after(ms,fn){timers.push({at:clock+ms,fn});}};
 p.loadRelatedPull(h.cx,true);await tick();assert.ok(p.relatedReadDeferral);clock=p.readWake.due;broken=false;p.queueWebhook({repository:'owner/repo'},h.cx);await tick();
 assert.equal(p.relatedPull.number,1);assert.equal(p.relatedReadDeferral,null);assert.equal(p.relatedDeferred,null);
 clock+=300001;assert.equal(p.outageNotice(),null);
}
console.log('PASS page/event outage deferrals clear only on their successful replacement, tab recovery and targeted association success');
