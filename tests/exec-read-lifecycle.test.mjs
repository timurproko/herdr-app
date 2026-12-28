import assert from 'node:assert/strict';
import {createExecAdmission,EXEC_LEDGER} from '../src/integration/herdr/exec-admission.js';
import {loadMod} from '../tools/plugin-harness.mjs';
const {repositoryRead}=await loadMod({host:{},modules:{'pulls.js':'src/plugins/git/mod/pulls.js'},entry:'export {repositoryRead} from "./pulls.js";'});
const tick=()=>new Promise(r=>setImmediate(r)),state=new Map(),sleepers=[];
const queue=createExecAdmission({read:k=>state.get(k),write:(k,v)=>state.set(k,structuredClone(v)),sleep:()=>new Promise(r=>sleepers.push(r))});
const wake=async()=>{sleepers.splice(0).forEach(r=>r());await tick();};
let complete,calls=0,currentA=true,currentB=true;
const read=()=>{calls++;return new Promise(r=>complete=r);};
const a=queue(read,['git',['status']],{read:true,current:()=>currentA,on:'pc2'});
const b=queue(read,['git',['status']],{read:true,current:()=>currentB,on:'pc2'});
const obsolete=assert.rejects(a,/superseded/);currentA=false;
assert.equal(calls,1,'Equivalent read subscribers share the active dispatch');
complete({code:0,stdout:'confirmed'});await obsolete;assert.equal((await b).stdout,'confirmed','A surviving subscriber still receives its result');
let finish;const action=()=>{calls++;return new Promise(r=>finish=r);};
const one=queue(action,['same']);const firstFinish=finish;const two=queue(action,['same']);
assert.equal(calls,3,'Actions with identical args are separate explicit invocations');firstFinish('one');finish('two');await Promise.all([one,two]);

// Hold the common budget, then invalidate a real repositoryRead before dispatch.
const releases=[];for(let i=0;i<8;i++)void queue(()=>new Promise(r=>releases.push(r)),['block',i]);
let live=true,executed=0;
const exec=(command,args,options)=>queue(()=>{executed++;return {code:0,stdout:'fresh',stderr:''};},[command,args],options);
const pending=repositoryRead(exec,['api','graphql','query=x'],'owner/repo',{on:'pc2',current:()=>live});
const rejected=assert.rejects(pending,/superseded/);await tick();live=false;await wake();await rejected;
assert.equal(executed,0,'Git repository current predicate reaches native admission');
assert.equal(state.get(EXEC_LEDGER).waiting.length,0);
releases.forEach(r=>r({code:0}));await tick();
let route;
const readExec=(command,args,options)=>queue((_args,native)=>{route=native;return {code:0,stdout:'new',stderr:''};},[command,args],options);
assert.equal((await repositoryRead(readExec,['api','graphql','query=y'],'owner/repo',{on:'pc2',cwd:'/captured',current:()=>true})).stdout,'new');
assert.deepEqual(route,{on:'pc2',cwd:'/captured',timeout:30000});
// Eight held reservations: queue polls do not write every 100ms, but a
// healthy head keeps its ticket and FIFO position beyond the original expiry.
{
  let now=0,ledger,writes=0;const due=[],release=[],dispatch=[];
  const make=()=>createExecAdmission({read:()=>ledger,write:(_key,value)=>{ledger=structuredClone(value);writes++;},
    now:()=>now,sleep:ms=>new Promise(resolve=>due.push({at:now+ms,resolve}))});
  const queue=make(),peer=make(),ok={code:0};
  const held=Array.from({length:8},(_,i)=>queue(()=>new Promise(resolve=>release[i]=resolve),[i]));
  const first=queue(()=>{dispatch.push('first');return ok;},['first']);
  const second=peer(()=>{dispatch.push('second');return ok;},['second']);
  const ids=ledger.waiting.map(ticket=>ticket.id),before=writes;
  for(let turn=1;turn<=35;turn++){
    now+=100;for(const waiter of due.splice(0))if(waiter.at<=now)waiter.resolve();else due.push(waiter);
    await tick();
  }
  assert.deepEqual(ledger.waiting.map(ticket=>ticket.id),ids);
  assert.equal(writes-before,6,'Two tickets renew only once per second');
  assert.equal(ledger.active.length,8);
  release[0](ok);await held[0];
  now+=100;for(const waiter of due.splice(0))waiter.resolve();await first;
  now+=100;for(const waiter of due.splice(0))waiter.resolve();await second;
  assert.deepEqual(dispatch,['first','second']);release.forEach(resolve=>resolve(ok));await Promise.all(held);
}
console.log('PASS read coalescing, independent subscribers, non-coalesced actions, real Git queued-current guards, captured routing and bounded FIFO renewal writes');
