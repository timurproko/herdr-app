import assert from 'node:assert/strict';
import {fixture,raw} from './git-panel-progress.test.mjs';
import {find,nodes,rowGeometry,words} from './support/git-row.mjs';
const near=(a,b,m)=>assert.ok(Math.abs(a-b)<.001,`${m}: ${a} != ${b}`);
for(const coordinator of [false,true])for(const long of [false,true])for(const zoom of [1,1.3]) {
 const f=await fixture({coordinator}),{p}=f;f.setZoom(zoom);
 if(long){for(let n=2;n<=22;n++)f.data.set(n,raw(n));f.links();}
 for(let i=0;i<4;i++){f.render();await f.drain();}
 const baseline=f.render();assert.equal(find(baseline,'git-read-footer'),undefined);
 const scrollerId=coordinator?'task-pulls-scroll':'pulls-body',height=500;
 const initial=rowGeometry(baseline,390,zoom,height).get(find(baseline,scrollerId));
 let text;
 if(coordinator)p.aggregate.readNotice=repo=>repo==='owner/repo'?text:null;
 else p.outageNotice=()=>text;
 for(const message of ['GitHub is not responding. Retrying.','Sign in to GitHub to read pull requests','GitHub CLI unavailable','Repository access denied','Pull request read interrupted; refresh to retry', 'Repository access denied. '.repeat(30)]) {
  text=message;const tree=f.render(),footer=find(tree,'git-read-footer'),scroller=find(tree,scrollerId),g=rowGeometry(tree,390,zoom,height),fb=g.get(footer),sb=g.get(scroller),panel=g.get(tree);
  assert.ok(footer);assert.ok(!nodes(scroller).includes(footer),'Footer is outside scrolling/pinned row region');
  assert.ok(footer.attrs.flex_none);assert.equal(footer.attrs.absolute,undefined,'Footer consumes real flex height, not an overlay');
  assert.ok(footer.kids[0].kids[0].attrs.whitespace_normal,'Native text can wrap');assert.equal(footer.kids[0].kids[0].attrs.truncate,undefined);
  near(fb.y+fb.height,panel.y+panel.height-zoom,'Footer sits on bottom inner panel edge with short or long list');
  assert.ok(sb.y+sb.height<=fb.y+.001,'List viewport ends above footer without overlap');
  near(initial.height-sb.height,fb.height,'Footer consumes only its own height');
  assert.ok(words(footer).join(' ').includes(message));
  assert.equal(nodes(scroller).some(n=>words(n).join(' ').includes(message)),false,'No inline duplicate');
  // Native scrolling belongs only to the list. Moving its remembered offset
  // cannot move the independently laid-out footer.
  if(coordinator)p.selectedTaskWindow.metrics.setMetrics({offset:200*zoom});
  else p.ordinaryScroll.get(p.view).setMetrics({offset:200*zoom});
  const next=f.render(),ng=rowGeometry(next,390,zoom,height);
  assert.deepEqual(ng.get(find(next,'git-read-footer')),fb,'Footer is stationary after list scroll state changes');
 }
 text=null;const cleared=f.render(),cg=rowGeometry(cleared,390,zoom,height);
 assert.equal(find(cleared,'git-read-footer'),undefined);near(cg.get(find(cleared,scrollerId)).height,initial.height,'No-notice footer takes no space');
}
console.log('PASS ordinary/coordinator short/overflowing lists, pinned/wrapping read footers at 100/130%, independent scrolling, no duplicates/overlap and reclaimed height');
