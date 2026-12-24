// Generated event orderings against an independent per-account evidence model.
// Real production store; deferred fake transport only, no processes or credentials.
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadMod} from '../tools/plugin-harness.mjs';
import {reportDisplayable,resetChoiceGroups} from '../src/plugins/usage/model.js';
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
const dependencies={resetStart:[],confirm:['resetStart'],followStart:['confirm'],followEnd:['followStart'],otherStart:[],otherEnd:['otherStart']};
function* orderings(sameMachine,done=[]) {
 if(done.length===6){yield done;return;}
 for(const event of Object.keys(dependencies)) {
  if(done.includes(event)||!dependencies[event].every(e=>done.includes(e)))continue;
  if(sameMachine&&event==='followStart'&&done.includes('otherStart')&&!done.includes('otherEnd'))continue;
  if(sameMachine&&event==='otherStart'&&done.includes('followStart')&&!done.includes('followEnd'))continue;
  yield* orderings(sameMachine,[...done,event]);
 }
}
const state=new Map(),jobs=[],plans=new Map();let scenario;
const modules={'space-color-state.js':{currentSpaceColor(){}}};
if(process.env.USAGE_STORE_FIXTURE)modules['plugins/usage/store.js']=path.relative(fileURLToPath(new URL('../',import.meta.url)),process.env.USAGE_STORE_FIXTURE);
const store=await loadMod({modules,host:{
 shared:k=>state.get(k),setShared:(k,v)=>state.set(k,structuredClone(v)),checking:()=>false,
 spaces:()=>[{active:true,machine:scenario.machine}],machines:()=>[{name:'pc2',layout:'ready'}],window:()=>({active:true}),appHome:()=>'/fixture',readTextFile:async file=>/\/tokens(-[a-z]+)?\.cjs$/.test(String(file))?null:'synthetic collector',notify(){},
 exec:async(_command,args,options)=>{
  const request=JSON.parse(args.at(-1));
  if(args[0].endsWith('reset-journal.cjs'))return {code:0,stdout:JSON.stringify({requestId:'fixture-request',observed:true,finished:true})};
  if(request.action){scenario.claims++;scenario.resetEntered.resolve();await scenario.resetRelease.promise;return {code:0,stdout:'{"result":"reset"}'};}
  const read=plans.get(options.on);assert.ok(read,'Every collector belongs to one enumerated event');plans.delete(options.on);
  assert.equal(request.reportId,read.name==='follow'?'target':undefined);read.entered.resolve();await read.release.promise;
  if(read.outcome==='throw')throw Error('Synthetic transport exception');
  if(read.outcome==='exit')return {code:1,stdout:''};
  if(read.outcome==='malformed')return {code:0,stdout:'not-json'};
  const entries=read.name==='follow'?[scenario.target]:[scenario.target,scenario.sibling];
  return {code:0,stdout:JSON.stringify({reports:entries.map(entry=>read.outcome==='account-error'?{...entry,report:{status:'error',error:'Synthetic account refusal'}}:{...entry,report:{...entry.report,
   windows:[{id:'weekly',usedPct:entry.id==='target'?(read.name==='follow'?5:15):40}]}})})};
 }},entry:'export * from "./plugins/usage/store.js";'});
