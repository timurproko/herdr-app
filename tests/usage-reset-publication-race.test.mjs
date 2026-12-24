// Production store, deferred fake transport. No credentials, processes or network.
import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
import {reportDisplayable,resetAvailability} from '../src/plugins/usage/model.js';
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
const reply=reports=>({code:0,stdout:JSON.stringify({reports})});
async function fixture(machine,provider='codex') {
 const state=new Map(),jobs=[],plans=new Map(),calls=[];let claims=0;
 const field=provider==='claude'?'claudeResets':'codexResets';
 const entry={id:'quota',sourceId:provider,sourceLabel:provider==='claude'?'Claude':'Codex',account:{id:'fixture',organizationId:'org'},checkedAt:Date.now(),fetchedAt:new Date().toISOString(),
  report:{status:'available',windows:[{id:'weekly',usedPct:100}],resetCredits:{available:1,applicable:1},[field]:{available:1,groups:[{typeId:'full',name:'Full reset',grantId:'g',left:1,usable:true,covers:['weekly']}]}}};
 const sibling={...entry,id:'sibling',account:{id:'other',organizationId:'org'},report:{...entry.report,windows:[{id:'weekly',usedPct:30}]}};
 const fresh={...entry,report:{...entry.report,windows:[{id:'weekly',usedPct:5}],resetCredits:{available:0,applicable:0},[field]:{available:0,groups:[],inventory:[{id:'full',label:'Full reset'}]}}};
 const key=m=>`custom.usage.${m===null?'local':'remote:'+m}.cache`,peer=machine===null?'pc2':null;
 for(const m of [machine,peer])state.set(key(m),{version:5,reports:[entry,sibling],at:Date.now(),loading:false});
 const host={shared:k=>state.get(k),setShared:(k,v)=>state.set(k,structuredClone(v)),checking:()=>false,spaces:()=>[{active:true,machine}],machines:()=>[{name:'pc2',layout:'ready'}],window:()=>({active:true}),
  appHome:()=>'/fixture',readTextFile:async file=>/\/tokens(-[a-z]+)?\.cjs$/.test(String(file))?null:'synthetic collector',notify(){},exec:async(_command,args,options)=>{
   const request=JSON.parse(args.at(-1));
   if(args[0].endsWith('reset-journal.cjs'))return {code:0,stdout:JSON.stringify({requestId:'fixture-request',observed:true,finished:true})};
   if(request.action){claims++;return {code:0,stdout:'{"result":"reset"}'};}
   calls.push({request,machine:options.on});const plan=plans.get(options.on)?.shift();
   if(!plan)return reply([fresh,sibling]);plan.entered.resolve();const answer=await plan.release.promise;if(answer instanceof Error)throw answer;return answer;
  }};
 const store=await loadMod({host,modules:{'space-color-state.js':{currentSpaceColor(){}}},entry:'export * from "./plugins/usage/store.js";'});
 // Token reads are their own job; with no token worker here it is a no-op.
 const cx={spawn:fn=>fn.name==='usageTokenReads'?undefined:jobs.push(fn),sleep:async()=>{},notify(){}};
 async function start(m,{follow=false,epoch=0}={}) {
  const plan={entered:deferred(),release:deferred()};plans.set(m,[...(plans.get(m)??[]),plan]);
  if(follow)await store.refreshAfterReset(m,cx,entry.id,epoch);else store.refresh(m,cx,{force:true});
  const work=jobs.shift()(cx);await plan.entered.promise;
  return async answer=>{plan.release.resolve(answer);await work;};
 }
 return {store,cx,start,entry,sibling,fresh,machine,peer,calls,get claims(){return claims;},claim:()=>store.claimReset(machine,{provider,accountId:'fixture',organizationId:'org',grantId:'g'})};
}
for(const machine of [null,'pc2'])for(const provider of ['claude','codex']) {
 const f=await fixture(machine,provider),result=await f.claim();
 const finishPeer=await f.start(f.peer),finishFollow=await f.start(machine,{follow:true,epoch:result.epoch});
 await finishPeer(reply([{...f.entry,report:{status:'error',error:'Peer quota request failed'}},f.sibling]));
 await finishFollow(reply([f.fresh]));
 for(const m of [machine,f.peer]) {
  const data=f.store.cache(m),entry=data.reports.find(e=>e.id===f.entry.id);
  assert.equal(entry.report.status,'available','Earlier peer failure cannot discard the later successful captured follow-up');
  assert.equal(entry.report.windows[0].usedPct,5);assert.equal(reportDisplayable(entry,data),true);
  assert.equal(resetAvailability(entry,'full'),0);
 }
 assert.equal(f.store.cache(machine).reports.find(e=>e.id===f.sibling.id).report.windows[0].usedPct,30);
 assert.equal(f.claims,1);
}
const failures=[()=>new Error('Synthetic transport exception'),()=>({code:1,stdout:''}),()=>({code:0,stdout:'not-json'})];
for(const machine of [null,'pc2'])for(const fail of failures) {
 // A failed captured follow-up becomes an account-scoped shared failure, not a
 // still-live pre-reset quota on another consumer.
 const f=await fixture(machine),result=await f.claim(),finish=await f.start(machine,{follow:true,epoch:result.epoch});
 assert.equal(reportDisplayable(f.store.cache(f.peer).reports[0],f.store.cache(f.peer)),false,'Pending reset invalidates live presentation before the failure arrives');
 await finish(fail());
 for(const m of [machine,f.peer]) {
  const data=f.store.cache(m),entry=data.reports.find(e=>e.id===f.entry.id);
  assert.equal(entry.report.status,'error');assert.equal(reportDisplayable(entry,data),false);
  assert.equal(resetAvailability(entry,'full'),undefined);assert.equal(entry.lastSuccessful.report.windows[0].usedPct,100);
 }
 assert.equal(f.claims,1);assert.equal(f.calls.length,1,'Transport failure never replays the reset or its collector');
 // A pre-reset transport failure arriving late cannot install a global error
 // which hides already-published healthy target facts.
 const g=await fixture(machine),finishOld=await g.start(g.peer),reset=await g.claim(),finishFresh=await g.start(machine,{follow:true,epoch:reset.epoch});
 await finishFresh(reply([g.fresh]));await finishOld(fail());
 const data=g.store.cache(g.peer),entry=data.reports.find(e=>e.id===g.entry.id);
 assert.equal(entry.report.windows[0].usedPct,5);assert.equal(reportDisplayable(entry,data),true);
 assert.equal(data.error,null);assert.equal(resetAvailability(entry,'full'),0);
 assert.equal(data.reports.find(e=>e.id===g.sibling.id).report.status,'error','Unrelated current-scope failure remains honest and scoped');
 // A global peer error that settled BEFORE the reset must also yield to newer
 // account facts, without claiming its unrelated failed accounts recovered.
 const h=await fixture(machine),finishBefore=await h.start(h.peer);await finishBefore(fail());
 assert.ok(h.store.cache(h.peer).error);
 const resetAfter=h.claim();const receipt=await resetAfter,finishAfter=await h.start(machine,{follow:true,epoch:receipt.epoch});await finishAfter(reply([h.fresh]));
 const recovered=h.store.cache(h.peer),target=recovered.reports.find(e=>e.id===h.entry.id);
 assert.equal(recovered.error,null);assert.equal(reportDisplayable(target,recovered),true);assert.equal(target.report.windows[0].usedPct,5);
 assert.equal(recovered.reports.find(e=>e.id===h.sibling.id).report.status,'error');
}
console.log('PASS: failure-first peer ordering, authoritative follow-up, thrown/nonzero/malformed transport failures and obsolete failure isolation');
