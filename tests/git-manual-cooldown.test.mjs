import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
const {GitReads}=await loadMod({host:{},modules:{'pulls.js':'src/plugins/git/mod/pulls.js'},entry:'export {GitReads} from "./pulls.js";'});
const failure={code:1,stderr:'HTTP 502 Bad Gateway'},ok={code:0,stdout:'{}'};
const phases=['list','target','checks-detail','association','counts'];
const fixture=()=>{let now=1000;const r=new GitReads({now:()=>now,random:()=>1,debug(){},log(){}});return {r,advance:ms=>now+=ms};};
const fail=(r,key,repo='owner/repo',options={},value=failure)=>assert.rejects(r.read([key],repo,options,()=>value),e=>e.quiet);
let cases=0;
// Cross operation matrix: the failed dependency need not be the first request.
// Both domain owners use this same scoped transport policy, locally/remotely.
for(const view of ['ordinary','coordinator'])for(const on of [null,'peer'])for(const origin of phases) {
 const {r}=fixture(),route={on};await fail(r,origin,'owner/repo',route);
 await fail(r,'unrelated','other/repo',route);
 const scope=r.failureScope('owner/repo',route),old=r.cooldowns.get(scope),other=r.cooldowns.get(r.failureScope('other/repo',route));
 const manual=r.beginManual(route);let calls=0;
 for(const phase of phases)await r.read([phase],'owner/repo',{...route,manual},()=>{calls++;return ok;});
 assert.equal(calls,5,`${view}/${on}/${origin}: all five refresh operations dispatch once`);
 assert.equal(manual.remaining,0,'Transient recovery does not multiply rate-limit credits');
 assert.equal(r.cooldowns.get(scope),old,'A successful prefix does not retire the whole refresh prematurely');
 r.finishManual(manual);assert.equal(r.cooldowns.has(scope),false,'A successful complete refresh retires covered client backoff');
 assert.equal(r.cooldowns.get(r.failureScope('other/repo',route)),other,'Unqueried repository failure remains');
 assert.equal(r.manualCurrent(manual),false);cases++;
}
// Footer/root associations are a separate local read scope but belong to the
// same captured machine and manual job, not a second one-use recovery attempt.
{
 const {r}=fixture(),local={on:'peer',cwd:'/repo',local:true};
 await fail(r,'checks-detail','owner/repo',{on:'peer'});await fail(r,'association',null,local);
 const manual=r.beginManual({on:'peer'});
 for(const phase of phases)await r.read([phase],'owner/repo',{on:'peer',manual},()=>ok);
 await r.read(['association'],null,{...local,manual},()=>ok);r.finishManual(manual);
 assert.equal(r.cooldowns.size,0,'Both covered remote and local association scopes retire together');
}
// Scope health belongs to GitHub, not every process sharing its lifetime.
// Exercise accepted nonzero contracts, local errors and control refusals after
// a healthy prefix, so an erroneous flag would block a later dependency.
for(const variant of ['local-detached','local-other-exit','local-throw','accepted-exit','accepted-envelope','obsolete-control','capacity-control','github-exit','github-throw']) {
 const {r}=fixture();await fail(r,'checks-detail');const manual=r.beginManual();
 await r.read(['list'],'owner/repo',{manual},()=>ok);
 const local=variant.startsWith('local-'),accepted=variant.startsWith('accepted-'),options={manual,...(local?{local:true,cwd:'/repo'}:{}),
  ...(accepted?{acceptResult:reply=>reply.code===7}:{})};
 const read=r.read(['contract'],local?null:'owner/repo',options,()=>{
  if(variant.endsWith('-throw'))throw Error('Read failed');
  if(variant==='obsolete-control')throw Object.assign(Error('Superseded'),{quiet:true,quietCause:'obsolete'});
  if(variant==='capacity-control')throw Object.assign(Error('Capacity'),{quiet:true,quietCause:'refusal',kind:'capacity'});
  return {code:accepted?7:variant==='local-detached'?1:2,stdout:variant==='accepted-envelope'?JSON.stringify({errors:[{message:'Expected scoped absence'}]}):''};
 });
 if(variant.endsWith('-throw')||variant.endsWith('-control'))await assert.rejects(read);else await read;
 const failed=variant.startsWith('github-');
 assert.equal(Boolean(manual.recovery.failed),failed,`${variant}: only genuine unaccepted GitHub failures poison recovery`);
 if(!failed)await r.read(['checks-detail'],'owner/repo',{manual},()=>ok);
 r.finishManual(manual);assert.equal(r.cooldowns.has(r.failureScope('owner/repo',{})),failed,`${variant}: covered backoff retires only on valid completion`);
}
for(const variant of ['machine','credential','obsolete','superseded','expired','newer-same-key','newer-other-key','newer-rate','server-deadline','graphql-error','failed-refresh']) {
 const {r}=fixture(),route={};await fail(r,'checks-detail','owner/repo',route,variant==='server-deadline'?{...failure,headers:{'Retry-After':'120'}}:failure);
 const scope=r.failureScope('owner/repo',route),old=r.cooldowns.get(scope);let live=true,calls=0;
 const manual=r.beginManual(route,()=>live);
 if(variant==='machine')route.on='peer';if(variant==='credential')route.credentialScope='other';
 if(variant==='expired')manual.expires=0;
 if(variant==='superseded')r.finishManual(manual,false);
 if(variant==='server-deadline'||variant==='expired'||variant==='superseded') {
  await assert.rejects(r.read(['list'],'owner/repo',{manual},()=>assert.fail('No expired, retired or server-deadline bypass')),e=>e.quiet);
 } else {
  await r.read(['list'],'owner/repo',{...route,manual},()=>{
   calls++;
   if(variant==='obsolete')live=false;
   if(variant==='newer-rate')r.refusal({code:1,stderr:'secondary rate limit'},'owner/repo',{});
   else if(variant.startsWith('newer-'))r.defer(failure,[variant==='newer-same-key'?'list':'checks-detail'],'owner/repo',{});
   return variant==='graphql-error'?{code:0,stdout:JSON.stringify({errors:[{message:'Bad credentials'}]})}:ok;
  });
  if(variant==='failed-refresh')await assert.rejects(r.read(['checks-detail'],'owner/repo',{manual},()=>failure),e=>e.quiet);
 }
 r.finishManual(manual);
 assert.ok(r.cooldowns.has(scope),`${variant}: no unrelated/newer/server/invalid/retired failure may be cleared`);
 if(!variant.startsWith('newer-')&&variant!=='failed-refresh')assert.equal(r.cooldowns.get(scope),old);
}
{
 const {r}=fixture();await fail(r,'checks-detail');const manual=r.beginManual();let calls=0;
 await r.read(['list'],'owner/repo',{manual},()=>{calls++;return ok;});
 for(let n=0;n<10;n++)await assert.rejects(r.read(['list'],'owner/repo',{manual},()=>{calls++;return ok;}),e=>e.quiet);
 assert.equal(calls,1,'One refresh cannot repeatedly bypass the same operation during a retry wake');
 r.finishManual(manual,false);assert.equal(r.cooldowns.size,1,'An incomplete refresh grants no success retirement');
}
console.log(`PASS ${cases} view/route/origin × five-operation recovery matrices, local associations, covered-only completion, per-operation no-flood and identity/order/server/lifetime guards`);
