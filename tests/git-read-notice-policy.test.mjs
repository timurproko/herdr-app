import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {rowHarness,words,find,t} from './support/git-row.mjs';
const f=await loadMod({host:{},modules:{'pulls.js':'src/plugins/git/mod/pulls.js'},entry:'export * from "./pulls.js";'});
const incident='gh: Something went wrong while executing your query on 2026-11-29T07:50:03Z. Please include `D878:2B671B:14B16B3C:1F474793:6B0BD92A` when reporting this issue.';
const tick=async()=>{for(let i=0;i<100;i++)await Promise.resolve();};
const debug=[],diagnostics=[],reads=new f.GitReads({now:()=>100,debug:text=>debug.push(text),onDiagnostic:entry=>diagnostics.push(entry),random:()=>1});
await assert.rejects(reads.read('page','owner/repo',{},()=>({code:1,stderr:incident})),e=>e.quiet&&!e.message.includes('D878'));
assert.equal(debug[0],incident);assert.equal(reads.debugEntries[0].text,incident);assert.doesNotMatch(JSON.stringify(diagnostics),/D878|Something went wrong/);
assert.equal(f.pullError({code:1,stderr:incident}), '');assert.equal(f.pullError(Error('gh: arbitrary request id private-data')),'');
assert.equal(f.pullError({code:1,stderr:'HTTP 401: bad credentials'}),'Sign in first: gh auth login');
assert.match(f.pullError({code:1,stderr:'HTTP 403: Resource not accessible by integration'}),/not accessible/);
assert.match(f.pullError({code:'ENOENT',message:'spawn gh ENOENT'}),/not installed/);
assert.match(f.pullError({code:1,stderr:'HTTP 404: Not Found'}),/not found/);
const secret='ghp_1234567890secret';
const redacted=f.readDebugText({code:1,stderr:`${incident}\nAuthorization: Bearer ${secret}\nGH_TOKEN=unknown-secret\nhttps://user:password@example.com`,stdout:'{"title":"PRIVATE BODY"}'});
assert.ok(redacted.includes(incident));assert.doesNotMatch(redacted,/1234567890secret|unknown-secret|user:password|PRIVATE BODY/);
const safe=new f.GitReads({debug(){throw Error('debug unavailable');}});
await assert.rejects(safe.read('page','owner/repo',{},()=>({code:1,stderr:incident})),e=>e.quiet);
for(let i=0;i<100;i++)safe.recordFailure({code:1,stderr:'unrecognized failure '+i});assert.equal(safe.debugEntries.length,64);
for(const [kind,remote,expected]of [['remote',true,true],['transport',true,true],['rate',true,false],['transport',false,false]]){
 const e={quiet:true,kind,remote,since:0};assert.equal(f.readOutage(e,299999),null);assert.equal(Boolean(f.readOutage(e,300000)),expected);
}
for(const warm of [false,true])for(const failure of ['incident','auth','unknown']){
 let clock=1000000,broken=true;const timers=[];
 const stderr=failure==='incident'?incident:failure==='auth'?'HTTP 401: Bad credentials':'gh: arbitrary private request-id ABCDEF';
 const h=await rowHarness({globals:{Date:class extends Date{static now(){return clock;}}},host:{exec:async()=>broken?{code:1,stderr}:{code:0,stdout:JSON.stringify({data:{repository:{pullRequests:{nodes:[],pageInfo:{hasNextPage:false,endCursor:null}},open:{totalCount:0},closed:{totalCount:0}}}})}}}),p=h.panel;
 p.aggregate=null;p.shown=()=>true;p.loadRelatedPull=()=>{};h.cx.timer={after(ms,fn){timers.push({at:clock+ms,fn});}};
 if(warm){p.pulls.open=[h.facts.pullRow({number:1,title:'Kept',state:'OPEN'})];p.commitRepository();}
 p.loadPulls('open',h.cx,true);await tick();let tree=h.render(()=>p.renderPulls(t)),text=words(tree).join(' ');
 assert.doesNotMatch(text,/Something went wrong|D878|arbitrary private|ABCDEF|Bad credentials/);
 if(failure==='auth'){assert.match(text,/sign in|Sign in/);assert.equal(find(tree,'git-outage'),undefined);continue;}
 assert.equal(find(tree,'git-read-error'),undefined);assert.equal(find(tree,'git-outage'),undefined);
 if(failure==='unknown'){assert.equal(p.pullsDue('open'),false,'Unknown failure cannot hot-loop from render');continue;}
 clock+=300000;tree=h.render(()=>p.renderPulls(t));const notice=find(tree,'git-outage');assert.ok(notice);assert.match(words(notice).join(' '),/GitHub is not responding\. Retrying\./);assert.equal(notice.attrs.text_color[0],t.dim);
 if(warm)assert.ok(find(tree,'pr-1'));else assert.match(words(tree).join(' '),/Refreshing…/);
 // Success clears the neutral line using the existing wake, not a new timer.
 broken=false;const wake=timers.find(timer=>timer.at===p.readWake.due);wake.fn(h.cx);await tick();assert.equal(find(h.render(()=>p.renderPulls(t)),'git-outage'),undefined);
 p.pullDeferrals.open={quiet:true,kind:'remote',remote:true,since:clock-600000};p.readScopeSince=clock;assert.equal(p.outageNotice(),null,'New scope cannot inherit previous outage age');
}
// Check-only outages use the same policy and neutral notice without replacing facts.
{
 let clock=1000000;
 const h=await rowHarness({globals:{Date:class extends Date{static now(){return clock;}}},host:{exec:async()=>({code:1,stderr:incident})}}),p=h.panel;
 p.aggregate=null;p.shown=()=>true;p.pulls.open=[h.facts.pullRow({number:1,title:'Kept',state:'OPEN',statusCheckRollup:[]})];p.commitRepository();h.cx.timer={after(){}};
 const result=await p.readPendingChecks({name:'owner/repo',rows:p.pulls.open},h.cx,()=>true);assert.equal(result.failed,true);assert.ok(result.retryAt>clock);
 assert.equal(p.outageNotice(),null);clock+=300000;assert.equal(p.outageNotice(),f.GITHUB_RETRYING);assert.equal(p.pulls.open[0].title,'Kept');
 p.resetRepository();assert.equal(p.outageNotice(),null);
}
console.log('PASS debug-only complete/redacted failure evidence, sink/ring bounds, sanitized unknown/auth/access/CLI/404 notices and neutral five-minute outage with retained Loading/content');