// Token reads are their own job; with no token worker here it is a no-op.
const cx={spawn:fn=>fn.name==='usageTokenReads'?undefined:jobs.push(fn),sleep:async()=>{},notify(){}};
const cacheKey=machine=>`custom.usage.${machine===null?'local':'remote:'+machine}.cache`;
const outcomes=['success','account-error','throw','exit','malformed'];
let cases=0,checks=0;
for(const machine of [null,'pc2'])for(const provider of ['claude','codex'])for(const sameMachine of [true,false])
for(const otherOutcome of outcomes)for(const followOutcome of outcomes)for(const trace of orderings(sameMachine)) {
 state.clear();jobs.length=0;plans.clear();
 const peer=machine===null?'pc2':null,field=provider==='claude'?'claudeResets':'codexResets';
 const target={id:'target',sourceId:provider,sourceLabel:provider,account:{id:'target',organizationId:'org'},checkedAt:Date.now(),fetchedAt:new Date().toISOString(),
  report:{status:'available',windows:[{id:'weekly',usedPct:100}],resetCredits:{available:1,applicable:1},[field]:{available:1,groups:[{typeId:'full',name:'Full reset',grantId:'g',left:1,usable:true,covers:['weekly']}]}}};
 const sibling={...target,id:'sibling',account:{id:'sibling',organizationId:'org'},report:{...target.report,windows:[{id:'weekly',usedPct:30}]}};
 scenario={machine,target,sibling,claims:0,resetEntered:deferred(),resetRelease:deferred()};
 for(const route of [machine,peer])state.set(cacheKey(route),{version:5,reports:[target,sibling],at:Date.now(),loading:false});
 const facts=new Map([machine,peer].map(route=>[route,new Map([['target',{live:true,used:100}],['sibling',{live:true,used:30}]])]));
 const reads={};let confirmed=false,acceptedOrder=0,nextOrder=0,claim,receipt;
 const label=`${machine??'local'}/${provider}/${sameMachine?'full':'peer'}/${otherOutcome}/${followOutcome}/${trace.join(',')}`;
 async function start(name,route,outcome) {
  const read={name,route,outcome,postReset:confirmed,order:++nextOrder,entered:deferred(),release:deferred()};reads[name]=read;plans.set(route,read);
  const admitted=store.refresh(route,cx,{force:true,...(name==='follow'?{reportId:'target',signedIn:true,accountOnly:true,epoch:receipt.epoch}:{})});
  assert.notEqual(admitted,false,label+' unexpectedly refused a lease');assert.equal(jobs.length,1);
  read.work=jobs.shift()(cx);await read.entered.promise;
 }
 async function finish(name) {
  const read=reads[name];read.release.resolve();await read.work;
  const ids=name==='follow'?['target']:['target','sibling'];
  for(const id of ids) {
   const fact={live:read.outcome==='success',used:id==='target'?(name==='follow'?5:15):40};
   if(id==='target'&&confirmed) {
    // Reset invalidates target evidence from earlier reads. Within that reset,
    // the most recently admitted completed read owns its account's facts.
    if(!read.postReset||read.order<acceptedOrder)continue;
    acceptedOrder=read.order;for(const route of [machine,peer])facts.get(route).set(id,fact);
   }else facts.get(read.route).set(id,fact);
  }
 }
 for(const event of trace) {
  if(event==='resetStart') {claim=store.claimReset(machine,{provider,accountId:'target',organizationId:'org',grantId:'g'});await scenario.resetEntered.promise;}
  if(event==='confirm') {scenario.resetRelease.resolve();receipt=await claim;assert.equal(receipt.result,'reset');confirmed=true;acceptedOrder=0;
   for(const route of [machine,peer])facts.get(route).set('target',{live:false});}
  if(event==='otherStart')await start('other',sameMachine?machine:peer,otherOutcome);
  if(event==='otherEnd')await finish('other');
  if(event==='followStart')await start('follow',machine,followOutcome);
  if(event==='followEnd')await finish('follow');
  for(const route of [machine,peer]) {
   const data=store.cache(route),settingsReports=data.error?data.reports.map(e=>({...e,resetPending:true})):data.reports;
   const accounts=resetChoiceGroups(settingsReports,data.resetInventory).find(p=>p.id===provider).groups;
   for(const id of ['target','sibling']) {
    const entry=data.reports.find(e=>e.id===id),expected=facts.get(route).get(id),live=reportDisplayable(entry,data);
    assert.equal(live,expected.live,`${label} at ${event}, ${route??'local'}/${id}: live evidence`);
    const text=accounts.find(a=>a.id===id).options[0].trailing;
    assert.equal(text,expected.live?'1 available':undefined,`${label} at ${event}, ${route??'local'}/${id}: availability evidence`);
    if(live)assert.equal(entry.report.windows[0].usedPct,expected.used,`${label} at ${event}, ${route??'local'}/${id}: newer facts preserved`);
    checks++;
   }
  }
 }
 assert.equal(scenario.claims,1,label+' replayed a reset');assert.equal(jobs.length,0);assert.equal(plans.size,0);cases++;
}
console.log(`PASS: ${cases} generated reset/read orderings, ${checks} per-account live/availability/newer-fact invariant checks`);
