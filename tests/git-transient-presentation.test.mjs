import assert from 'node:assert/strict';
import {rowHarness,words,find,t} from './support/git-row.mjs';
import {loadMod} from '../tools/plugin-harness.mjs';
const incident='gh: Something went wrong while executing your query on 2026-11-29T07:50:03Z. Please include `D878:2B671B:14B16B3C:1F474793:6B0BD92A` when reporting this issue.';
const tick=async()=>{for(let i=0;i<100;i++)await Promise.resolve();};
for(const warm of [false,true])for(const stderr of [incident,'HTTP 502 Bad Gateway','secondary rate limit']){
 let clock=1000000,failed=true,calls=0;const timers=[];
 const h=await rowHarness({globals:{Date:class extends Date{static now(){return clock;}}},host:{exec:async()=>{calls++;return failed?{code:1,stderr,headers:{'Retry-After':stderr.includes('rate')?'1200':'0'}}:{code:0,stdout:JSON.stringify({data:{repository:{pullRequests:{nodes:[],pageInfo:{hasNextPage:false,endCursor:null}},open:{totalCount:0},closed:{totalCount:0}}}})};}}});
 const {panel:p,cx}=h;p.aggregate=null;p.shown=()=>true;p.loadRelatedPull=()=>{};
 cx.timer={after(ms,fn){timers.push({at:clock+ms,fn});}};
 if(warm){p.pulls.open=[h.facts.pullRow({number:1,title:'Retained',state:'OPEN',headRefName:'topic',statusCheckRollup:[]})];p.counts={open:12,closed:5};p.pages.open={cursor:'kept',hasMore:true};p.agentPull=1;p.agentResolved=JSON.stringify(h.place);p.commitRepository();h.render(()=>p.renderPulls(t));}
 const rows=p.pulls.open,counts=p.counts,paging=p.pages.open;
 p.loadPulls('open',cx,true);await tick();
 assert.equal(p.pulls.open,rows);assert.equal(p.counts,counts);assert.equal(p.pages.open,paging);assert.equal(p.pullError,null);
 const tree=h.render(()=>p.renderPulls(t)),text=words(tree).join(' ');assert.doesNotMatch(text,/Something went wrong|D878|502|rate limit/);
 if(warm)assert.ok(find(tree,'active-pull'));else assert.match(text,/Refreshing…/);
 const timer=timers.find(timer=>timer.at===p.readWake.due);assert.ok(timer);failed=false;clock=timer.at;timer.fn(cx);await tick();assert.equal(p.pullError,null);assert.deepEqual([...p.pulls.open],[]);assert.equal(calls,2);
}
// Exact coordinator path: a cold failed first read stays Loading, a warm one
// retains its published rows and counts, and the existing owner wake recovers.
for(const warm of [false,true]){
 let clock=1000000,failed=!warm,shown=true;const jobs=[],timers=[];
 const context={kind:'tasks',scope:'home',machine:null,links:[{url:'https://github.com/owner/repo/pull/1',terminal:'worker',task:'one',historical:false}]};
 const exec=async()=>failed?{code:1,stderr:incident}:{code:0,stdout:JSON.stringify({data:{repository:{pr1:{number:1,url:context.links[0].url,title:'Retained',state:'OPEN',isDraft:false,commits:{nodes:[{commit:{statusCheckRollup:null}}]}}}}})};
 const f=await loadMod({mod:'custom-changes',globals:{Date:class extends Date{static now(){return clock;}}},host:{exec,spaces:()=>[]},modules:{'aggregate.js':'src/plugins/git/mod/aggregate.js','pulls.js':'src/plugins/git/mod/pulls.js','plugins.js':{pluginPullContext:()=>context,sidebarPanelEnabled:()=>true,pluginEvent(){}},'location.js':{location:()=>({space:'parent'})}},entry:'export {AggregatePulls} from "./aggregate.js";'});
 const cx={notify(){},spawn:fn=>jobs.push(fn(cx)),timer:{after(ms,fn){timers.push({at:clock+ms,fn});}}},drain=async()=>{while(jobs.length)await Promise.all(jobs.splice(0));};
 const a=new f.AggregatePulls({shown:()=>shown});a.sync(cx);await drain();
 const previous=warm?a.presentationRows('open')[0]:null,counts=JSON.stringify(a.counts());
 if(warm){failed=true;a.invalidate();a.pump(cx);await drain();}
 assert.equal(a.readNotice('owner/repo','open'),null);assert.equal(JSON.stringify(a.counts()),counts);
 if(warm)assert.equal(a.presentationRows('open')[0].title,previous.title);else assert.equal(a.waiting,true);
 clock+=300000;assert.equal(a.readNotice('owner/repo','open'),'GitHub is not responding. Retrying.');
 assert.equal(a.readNotice('other/repo','open'),null,'Only one applicable neutral outage line is projected');
 const wake=timers.find(timer=>timer.at===a.readWake.due);clock=Math.max(clock,wake.at);failed=false;wake.fn(cx);await drain();assert.equal(a.rows('open').length,1);assert.equal(a.waiting,false);assert.equal(a.readNotice('owner/repo','open'),null);
 failed=true;a.invalidate();a.pump(cx);await drain();shown=false;const entries=a.entries.size;clock=a.readWake.due;timers.at(-1).fn(cx);await drain();assert.equal(a.entries.size,entries);
}
// Quiet footer timeout preserves the painted pin during same-repository entry,
// then retries without a click. No null association or raw/error message.
{
 let clock=1000000,failed=false;const timers=[];
 const footer=number=>({code:0,stdout:JSON.stringify({how:'screen',complete:true,text:`Fable 5.2 · 166.0k/200.0k 83% · $4.6684\n⏵⏵ auto mode on (shift+tab to cycle) · PR #${number}`})});
 const h=await rowHarness({globals:{Date:class extends Date{static now(){return clock;}}},host:{hc:async()=>failed?{code:0,timed_out:true}:footer(2)}}),p=h.panel;
 p.shown=()=>true;p.aggregate=null;p.agentLinks={related:()=>null};p.pulls.open=[1,2].map(number=>h.facts.pullRow({number,title:'PR '+number,state:'OPEN'}));p.commitRepository();p.agentPull=1;p.agentResolved=JSON.stringify(h.place);h.render(()=>p.renderPulls(t));
 Object.assign(h.place,{app:'claude-code',terminal:'next'});failed=true;h.cx.timer={after(ms,fn){const timer={at:clock+ms,fn,cancel(){this.cancelled=true;}};timers.push(timer);return timer;}};
 p.syncAgent(h.cx);await tick();assert.equal(p.associationError(),null);assert.equal(p.agentPending,JSON.stringify(h.place));assert.ok(find(h.render(()=>p.renderPulls(t)),'pr-1'));
 const wake=timers.find(timer=>!timer.cancelled&&timer.at===p.agentRetry.until);clock=wake.at;failed=false;wake.fn(h.cx);await tick();assert.equal(p.agentPull,2);assert.equal(p.agentPending,null);
}
// Old enable-generation wakes cannot create new work after off/on.
{
 let epoch=0,calls=0;const timers=[];
 const h=await rowHarness({host:{shared:()=>epoch,exec:async()=>{calls++;return {code:1,stderr:'HTTP 502'};}}}),p=h.panel;
 p.aggregate=null;p.shown=()=>true;h.cx.timer={after(_ms,fn){timers.push(fn);}};
 p.loadPulls('open',h.cx,true);await tick();assert.equal(calls,1);epoch++;for(const wake of timers)wake(h.cx);await tick();assert.equal(calls,1,'Retired wake cannot dispatch in a replacement generation');
}
console.log('PASS transient warm/cold ordinary/coordinator retention, pin/count/paging stability, silent owner-wake recovery and footer association retry');
