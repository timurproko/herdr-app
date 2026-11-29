// Only accepted native post-layout events may change the retained layout.
import assert from 'node:assert/strict';
import {rowHarness,find,rowGeometry,t} from './support/git-row.mjs';
import {PaintedLayout} from '../src/plugins/git/mod/painted-layout.js';
{
  const row={number:1,title:'Caller',labels:[{name:'UI'}]},owner=new PaintedLayout();
  const value=owner.accept({context:'scope',repo:'owner/repo',state:'open',rows:[row],pinned:row});
  assert.equal(value.rows[0],value.pinned,'Newly owned row/pin aliases must stay shared');assert.notEqual(value.pinned,row);
  row.title='changed';assert.equal(value.pinned.title,'Caller');assert.equal(Object.isFrozen(row),false);assert.ok(Object.isFrozen(value.pinned.labels[0]));
  owner.close();owner.accept(value);assert.equal(owner.value,null,'Late native receipts cannot revive a closed view');
}
const tick=async()=>{for(let i=0;i<50;i++)await Promise.resolve();};
for(const zoom of [1,1.3])for(const sourcePin of [null,1,88]) {
  const reads=[],h=await rowHarness({host:{exec:(_cmd,_args)=>new Promise(resolve=>reads.push(resolve))}}),p=h.panel;
  h.setZoom(zoom);h.cx.timer={after:()=>({cancel(){}})};p.shown=()=>true;p.branch='main';
  p.agentLinks={related:()=>null,pullNumber:()=>null};
  const own=number=>p.publishPull(h.facts.pullRow({number,title:`Row ${number}`,state:'OPEN'}),p.factOrder.begin()).value;
  p.pulls.open=[own(1),own(2)];p.counts={open:2,closed:0};p.agentPull=sourcePin;
  p.agentResolved=JSON.stringify(h.place);if(sourcePin===88)p.relatedPull=own(88);p.commitRepository();
  const paint=()=>h.render(()=>p.renderPulls(t));
  const first=paint(),before=p.pullPresentation,g=rowGeometry(first,390,zoom,600),y=g.get(find(first,'pr-1')).y;
  assert.equal(before.pinned?.number??null,sourcePin);assert.ok(Object.isFrozen(before.rows));
  // The builder successfully constructs a different pin, but its containing
  // frame is discarded. The native simulator must never deliver its receipt.
  p.agentPull=2;
  assert.throws(()=>h.render(()=>{const discarded=p.renderPulls(t);assert.ok(find(discarded,'active-pull'));throw Error('discarded frame');}),/discarded frame/);
  assert.equal(p.pullPresentation,before,'An attempted tree cannot overwrite actual pin/no-pin history');
  p.agentPull=99;p.loadRelatedPull(h.cx);await tick();assert.equal(reads.length,1);
  for(let n=0;n<4;n++) {
    const waiting=paint(),layout=p.pullPresentation;
    assert.equal(layout.pinned?.number??null,sourcePin,'Hold the actual source, not the discarded destination');
    assert.equal(Boolean(find(waiting,'active-pull')),sourcePin!=null);
    assert.equal(rowGeometry(waiting,390,zoom,600).get(find(waiting,'pr-1')).y,y);
  }
  reads[0]({code:0,stdout:JSON.stringify({data:{repository:{pr99:{number:99,title:'Destination',state:'OPEN',url:'https://github.com/owner/repo/pull/99',baseRepository:{nameWithOwner:'owner/repo'}}}}})});
  await tick();paint();assert.equal(p.pullPresentation.pinned.number,99);
  assert.equal(before.pinned?.number??null,sourcePin,'A retained old receipt is immutable through replacement');
}
// Same-height no-pin reordering must still produce a real receipt. Version the
// existing content observer's native activation, not a new measurement subtree.
{
  const h=await rowHarness(),p=h.panel;p.branch='main';p.shown=()=>true;
  p.pulls.open=[1,2].map(number=>p.publishPull(h.facts.pullRow({number,title:`Row ${number}`,state:'OPEN'}),p.factOrder.begin()).value);
  p.counts={open:2,closed:0};p.agentResolved=JSON.stringify(h.place);p.commitRepository();
  const first=h.render(()=>p.renderPulls(t)),before=p.pullPresentation;
  p.pulls.open=[...p.pulls.open].reverse();p.commitRepository();const second=h.render(()=>p.renderPulls(t));
  assert.deepEqual(Array.from(p.pullPresentation.rows,pr=>pr.number),[2,1]);assert.equal(p.pullPresentation.pinned,null);
  assert.deepEqual(Array.from(before.rows,pr=>pr.number),[1,2]);
  const content=tree=>find(tree,'pulls-list-open').kids[0];
  assert.notEqual(content(first).attrs.id[0],content(second).attrs.id[0]);
  assert.equal(content(first).attrs.on_size_change.length,1);assert.equal(content(second).attrs.on_size_change.length,1);
  // Painting a cold association also retires the previously shown warm layout.
  p.repositoryOwner().clearPublication();p.pulls.open=null;p.agentPending=JSON.stringify(h.place);p.agentResolved=null;p.root=null;p.loading=true;
  const cold=h.render(()=>p.renderPulls(t));assert.ok(find(cold,'git-association-pending'));assert.equal(p.pullPresentation.rows.length,0);
}
console.log('PASS native-receipted pin/no-pin retention after discarded frames, targeted-only source, immutable replacement, same-height reorder and cold retirement at 100/130%');
