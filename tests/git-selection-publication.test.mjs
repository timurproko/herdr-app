// Real selection owner; immutable values and live guards, no page/controller double.
import assert from 'node:assert/strict';
import {loadMod} from '../tools/plugin-harness.mjs';
const reads=[],timers=[],jobs=[];let notifications=0,now=Date.now();
const {SelectionController,selectionTarget,selectionKey,selectedPullNumber}=await loadMod({mod:'custom-changes',globals:{Date:class extends Date{static now(){return now;}}},
  host:{hc:(args,options)=>new Promise(resolve=>reads.push({args,options,resolve}))},
  entry:'export {SelectionController,selectionTarget,selectionKey,selectedPullNumber} from "./selection-controller.js";'});
const target={cwd:'/repo',on:null,terminal:'t1',app:'claude-code',tab:'tab',space:'space'};
const native={address:'t1',labels:{'custom.claude.session':'first'}};
let enabled=true,repository='owner/repo',generation=0,loading=false,labelled=null,cached=null;
const facts=Object.freeze({root:'/repo',branch:'main',pages:Object.freeze({open:'unchanged'})});
const input=()=>({target:selectionTarget(target,[native]),context:JSON.stringify([target.cwd,target.on]),
  repository,generation,root:facts.root,branch:facts.branch,rootPending:false,loading,error:null,labelled,cached});
const owner=new SelectionController({input,current:input,enabled:()=>enabled});
const cx={notify:()=>notifications++,spawn:fn=>{const job=fn(cx);jobs.push(job);return job;},sleep:async()=>{},
  timer:{after:(ms,fn)=>{const timer={ms,at:now+ms,fn,cancel(){this.cancelled=true;}};timers.push(timer);return timer;}}};
const tick=async()=>{for(let i=0;i<40;i++)await Promise.resolve();};
const footer=number=>({code:0,stdout:JSON.stringify({how:'screen',complete:true,text:`Fable 5.2 · 166.0k/200.0k 83% · $4.6684\n⏵⏵ auto mode on (shift+tab to cycle) · PR #${number}`})});
const reply=async(index,number)=>{reads[index].resolve(footer(number));await tick();};
owner.sync(cx);const pending=owner.published;assert.ok(pending.busy);assert.equal(pending.pending,selectionKey(input().target));
assert.ok(Object.isFrozen(pending.identity));assert.equal(Object.isFrozen(target),false);assert.equal(Object.isFrozen(native),false);
await tick();assert.equal(reads.length,1);assert.deepEqual(Array.from(reads[0].args),['read','t1','--json','--lines','0']);
await reply(0,1);const first=owner.published;assert.equal(first.number,1);assert.equal(first.busy,false);assert.equal(first.resolved,first.key);
assert.equal(pending.busy,true,'An old publication does not mutate on completion');assert.equal(pending.number,null);
assert.throws(()=>first.identity.terminal='other',TypeError);
owner.sync(cx);assert.equal(owner.published,first,'Unchanged selection structurally shares its publication');
assert.equal('pages' in owner,false);assert.equal('pulls' in owner,false);assert.equal('counts' in owner,false);
// Same address/app/folder but another native session: stale reply and deadline
// must not resolve this replacement. No extra render is needed to finish either.
owner.sync(cx,true);await tick();assert.equal(reads.length,2);
native.labels['custom.claude.session']='replacement';assert.equal(reads[1].options.current(),false);
await reply(1,88);assert.notEqual(owner.published.number,88);owner.sync(cx);await tick();assert.equal(reads.length,3);
const replacement=owner.published;assert.notEqual(replacement.key,first.key);assert.equal(replacement.resolved,null);
await reply(2,99);assert.equal(owner.published.number,99);assert.equal(first.number,1);assert.equal(replacement.busy,true);
for(const timer of timers.filter(timer=>timer.cancelled))timer.fn(cx);
assert.equal(owner.published.number,99,'Retired native deadlines cannot overwrite a replacement');
// A late read from another repository or enable generation cannot cross scope.
for(const change of [()=>{repository='other/repo';},()=>{generation++;}]) {
 owner.sync(cx,true);await tick();const old=reads.length-1;change();assert.equal(reads[old].options.current(),false);
 owner.sync(cx);await tick();const fresh=reads.length-1;await reply(old,777);assert.notEqual(owner.published.number,777);await reply(fresh,99);
}
// Cached branch association is selection evidence; it never rewrites root facts.
cached={number:null,branch:'worker'};target.terminal='t2';native.address='t2';owner.sync(cx);
assert.equal(owner.published.branchHint,'worker');assert.equal(facts.branch,'main');assert.equal(facts.pages.open,'unchanged');
// Live labels supersede a previously resolved number without waiting for a poll.
labelled=7;owner.sync(cx);assert.equal(owner.published.number,7);labelled=8;owner.sync(cx);assert.equal(owner.published.number,8);
labelled=null;cached=null;target.terminal='hung';native.address='hung';owner.sync(cx);await tick();
const hung=reads.length-1,deadline=timers.at(-1);assert.equal(deadline.ms,15000);now=deadline.at;deadline.fn(cx);await tick();
const failed=owner.published;assert.equal(failed.busy,false);assert.equal(failed.failure,null,'A footer timeout follows main’s silent transient policy');assert.equal(failed.pending,failed.key);assert.ok(failed.retryUntil>now);
owner.sync(cx);await tick();assert.equal(reads.length-1,hung,'A finite failure cannot hot-loop reads');
const wake=timers.find(timer=>!timer.cancelled&&timer.at===failed.retryUntil);assert.ok(wake);now=failed.retryUntil;wake.fn(cx);await tick();const retry=reads.length-1;await reply(retry,9);await reply(hung,666);
assert.equal(owner.published.number,9);assert.equal(failed.failure,null);assert.equal(failed.pending,failed.key,'An old quiet publication stays unchanged after recovery');assert.ok(notifications>0);
const precedence={key:'known',resolved:'known',number:null,identity:{pullNumber:null},branch:'worker'};
const inventory=Object.freeze({pulls:Object.freeze({open:Object.freeze([{number:3,headRefName:'worker'}]),closed:Object.freeze([{number:4,headRefName:'worker'}])})});
assert.equal(selectedPullNumber(precedence,inventory,'open'),3);assert.equal(selectedPullNumber(precedence,inventory,'closed'),4);
assert.equal(selectedPullNumber({...precedence,identity:{pullNumber:5}},inventory,'open'),5);
assert.equal(selectedPullNumber({...precedence,number:6,identity:{pullNumber:5}},inventory,'open'),6);
assert.equal(selectedPullNumber({...precedence,resolved:null,number:6},inventory,'open'),undefined,'An old pin is never unresolved read permission');
for(let i=0;i<260;i++){target.terminal=`bounded-${i}`;native.address=target.terminal;owner.sync(cx);await tick();await reply(reads.length-1,i+1);}
assert.equal(owner.history.size,256);assert.equal([...owner.history.keys()].some(key=>key.includes('bounded-0"')),false);
owner.stop();assert.equal(owner.history.size,0);assert.equal(owner.published.number,null);
await Promise.all(jobs);
console.log('PASS independent selection publications, sharing, native replacement, repository/generation guards, cached hints, labels, deadlines and stale replies');
