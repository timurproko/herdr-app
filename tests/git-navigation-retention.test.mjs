// Same-folder agent navigation keeps the committed list instead of cold Loading.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {rowHarness,find,words,t} from './support/git-row.mjs';
const tick=async()=>{for(let i=0;i<80;i++)await Promise.resolve();};
const footer=number=>({code:0,stdout:JSON.stringify({how:'screen',complete:true,text:`Fable 5.2 · 166.0k/200.0k 83%\n⏵⏵ auto mode on (shift+tab to cycle) · PR #${number}`})});
const layout=tree=>{
  if(find(tree,'git-association-pending'))return 'loading';
  const pin=find(tree,'active-pull');
  return pin?'pin-'+[1,2,3,4,5,6,7,8,9].find(n=>find(pin,'pr-'+n)):'list';
};
const rows=tree=>[1,2,3,4,5,6,7,8,9].filter(n=>find(tree,'pr-'+n)).length;

async function setup(zoom,{commit=true,exec}={}) {
  let execCalls=0,clock=Date.now();const reads=[],timers=[];
  const h=await rowHarness({scope:'all',globals:{Date:class extends Date{static now(){return clock;}}},host:{hc:()=>new Promise((resolve,reject)=>reads.push({resolve,reject})),exec:exec??(async()=>{execCalls++;throw Error('unexpected data read');})}}),p=h.panel;
  h.setZoom(zoom);p.shown=()=>true;p.sectionEntry=true;h.cx.timer={after(ms,fn){const timer={at:clock+ms,fn,cancel(){this.cancelled=true;}};timers.push(timer);return timer;}};
  p.agentLinks={pullNumber:terminal=>terminal==='known'?3:null,related:()=>null};
  p.pulls.open=Array.from({length:9},(_,i)=>h.facts.pullRow({number:i+1,title:'Known PR '+(i+1),state:'OPEN'}));
  if(commit)p.commitRepository();
  Object.assign(h.place,{terminal:'known',app:'codex'});p.syncAgent(h.cx);
  const paint=()=>h.render(()=>p.renderPulls(t));
  return {h,p,reads,paint,timers,setTime:at=>{clock=at;},execs:()=>execCalls};
}

