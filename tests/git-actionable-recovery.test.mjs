import assert from 'node:assert/strict';
import {rowHarness,words,find,t} from './support/git-row.mjs';
import {loadMod} from '../tools/plugin-harness.mjs';
import {githubInvocation} from './support/github-read.mjs';
const tick=async()=>{for(let i=0;i<160;i++)await Promise.resolve();};
const row={number:1,url:'https://github.com/owner/repo/pull/1',title:'Recovered',state:'OPEN',isDraft:false,commits:{nodes:[{commit:{statusCheckRollup:null}}]}};
const page={data:{repository:{open:{totalCount:1},closed:{totalCount:0},pullRequests:{nodes:[row],pageInfo:{hasNextPage:false,endCursor:null}}}}};
const cases=[
 [{code:1,stderr:'gh: command not found (ENOENT)'},'GitHub CLI (gh) is not installed'],
 [{code:1,stderr:"'gh' is not recognized as an internal or external command"},'GitHub CLI (gh) is not installed'],
 [{code:1,stderr:'bash: gh: command not found'},'GitHub CLI (gh) is not installed'],
 [{code:1,stderr:'HTTP 401: Bad credentials'},'Sign in first: gh auth login'],
 [{code:1,stderr:'HTTP 403: Resource not accessible by integration'},'Repository or pull request is not accessible with the GitHub account'],
 [{code:1,stderr:'none of the git remotes configured for this repository point to a known GitHub host'},'No GitHub repository'],
 [{code:0,stdout:'{}'},'No GitHub repository'],
];
for(const [failure,message]of cases){
 let clock=1000000,broken=true;const timers=[],calls=[];
 const h=await rowHarness({globals:{Date:class extends Date{static now(){return clock;}}},host:{exec:async(command,args)=>{
  calls.push({command,args});assert.equal(command,'gh','Recovery dispatches only read-only gh commands');
  if(args[0]==='repo')return broken?failure:{code:0,stdout:JSON.stringify({nameWithOwner:'owner/repo'})};
  return {code:0,stdout:JSON.stringify(page)};
 }}}),p=h.panel;
 p.aggregate=null;p.shown=()=>true;p.repo=null;p.loadRelatedPull=()=>{};
 h.cx.timer={after(ms,fn){timers.push({at:clock+ms,fn});}};
 p.loadPulls('open',h.cx,true);await tick();
 assert.equal(p.repo,null);assert.equal(p.pullError,message);const text=words(h.render(()=>p.renderPulls(t))).join(' ');
 assert.ok(text.includes(message));assert.doesNotMatch(text,/Loading|Refreshing…|ENOENT|Bad credentials|internal or external|Resource not accessible by integration/);
 assert.equal(p.outageNotice(),null);assert.equal(p.pullsDue('open'),false);assert.equal(calls.length,1);
 for(let i=0;i<3;i++){p.loadPulls('open',h.cx);await tick();}assert.equal(calls.length,1,'A visible actionable failure never retries per render');
 const recheck=p.repositoryOwner().pullRechecks.open;assert.equal(recheck.retryAt-clock,h.facts.READ_RECHECK_INTERVAL);const wake=timers.find(timer=>timer.at===recheck.retryAt);assert.ok(wake);
 broken=false;clock=recheck.retryAt;assert.equal(p.pullsDue('open'),true,'An actionable first load becomes due again without Refresh');wake.fn(h.cx);await tick();
 assert.equal(p.repo.name,'owner/repo');assert.equal(p.pullError,null);assert.equal(p.repositoryOwner().pullRechecks.open,null);assert.equal(p.pulls.open[0].title,'Recovered');
 const recovered=calls.length;clock+=300001;wake.fn(h.cx);await tick();assert.equal(calls.length,recovered,'A retired actionable wake cannot restart work');assert.equal(p.outageNotice(),null);
}
// Structured failures remain idempotent without reparsing sanitized prose.
{
 const h=await rowHarness();
 for(const [,message]of cases){const failure={kind:message.includes('installed')?'cli':message.includes('Sign in')?'auth':message.includes('accessible')?'access':'repository',message};assert.equal(h.facts.pullFailure(failure).message,message);}
}
// Stale, hidden, replaced and filter-hidden rechecks never read the wrong source.
for(const mode of ['hidden','disabled','context','generation','tab']){
 let clock=1000000,shown=true,enabled=true,epoch=0,calls=0;const timers=[];
 const h=await rowHarness({globals:{Date:class extends Date{static now(){return clock;}}},modules:{'plugins.js':{sidebarPanelEnabled:()=>enabled}},host:{shared:()=>epoch,exec:async()=>{calls++;return {code:1,stderr:'gh: ENOENT'};}}}),p=h.panel;
 p.aggregate=null;p.shown=()=>shown&&enabled;p.repo=null;p.loadRelatedPull=()=>{};h.cx.timer={after(ms,fn){timers.push({at:clock+ms,fn});}};
 p.loadPulls('open',h.cx,true);await tick();clock=p.repositoryOwner().pullRechecks.open.retryAt;
 if(mode==='hidden')shown=false;if(mode==='disabled')enabled=false;if(mode==='context'){h.place.cwd='/other';p.context=JSON.stringify(['/other',null]);}if(mode==='generation')epoch++;if(mode==='tab')p.view='closed';
 timers[0].fn(h.cx);await tick();assert.equal(calls,1,`${mode}: obsolete actionable retry starts no read`);
}
// A folded group cannot start actionable rechecks; expanding resumes the due read.
{
 let clock=1000000,broken=true,calls=0;const timers=[];
 const h=await rowHarness({globals:{Date:class extends Date{static now(){return clock;}}},host:{exec:async(_cmd,args)=>{calls++;if(args[1]==='user')return {code:0,stdout:'fixture-user'};return broken?{code:1,stderr:'HTTP 401: Bad credentials'}:{code:0,stdout:JSON.stringify(page)};}}}),p=h.panel;
 p.aggregate=null;p.shown=()=>true;p.loadRelatedPull=()=>{};h.cx.timer={after(ms,fn){timers.push({at:clock+ms,fn});}};
 p.pulls.open=[h.facts.pullRow({...row,title:'Kept'})];p.commitRepository();const kept=p.pulls.open;
 p.loadPulls('open',h.cx,true);await tick();assert.match(p.pullError,/sign in|Sign in/);assert.equal(p.pulls.open,kept);
 const recheck=p.repositoryOwner().pullRechecks.open,before=calls;p.foldedRepositories.add('owner/repo');clock=recheck.retryAt;timers.find(timer=>timer.at===clock).fn(h.cx);await tick();assert.equal(calls,before);
 p.foldedRepositories.clear();broken=false;p.loadPulls('open',h.cx);await tick();assert.equal(p.pullError,null);assert.equal(p.pulls.open[0].title,'Recovered');
}
// Coordinator failures stay visible and also recover on the existing owner wake.
for(const [failure]of cases.slice(0,5)){
 let clock=1000000,broken=true;const jobs=[],timers=[];
 const context={scope:'home',machine:null,links:[{url:row.url,terminal:'worker',historical:false}]};
 const host={spaces:()=>[],exec:async(command,args,options)=>{
  const call=githubInvocation(command,args,options);if(call.args[1]==='user')return {code:0,stdout:'fixture-user'};
  return broken?failure:{code:0,stdout:JSON.stringify({data:{repository:{pr1:row}}})};
 }};
 const f=await loadMod({mod:'custom-changes',host,globals:{Date:class extends Date{static now(){return clock;}}},modules:{'aggregate.js':'src/plugins/git/mod/aggregate.js','pulls.js':'src/plugins/git/mod/pulls.js','location.js':{location:()=>({space:'parent'})},'plugins.js':{pluginPullContext:()=>context,sidebarPanelEnabled:()=>true,pluginEvent(){}}},entry:'export {AggregatePulls} from "./aggregate.js";'});
 const cx={notify(){},spawn:fn=>jobs.push(fn(cx)),timer:{after(ms,fn){timers.push({at:clock+ms,fn});}}},drain=async()=>{while(jobs.length)await Promise.all(jobs.splice(0));};
 const a=new f.AggregatePulls({shown:()=>true});a.sync(cx);await drain();assert.ok(a.readNotice('owner/repo','open'));assert.equal(a.waiting,false,'Actionable notice is not an endless Loading state');
 const entry=a.entries.get('owner/repo#1');assert.ok(entry.failureRetryAt>clock);const wake=timers.find(timer=>timer.at===entry.failureRetryAt);broken=false;clock=entry.failureRetryAt;wake.fn(cx);await drain();
 assert.equal(a.rows('open')[0].title,'Recovered');assert.equal(a.readNotice('owner/repo','open'),null);assert.equal(entry.failureRetryAt,null);
}
console.log('PASS cold discovery actionable wording, structured classification, bounded automatic recovery, retired demand and visible coordinator recovery');
