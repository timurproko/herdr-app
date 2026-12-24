import assert from 'node:assert/strict';
import {rowHarness,rowGeometry,nodes,find,words,t} from './support/git-row.mjs';

const h=await rowHarness(),m=h.facts,{panel}=h;
const now=Date.parse('2026-11-10T17:10:10Z'),at=seconds=>new Date(now-seconds*1000).toISOString();

// One fixed wording under a minute; GitHub's wording from one minute on.
for(const seconds of [0,1,30,59,59.999])assert.equal(m.ago(at(seconds),now),'less than a minute ago',`${seconds}s`);
assert.equal(m.ago(at(60),now),'1 minute ago');
assert.equal(m.ago(at(61),now),'1 minute ago');
assert.equal(m.ago(at(120),now),'2 minutes ago');
assert.equal(m.ago(at(3599),now),'59 minutes ago');
assert.equal(m.ago(at(3600),now),'1 hour ago');
assert.equal(m.ago(at(-5),now),'less than a minute ago','Clock skew: a future date is not counted');
assert.equal(m.ago(at(-3600),now),'less than a minute ago');
assert.equal(m.ago('not a date',now),'');

// Compact forms, shared by rows and local retiming.
assert.equal(m.compactWhen('opened less than a minute ago'),'<1m ago');
assert.equal(m.compactWhen('merged less than a minute ago'),'<1m ago');
assert.equal(m.compactWhen('closed 1 minute ago'),'1m ago');
assert.equal(m.compactWhen('opened 59 minutes ago'),'59m ago');
assert.equal(m.compactWhen('opened 3 months ago'),'3mo ago');
assert.equal(m.compactWhen('opened 2 years ago'),'2y ago');
const gh={number:205,title:'Age',state:'OPEN',createdAt:at(56),author:{login:'timurproko'}};
for(const [state,extra,word] of [['OPEN',{},'opened'],['CLOSED',{closedAt:at(5)},'closed'],['MERGED',{mergedAt:at(5)},'merged']]) {
  const row=m.pullRow({...gh,state,...extra},'x',now);
  assert.equal(row.when,`${word} less than a minute ago`);assert.equal(row.compactWhen,'<1m ago');
  assert.equal(row.meta,`#205 · timurproko ${word} less than a minute ago`);
}
// Retiming under a minute keeps the same object: nothing to repaint.
const young=m.pullRow({...gh,createdAt:at(1)},'x',now);
assert.equal(m.retimePull(young,now+30000),young,'Same age text keeps the same row');
const old=m.retimePull(young,now+61000);
assert.equal(old.when,'opened 1 minute ago');assert.equal(old.compactWhen,'1m ago');assert.equal(old.byline,'timurproko opened 1 minute ago');
assert.equal(m.retimePull(old,now+62000),old);

