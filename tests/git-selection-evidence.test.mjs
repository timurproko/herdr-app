// Qualified selection publications outrank passive discovery/history hints.
import assert from 'node:assert/strict';
import {rowHarness,find} from './support/git-row.mjs';
const tick=async()=>{for(let i=0;i<80;i++)await Promise.resolve();};
const footer=number=>({code:0,stdout:JSON.stringify({how:'screen',complete:true,text:
  `Fable 5.2 · 166.0k/200.0k 83%\n⏵⏵ auto mode on (shift+tab to cycle)${number==null?'':` · PR #${number}`}`})});
for(const zoom of [1,1.3])for(const [accepted,branch,expected]of [[2,null,2],[null,null,null],[null,'new-branch',2]]) {
  const h=await rowHarness({host:{hc:async()=>footer(accepted)}}),p=h.panel;
  h.setZoom(zoom);Object.assign(h.place,{app:'claude-code',space:'s',tab:'tab'});
  h.cx.timer={after:()=>({cancel(){}})};
  p.shown=()=>true;p.syncAggregate=()=>false;p.pullsDue=()=>false;p.branch=branch;
  p.syncChecksFallback=()=>{};p.syncWebhooks=()=>{};p.syncMotionPreference=()=>{};
  let labelled=null;
  p.agentLinks={cachedRepository:()=> 'owner/repo',cachedAssociation:()=>({number:1,branch:'old-branch'}),
    pullNumber:()=>labelled,related:()=>null,refresh(){}};
  p.pulls.open=[1,2].map(number=>p.publishPull(h.facts.pullRow({number,title:`PR ${number}`,state:'OPEN',
    headRefName:number===1?'old-branch':'new-branch'}),p.factOrder.begin()).value);
  p.counts={open:2,closed:0};p.commitRepository();
  p.syncAgent(h.cx);assert.equal(p.selectionOwner().published.number,1,'The still-fresh discovery association was actually accepted first');
  p.syncAgent(h.cx,true);await tick();
  const selected=p.selectionOwner().published;
  assert.equal(selected.number,accepted);assert.equal(selected.branch,branch);
  const history=p.agentAssociations.get(JSON.stringify([selected.key,'owner/repo']));
  assert.equal(history.number,accepted,'The newer footer also replaced association history, including null');
  // Even a disagreeing passive label hint cannot override an already qualified
  // owner decision during projection. A later real owner turn reconciles labels.
  if(accepted===2)labelled=1;
  p.publishedEntryIdentity=p.captureInput().entryIdentity;
  for(let i=0;i<3;i++) {
    const entry=p.entryPresentation(p.captureInput(),false),tree=h.render(()=>p.render(h.cx));
    assert.equal(entry.associationResolved,true);
    assert.equal(entry.pinned?.number??null,expected,'Projection consumes accepted number/null and branch, not stale discovery');
    const pin=find(tree,'active-pull');
    assert.equal(Boolean(pin),expected!=null);
    if(expected!=null)assert.ok(find(pin,`pr-${expected}`),'The actual panel matches its selection publication');
    assert.equal(p.selectionOwner().published,selected,'Building cannot rewrite the accepted owner decision');
  }
  p.close();
}
// A fresh authoritative Open page remains usable even when the untouched
// Closed task seed no longer has a compatible provider. That seed is not pin
// or branch evidence for the fresh page, and remains cold when selected itself.
{
  const h=await rowHarness(),p=h.panel;p.branch='stale-branch';
  p.agentLinks={pullNumber:()=>null,related:()=>null};
  const own=(number,state,headRefName)=>p.publishPull(h.facts.pullRow({number,title:`PR ${number}`,state,headRefName}),p.factOrder.begin()).value;
  p.pulls={open:[own(1,'OPEN','fresh-branch')],closed:[own(99,'CLOSED','stale-branch')]};
  p.entrySource={parent:'unverified-coordinator',scope:'old',machine:null,providerGeneration:0};
  p.seedTabs={open:false,closed:true};p.entrySeed=false;p.commitRepository();
  p.agentResolved=JSON.stringify(h.place);p.selectionOwner().commit(p.selectionInput());
  const fresh=p.entryPresentation(p.captureInput(),false);
  assert.equal(fresh.cold,false);assert.equal(fresh.rows[0].number,1);
  assert.equal(fresh.repository.pulls.closed,null,'Incompatible unselected seed cannot contribute fallback facts');
  assert.equal(fresh.pinned,null);
  p.view='closed';assert.equal(p.entryPresentation(p.captureInput(),false).cold,true);p.close();
}
console.log('PASS accepted footer/null/branch precedence over discovery/history, and per-tab seed qualification at 100/130%');
