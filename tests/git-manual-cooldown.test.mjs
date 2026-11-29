import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
const {GitReads}=await loadMod({host:{},modules:{'pulls.js':'src/plugins/git/mod/pulls.js'},entry:'export {GitReads} from "./pulls.js";'});
const failure={code:1,stderr:'HTTP 502 Bad Gateway'},ok={code:0,stdout:'{}'};
const fixture=()=>{let now=1000;const r=new GitReads({now:()=>now,random:()=>1,debug(){},log(){}});return {r,advance:ms=>now+=ms};};
const manual=()=>({remaining:1,expires:2000});
const rejected=(r,key,options={},value=failure)=>assert.rejects(r.read(key,'owner/repo',options,()=>value),e=>e.quiet);
{
 const {r}=fixture();await rejected(r,['page']);const credit=manual();
 await r.read(['page'],'owner/repo',{manual:credit},()=>ok);assert.equal(credit.remaining,0);
 assert.equal(r.cooldowns.size,0,'Exact recovered client cooldown retires on successful manual evidence');
 let calls=0;await r.read(['checks'],'owner/repo',{manual:credit},()=>{calls++;return ok;});assert.equal(calls,1,'Dependent reads need no second bypass');
}
for(const variant of ['different-key','different-repository','machine','credential','obsolete','newer-same-key','newer-other-key','newer-rate','server-deadline','graphql-error']) {
 const {r}=fixture(),options={};await rejected(r,['page'],{},variant==='server-deadline'?{...failure,headers:{'Retry-After':'120'}}:failure);
 const scope=r.failureScope('owner/repo',{}),old=r.cooldowns.get(scope);let live=true;
 if(variant==='machine')options.on='peer';if(variant==='credential')options.credentialScope='other';
 const key=variant==='different-key'?['checks']:['page'],repo=variant==='different-repository'?'other/repo':'owner/repo';
 await r.read(key,repo,{...options,manual:manual(),current:()=>live},()=>{
  if(variant==='obsolete')live=false;
  if(variant==='newer-rate')r.refusal({code:1,stderr:'secondary rate limit'},'owner/repo',{});
  else if(variant.startsWith('newer-'))r.defer(failure,variant==='newer-same-key'?['page']:['checks'],'owner/repo',{});
  return variant==='graphql-error'?{code:0,stdout:JSON.stringify({errors:[{message:'Bad credentials'}]})}:ok;
 });
 assert.ok(r.cooldowns.has(scope),`${variant}: unrelated/newer/server/invalid/retired evidence cannot clear cooldown`);
 if(variant.startsWith('newer-')&&variant!=='newer-rate')assert.notEqual(r.cooldowns.get(scope),old);else assert.equal(r.cooldowns.get(scope),old);
 await assert.rejects(r.read(['followup'],'owner/repo',{},()=>assert.fail('Follow-up must obey preserved cooldown')),e=>e.quiet);
}
console.log('PASS exact manual recovery admits dependent reads, with request/route/credential/order/current/server-deadline and invalid-response guards');