// Frame sequence across a text change. Each render is one painted frame;
// native size callbacks fire after it only for elements whose size changed.
function frames(context,width) {
  panel.context=context;panel.pullLineSizes=new Map();panel.pullTextWidths=new Map();panel.pullTextRequests=new Map();panel.rowPresentations=undefined;
  panel.shown=()=>true;
  const seen=new Map(),painted=[];let pr;
  const build=()=>panel.pullRow(t,pr,false,{context});
  const step=()=>{
    for(let pass=0;pass<8;pass++) {
      const tree=h.render(build),geometry=rowGeometry(tree,width,1);let notified=false;
      const lines=['byline','meta'].map(kind=>find(tree,`pr-${kind}-${pr.key??pr.number}`));
      // Text that runs past its line box is clipped by the line's overflow.
      const clipped=geometry.visibleTextLines.filter(text=>lines.some(line=>text.ancestors.includes(line)&&text.x+text.naturalWidth>geometry.get(line).x+geometry.get(line).width+0.01)).map(text=>text.text);
      painted.push({byline:words(lines[0]).join(' '),meta:words(lines[1]).join(' '),clipped});
      for(const node of nodes(tree)) {
        const id=node.attrs?.id?.[0]??'',callback=node.attrs?.on_size_change?.[0];
        if(!callback||!/pr-(?:byline|meta)-/.test(id))continue;
        const size=geometry.get(node),before=seen.get(id);seen.set(id,size.width);
        if(before===undefined||Math.abs(before-size.width)>0.01)callback(size,{...h.cx,notify(){notified=true;}});
      }
      if(!notified)return;
    }
    throw Error('Row did not settle');
  };
  return {set(next){pr=next;painted.length=0;step();return [...painted];},render:()=>{painted.length=0;let notified=false;
    const tree=h.render(build),geometry=rowGeometry(tree,width,1);
    for(const node of nodes(tree)){const id=node.attrs?.id?.[0]??'',callback=node.attrs?.on_size_change?.[0];if(!callback||!/pr-(?:byline|meta)-/.test(id))continue;
      const size=geometry.get(node),before=seen.get(id);seen.set(id,size.width);if(before===undefined||Math.abs(before-size.width)>0.01)callback(size,{...h.cx,notify(){notified=true;}});}
    return notified;}};
}
const narrow=150;
for(const context of [JSON.stringify(['/repo',null]),'tasks:home']) {
  const keyed=context.startsWith('tasks:'),key=keyed?'owner/repo#205':undefined;
  const row=(seconds,tasks,checks)=>({...m.pullRow({...gh,createdAt:at(seconds),body:tasks},'x',now),...(key?{key}:{}),checks:{state:'pending',label:checks}});
  const f=frames(context,narrow);
  const body3='- [x] a\n- [x] b\n- [x] c\n- [ ] d\n- [ ] e\n- [ ] f',body4='- [x] a\n- [x] b\n- [x] c\n- [x] d\n- [ ] e\n- [ ] f';
  const first=f.set(row(56,body3,'3/6'));
  assert.ok(first.at(-1).byline.endsWith('<1m ago'),`${context}: narrow row settles compact: ${first.at(-1).byline}`);
  assert.equal(f.render(),false,`${context}: the same text does not notify again`);
  for(const [seconds,tasks,checks,expect] of [[61,body3,'3/6','1m ago'],[121,body3,'3/6','2m ago'],[3599,body3,'3/6','59m ago'],[3600,body3,'3/6','1h ago'],[3600,body3,'4/6','1h ago'],[3600,body4,'4/6','1h ago']]) {
    const painted=f.set(row(seconds,tasks,checks));
    for(const frame of painted) {
      assert.ok(!/(?:minute|hour)s? ago$/.test(frame.byline),`${context}: ${expect} painted a full byline: ${frame.byline}`);
      assert.deepEqual(frame.clipped,[],`${context}: ${expect} clipped new text`);
      assert.ok(!/tasks/.test(frame.meta),`${context}: tasks painted uncompacted: ${frame.meta}`);
    }
    assert.ok(painted.at(-1).byline.endsWith(expect),`${context}: settles on ${expect}: ${painted.at(-1).byline}`);
    assert.ok(painted.at(-1).meta.includes(checks),`${context}: settles on checks ${checks}: ${painted.at(-1).meta}`);
    assert.ok(painted.length<=2,`${context}: one switch, not a paint per callback (${painted.length})`);
  }
  if(keyed) {
    // A held layout belongs to one zoom and context: a change starts afresh.
    const line=`pr-byline-${key}`;assert.equal(panel.pullLineHeld.get(line).context,context);
    h.setZoom(1.25);panel.pullRow(t,row(7200,body4,'4/6'),false,{context});h.setZoom(1);
    assert.equal(panel.pullLineHeld.get(line).zoom,1,'Another zoom does not reuse the held layout');
    panel.context='tasks:other';const tree=panel.pullRow(t,row(10800,body4,'4/6'),false,{context:'tasks:other'});
    assert.ok(words(find(tree,line)).join(' ').endsWith('opened 3 hours ago'),'Another context paints its first frame as before');
    panel.context=context;
  }
}
console.log('PASS PR age wording, compact forms, same-text identity and held compact layout across text changes');