for(const zoom of [1,1.3]) {
  // Pointer or keyboard, no pin motion armed: the click target only changes selection.
  {
    const {h,p,reads,paint,execs}=await setup(zoom);
    const before=paint();assert.equal(layout(before),'pin-3');assert.equal(rows(before),9);
    const list=p.pulls.open;
    Object.assign(h.place,{terminal:'footer',app:'claude-code'});p.syncAgent(h.cx);await tick();
    assert.equal(p.associationPending(),true,'The destination association is still unknown');
    for(let i=0;i<3;i++){const held=paint();assert.equal(layout(held),'pin-3','Previous coherent layout stays while the footer is held');assert.equal(rows(held),9);assert.doesNotMatch(words(held).join(' '),/Loading|Refreshing…/);}
    assert.equal(p.pullFeedback().cold,false,'No cold activity state while the list is shown');
    assert.equal(p.pulls.open,list,'Same row array: nothing was reloaded');
    assert.equal(execs(),0);assert.equal(reads.length,1,'One footer read, no repository reads');
    reads[0].resolve(footer(7));await tick();
    const resolved=[paint(),paint()];
    assert.ok(resolved.every(tree=>layout(tree)==='pin-7'),'The resolved destination publishes once');
    assert.ok(resolved.every(tree=>rows(tree)===9));
  }
  // Unknown/transient footer failures retain the pin quietly; real auth stays
  // actionable. Transient deadlines recover through the existing owner wake.
  for(const failure of ['exit','reject','auth','timeout','reset']) {
    const {h,p,reads,paint,timers,setTime}=await setup(zoom);paint();
    Object.assign(h.place,{terminal:'footer',app:'claude-code'});p.syncAgent(h.cx);await tick();
    assert.equal(layout(paint()),'pin-3');
    if(failure==='reject'||failure==='reset')reads[0].reject(Error(failure==='reset'?'connection reset by peer':'offline'));
    else reads[0].resolve(failure==='timeout'?{code:0,timed_out:true}:failure==='auth'?{code:1,stderr:'HTTP 401: Bad credentials'}:{code:1,stdout:''});await tick();
    const failed=paint();assert.equal(rows(failed),9);assert.equal(layout(failed),'pin-3');assert.equal(Boolean(find(failed,'git-read-error')),failure==='auth');assert.doesNotMatch(words(failed).join(' '),/Loading|Refreshing…|Bad credentials|connection reset/);
    if(failure==='auth')assert.match(words(failed).join(' '),/Sign in/);
    p.syncAgent(h.cx);await tick();assert.equal(reads.length,1,'Unresolved footer cannot hot-loop from rendering');
    const deadline=p.agentRetry.until;setTime(deadline);
    if(['timeout','reset'].includes(failure)){const wake=timers.find(timer=>!timer.cancelled&&timer.at===deadline);assert.ok(wake);wake.fn(h.cx);}
    else p.syncAgent(h.cx,true);
    await tick();assert.equal(reads.length,2);assert.equal(layout(paint()),'pin-3');reads[1].resolve(footer(7));await tick();assert.equal(layout(paint()),'pin-7');assert.equal(rows(paint()),9);
  }
  // Cold or uncommitted rows have nothing coherent to keep: existing Loading stays.
  {
    const {h,p,reads,paint}=await setup(zoom,{commit:false});paint();
    Object.assign(h.place,{terminal:'footer',app:'claude-code'});p.syncAgent(h.cx);await tick();
    assert.equal(layout(paint()),'loading');reads[0].resolve(footer(5));await tick();assert.equal(layout(paint()),'pin-5');
  }
  // A list never painted in this folder is not retained either.
  {
    const {h,p,paint}=await setup(zoom);
    Object.assign(h.place,{terminal:'footer',app:'claude-code'});p.syncAgent(h.cx);await tick();
    assert.equal(layout(paint()),'loading');
  }
}

