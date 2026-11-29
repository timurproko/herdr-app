// Same-folder agent navigation keeps the committed list instead of cold Loading.
import assert from 'node:assert/strict';
import {rowHarness,find,words,t} from './support/git-row.mjs';
const tick=async()=>{for(let i=0;i<30;i++)await Promise.resolve();};
const footer=number=>({code:0,stdout:JSON.stringify({how:'screen',complete:true,text:`Fable 5.2 · 166.0k/200.0k 83%\n⏵⏵ auto mode on (shift+tab to cycle) · PR #${number}`})});
const layout=tree=>{
  if(find(tree,'git-association-pending'))return 'loading';
  const pin=find(tree,'active-pull');
  return pin?'pin-'+[1,2,3,4,5,6,7,8,9].find(n=>find(pin,'pr-'+n)):'list';
};
const rows=tree=>[1,2,3,4,5,6,7,8,9].filter(n=>find(tree,'pr-'+n)).length;

async function setup(zoom,{commit=true}={}) {
  let execCalls=0;const reads=[];
  const h=await rowHarness({host:{hc:()=>new Promise((resolve,reject)=>reads.push({resolve,reject})),exec:async()=>{execCalls++;throw Error('unexpected data read');}}}),p=h.panel;
  h.setZoom(zoom);p.shown=()=>true;p.sectionEntry=true;h.cx.timer={after:()=>({cancel(){}})};
  p.agentLinks={pullNumber:terminal=>terminal==='known'?3:null,related:()=>null};
  p.pulls.open=Array.from({length:9},(_,i)=>h.facts.pullRow({number:i+1,title:'Known PR '+(i+1),state:'OPEN'}));
  if(commit)p.commitRepository();
  Object.assign(h.place,{terminal:'known',app:'codex'});p.syncAgent(h.cx);
  const paint=()=>h.render(()=>p.renderPulls(t));
  return {h,p,reads,paint,execs:()=>execCalls};
}

for(const zoom of [1,1.3]) {
  // Pointer or keyboard, no pin motion armed: the click target only changes selection.
  {
    const {h,p,reads,paint,execs}=await setup(zoom);
    const before=paint();assert.equal(layout(before),'pin-3');assert.equal(rows(before),9);
    const list=p.pulls.open;
    Object.assign(h.place,{terminal:'footer',app:'claude-code'});p.syncAgent(h.cx);await tick();
    assert.equal(p.associationPending(),true,'The destination association is still unknown');
    for(let i=0;i<3;i++){const held=paint();assert.equal(layout(held),'pin-3','Previous coherent layout stays while the footer is held');assert.equal(rows(held),9);assert.doesNotMatch(words(held).join(' '),/Loading/);}
    assert.equal(p.pullFeedback().cold,false,'No cold activity state while the list is shown');
    assert.equal(p.pulls.open,list,'Same row array: nothing was reloaded');
    assert.equal(execs(),0);assert.equal(reads.length,1,'One footer read, no repository reads');
    reads[0].resolve(footer(7));await tick();
    const resolved=[paint(),paint()];
    assert.ok(resolved.every(tree=>layout(tree)==='pin-7'),'The resolved destination publishes once');
    assert.ok(resolved.every(tree=>rows(tree)===9));
  }
  // A failed or hung footer keeps the list and shows the existing actionable error.
  for(const failure of ['exit','reject']) {
    const {h,p,reads,paint}=await setup(zoom);paint();
    Object.assign(h.place,{terminal:'footer',app:'claude-code'});p.syncAgent(h.cx);await tick();
    assert.equal(layout(paint()),'pin-3');
    if(failure==='reject')reads[0].reject(Error('offline'));else reads[0].resolve({code:1,stdout:''});await tick();
    const failed=paint();assert.equal(rows(failed),9);assert.ok(find(failed,'git-read-error'));assert.doesNotMatch(words(failed).join(' '),/Loading/);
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
console.log('PASS same-folder navigation keeps the committed list and previous pin, then publishes the resolved pin once, at 100/130%');
