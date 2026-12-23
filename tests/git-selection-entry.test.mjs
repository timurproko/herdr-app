// Actual ordinary panel, real owners and completion turns; independent native
// post-layout receipts preserve pin/no-pin through footer and older-target IO.
import assert from 'node:assert/strict';
import {rowHarness,find,rowGeometry} from './support/git-row.mjs';
const tick=async()=>{for(let i=0;i<80;i++)await Promise.resolve();};
const footer=number=>({code:0,stdout:JSON.stringify({how:'screen',complete:true,text:`Fable 5.2 · 166.0k/200.0k 83%\n⏵⏵ auto mode on (shift+tab to cycle) · PR #${number}`})});
for(const zoom of [1,1.3])for(const pin of [null,1,88])for(const outcome of ['success','quiet','failure','absence']) {
  const screens=[],reads=[],h=await rowHarness({scope:'all',host:{hc:()=>new Promise(resolve=>screens.push(resolve)),exec:(_command,args)=>new Promise(resolve=>reads.push({args,resolve}))}}),p=h.panel;
  h.setZoom(zoom);h.cx.timer={after:()=>({cancel(){}})};p.shown=()=>true;p.branch='main';
  p.agentLinks={pullNumber:()=>null,related:()=>null,refresh(){}};p.syncAggregate=()=>false;p.aggregate.stop=()=>{};
  p.pullsDue=()=>false;p.syncWebhooks=()=>{};p.syncChecksFallback=()=>{};p.syncMotionPreference=()=>{};
  const own=number=>p.publishPull(h.facts.pullRow({number,title:`Row ${number}`,state:'OPEN'}),p.factOrder.begin()).value;
  p.pulls.open=[own(1),own(2)];p.counts={open:2,closed:0};p.agentPull=pin;if(pin===88)p.relatedPull=own(88);
  p.agentResolved=JSON.stringify(h.place);p.selectionOwner().commit(p.selectionInput());p.commitRepository();
  p.publishedEntryIdentity=p.captureInput().entryIdentity;
  let rendering=false;
  for(const name of ['repositoryController','selectionController'])p[name]=new Proxy(p[name],{set(owner,key,value){assert.equal(rendering,false,`${name}.${String(key)} cannot mutate in a content frame`);return Reflect.set(owner,key,value);}});
  const paint=()=>h.render(()=>{rendering=true;try{return p.render(h.cx);}finally{rendering=false;}});
  const first=paint(),source=p.pullPresentation,sourceRepository=p.repositoryOwner().published,sourceSelection=p.selectionOwner().published;
  const y=rowGeometry(first,390,zoom,600).get(find(first,'pr-1')).y;
  assert.equal(source.pinned?.number??null,pin);
  Object.assign(h.place,{terminal:'destination',app:'claude-code',pullNumber:99});
  const entering=paint();assert.equal(Boolean(find(entering,'active-pull')),pin!=null);
  assert.equal(p.pullPresentation,source);assert.equal(p.repositoryOwner().published,sourceRepository,'Mismatch build cannot advance repository state');
  assert.equal(p.selectionOwner().published,sourceSelection,'Mismatch build cannot advance selection state');
  await tick();assert.equal(screens.length,1);assert.equal(reads.length,0,'A retained targeted-only source is display, not new target demand');
  screens[0](footer(99));await tick();assert.equal(reads.length,1,'Footer completion starts the destination read without another render');
  assert.match(reads[0].args.join(' '),/pr99/);assert.doesNotMatch(reads[0].args.join(' '),/pr88:/);
  for(let n=0;n<3;n++) {
    const waiting=paint();assert.equal(p.pullPresentation.pinned?.number??null,pin);
    assert.equal(rowGeometry(waiting,390,zoom,600).get(find(waiting,'pr-1')).y,y);
    assert.equal(Boolean(find(waiting,'active-pull')),pin!=null);
  }
  const value=outcome==='success'?{code:0,stdout:JSON.stringify({data:{repository:{pr99:{number:99,title:'Destination',state:'OPEN',url:'https://github.com/owner/repo/pull/99',baseRepository:{nameWithOwner:'owner/repo'}}}}})}
    :outcome==='absence'?{code:1,stderr:'Could not resolve to a PullRequest with the number of 99.',stdout:JSON.stringify({data:{repository:{pr99:null}},errors:[{path:['repository','pr99'],message:'Could not resolve to a PullRequest with the number of 99.'}]})}
    :{code:1,stderr:outcome==='quiet'?'HTTP 403 API rate limit exceeded':'HTTP 503 Service Unavailable'};
  reads[0].resolve(value);await tick();assert.equal(p.pullLoading,false);
  const final=paint();
  if(outcome==='success')assert.ok(find(find(final,'active-pull'),'pr-99'));
  else if(outcome==='absence'){assert.equal(find(final,'active-pull'),undefined);assert.equal(find(final,'pr-88'),undefined);}
  else {assert.equal(p.pullPresentation.pinned?.number??null,pin);assert.equal(rowGeometry(final,390,zoom,600).get(find(final,'pr-1')).y,y);}
  assert.equal(find(final,'git-loading-track'),undefined,'No active line after completion, refusal or failure');
  assert.equal(source.pinned?.number??null,pin);assert.equal(sourceSelection.number,pin);assert.equal(sourceRepository.pulls.open.length,2);
  for(let n=0;n<3;n++)paint();await tick();assert.equal(reads.length,1,'No retry loop from repeated frames');p.close();
}
// The entry seam notices replacement at the same terminal address, not only
// navigation. Its first frame retains display while fresh footer IO catches up.
{
  const native={address:'t1',state:'live',labels:{'custom.claude.session':'first'}},screens=[],reads=[];
  const h=await rowHarness({scope:'all',host:{terminals:()=>[native],hc:()=>new Promise(resolve=>screens.push(resolve)),exec:async(_cmd,args)=>{reads.push(args);return {code:1,stderr:'unexpected IO'};}}}),p=h.panel;
  Object.assign(h.place,{app:'claude-code'});h.cx.timer={after:()=>({cancel(){}})};
  p.shown=()=>true;p.syncAggregate=()=>false;p.aggregate.stop=()=>{};p.pullsDue=()=>false;
  p.syncWebhooks=()=>{};p.syncChecksFallback=()=>{};p.syncMotionPreference=()=>{};
  p.agentLinks={pullNumber:()=>null,related:()=>null,refresh(){}};
  p.pulls.open=[1,2].map(number=>p.publishPull(h.facts.pullRow({number,title:`Row ${number}`,state:'OPEN'}),p.factOrder.begin()).value);
  p.agentPull=1;p.agentResolved=JSON.stringify(p.selectedTarget());p.selectionOwner().commit(p.selectionInput());p.commitRepository();p.publishedEntryIdentity=p.captureInput().entryIdentity;
  h.render(()=>p.render(h.cx));const source=p.pullPresentation,oldSelection=p.selectionOwner().published;
  native.labels['custom.claude.session']='replacement';const entry=h.render(()=>p.render(h.cx));
  assert.ok(find(find(entry,'active-pull'),'pr-1'));assert.equal(p.selectionOwner().published,oldSelection);
  await tick();assert.equal(screens.length,1);assert.equal(reads.length,0);screens[0](footer(2));await tick();
  assert.equal(p.selectionOwner().published.number,2);assert.notEqual(p.selectionOwner().published.key,oldSelection.key);
  assert.equal(source.pinned.number,1);assert.ok(find(find(h.render(()=>p.render(h.cx)),'active-pull'),'pr-2'));p.close();
}
console.log('PASS actual ordinary publications and native-receipted source pin/no-pin through footer -> PR 99 -> success/refusal/failure/absence at 100/130%, without retained read authority');