const metadata=n=>({number:n,title:'Older PR '+n,url:`https://github.com/owner/repo/pull/${n}`,state:'OPEN',isDraft:false,headRefOid:'new',commits:{nodes:[{commit:{statusCheckRollup:null}}]}});
for(const zoom of [1,1.3]) {
  // Out-of-page destination: keep the list and the painted pin through the
  // footer read and the targeted read, until replacement, failure or absence.
  for(const outcome of ['success','503','missing']) {
    const targets=[];
    const {h,p,reads,paint,timers,setTime}=await setup(zoom,{exec:()=>new Promise(resolve=>targets.push(resolve))});paint();
    Object.assign(h.place,{terminal:'footer',app:'claude-code'});p.syncAgent(h.cx);await tick();
    reads[0].resolve(footer(99));await tick();
    assert.equal(layout(paint()),'pin-3','Footer resolved to an older PR: previous layout stays');
    p.loadRelatedPull(h.cx);await tick();assert.equal(targets.length,1,'The targeted read is in flight');
    for(let i=0;i<3;i++){const held=paint();assert.equal(layout(held),'pin-3',`${outcome}: held target read keeps the painted pin`);assert.equal(rows(held),9);assert.doesNotMatch(words(held).join(' '),/Loading|Refreshing…/);}
    if(outcome==='success')targets[0]({code:0,stdout:JSON.stringify({data:{repository:{pr99:metadata(99)}}})});
    else if(outcome==='503')targets[0]({code:1,stderr:'HTTP 503 Service Unavailable'});
    else targets[0]({code:1,stderr:'GraphQL: Could not resolve to a PullRequest with the number of 99.',stdout:JSON.stringify({data:{repository:{pr99:null}},errors:[{path:['repository','pr99'],message:'Could not resolve to a PullRequest with the number of 99.'}]})});
    await tick();
    const settled=paint();assert.equal(rows(settled),9);assert.doesNotMatch(words(settled).join(' '),/Loading|Refreshing…/);
    if(outcome==='success')assert.ok(find(find(settled,'active-pull'),'pr-99'),'The resolved older PR is pinned once it arrives');
    if(outcome==='503'){
      assert.equal(layout(settled),'pin-3');assert.equal(find(settled,'git-read-error'),undefined,'Transient target failure keeps the list without red text');
      const deadline=p.readWake.due,wake=timers.find(timer=>!timer.cancelled&&timer.at===deadline);assert.ok(wake);setTime(deadline);wake.fn(h.cx);await tick();
      assert.equal(targets.length,2);assert.equal(layout(paint()),'pin-3');targets[1]({code:0,stdout:JSON.stringify({data:{repository:{pr99:metadata(99)}}})});await tick();assert.ok(find(find(paint(),'active-pull'),'pr-99'));
    }
    if(outcome==='missing')assert.equal(layout(settled),'list','Authoritative absence releases to the final unpinned list');
  }
  // The previous pin is the one actually painted, whatever produced it; a
  // destination tab number cannot move it before the footer resolves.
  for(const source of ['tab','branch','none']) {
    const {h,p,reads,paint}=await setup(zoom);
    p.agentLinks={pullNumber:()=>null,related:()=>null};
    if(source==='branch'){p.pulls.open=p.pulls.open.map(pr=>pr.number===5?{...pr,headRefName:'work-5'}:pr);p.commitRepository();p.branch='work-5';}
    Object.assign(h.place,{terminal:'source',app:'codex',pullNumber:source==='tab'?3:null});p.syncAgent(h.cx);
    const expected={tab:'pin-3',branch:'pin-5',none:'list'}[source];
    assert.equal(layout(paint()),expected);
    Object.assign(h.place,{terminal:'footer-target',app:'claude-code',pullNumber:7});p.syncAgent(h.cx);await tick();
    for(let i=0;i<3;i++)assert.equal(layout(paint()),expected,`${source}: destination tab cannot repin before its footer`);
    reads[0].resolve(footer(8));await tick();
    assert.equal(layout(paint()),'pin-8','The footer result publishes in one step');
  }
}

// A native deadline abort skips render's cleanup. Nothing outside render may
// keep using that frame: guards and actions after the abort resolve live state.
{
  let place;
  const h=await rowHarness({scope:'all',modules:{'location.js':{location:snapshot=>snapshot?.place??place}}}),p=h.panel;
  place=h.place;Object.assign(place,{terminal:'old',app:'codex'});p.shown=()=>true;
  p.agentLinks={presentationSnapshot:()=>({place:{...place},hosts:[]}),pullNumber:()=>null,related:()=>null};
  p.renderPanel=vm.runInNewContext('(function(){ for(;;){} })');
  assert.throws(()=>new vm.Script('p.render(cx)').runInNewContext({p,cx:h.cx},{timeout:20}),error=>error.code==='ERR_SCRIPT_EXECUTION_TIMEOUT');
  assert.ok(p.renderAttempt,'The abort bypassed render cleanup, as the native watchdog does');
  Object.assign(place,{terminal:'new',cwd:'/new',pullNumber:4});
  p.context=JSON.stringify(['/new',null]);p.syncAgent(h.cx);
  assert.equal(JSON.parse(p.selection).terminal,'new','A non-render syncAgent resolves the live selection');
  assert.equal(p.pinNumber(),4,'Pin lookup outside render is live');
  p.aggregate.sync=()=>false;p.context=JSON.stringify(['/repo',null]);p.refresh(h.cx,false);
  assert.equal(p.context,JSON.stringify(['/new',null]),'A refresh after the abort follows the live folder');
}
console.log('PASS same-folder navigation keeps the committed list and the painted pin through footer and older-PR reads, publishes the destination once, and no frame outlives an aborted render, at 100/130%');
