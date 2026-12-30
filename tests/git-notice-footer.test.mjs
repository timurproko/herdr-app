import assert from 'node:assert/strict';
import fs from 'node:fs';
import {realUi} from './support/panel-kit.mjs';
import {fixture,raw} from './git-panel-progress.test.mjs';
import {rowHarness,element,find,nodes,rowGeometry,words,t} from './support/git-row.mjs';
const near=(a,b,m)=>assert.ok(Math.abs(a-b)<.001,`${m}: ${a} != ${b}`);
// The footer and visible strip must consume the same token, not a removed
// private height constant or an independent hard-coded copy.
const changedUi=realUi(element,fs.readFileSync(new URL('../src/ui/ui.js',import.meta.url),'utf8').replace('height:40, inset:4','height:56, inset:4'));
assert.equal(changedUi.PANEL_STRIP.height,56);
for(const zoom of [1,1.3]){
 const {panel:p}=await rowHarness({modules:{'ui.js':changedUi}});p.noticePanelHeight=250*zoom;p.renderZoom=()=>zoom;
 near(p.noticeFooterLimit(),(250-changedUi.U.section-changedUi.PANEL_STRIP.height-2)/3,'Footer budget follows the shared strip height at both zooms');
}
for(const coordinator of [false,true])for(const long of [false,true])for(const zoom of [1,1.3]) {
 const f=await fixture({coordinator}),{p}=f;f.setZoom(zoom);p.measureNoticePanel({height:500*zoom},f.cx);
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
  if(message==='GitHub is not responding. Retrying.')near(fb.height,40*zoom,'One-line retry must use the Settings card content height, not an arbitrary scroll region');
  const messageNode=find(footer,coordinator?'git-notice-text-task-error-owner/repo':'git-notice-text-git-outage');
  assert.ok(messageNode.attrs.whitespace_normal,'Native text can wrap');assert.equal(messageNode.attrs.truncate,undefined);
  assert.equal(footer.attrs.overflow_y_scrollbar,undefined,'The size-full scrollbar decorator must not expand an intrinsic footer to its cap');
  if(message==='GitHub is not responding. Retrying.') {
   const settings=p.liveCIInfo(t,'setup'),sg=rowGeometry(settings,388,zoom);
   near(fb.height,sg.get(settings).height,'One-line retry uses the Settings footer content height, not its cap');
   assert.equal(footer.kids[0].attrs.bg[0],settings.kids[0].attrs.bg[0],'Same existing raised card style');
   // Feed two/three-line heights to the geometry model, not the consumed builder.
   // The opt-in native fixture separately measures actual shaped text.
   for(const lines of [2,3]) {
    messageNode.attrs.h=[lines*18];
    near(rowGeometry(tree,390,zoom,height).get(footer).height,(lines*18+20)*zoom,'Wrapped content grows only by its actual lines and padding');
   }
   delete messageNode.attrs.h;
  }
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
// Actual mixed-success inventory, not a mocked single notice. Many failing
// siblings must not displace the healthy repository's entire PR viewport.
for(const zoom of [1,1.3])for(const height of [250,500])for(const width of [280,390]) {
 const f=await fixture(),{p,cx}=f;f.setZoom(zoom);
 for(let n=2;n<=23;n++)f.data.set(n,raw(n,`owner/repo${n}`));f.links();
 f.setFailure(({repo})=>repo==='owner/repo'?null:{code:1,stderr:'cannot start gh: program not found'});
 for(let i=0;i<4;i++){f.render();await f.drain();}
 let tree=f.render();tree.attrs.on_size_change?.[0]({width:width*zoom,height:height*zoom},cx);tree=f.render();
 const footer=find(tree,'git-read-footer'),list=find(tree,'task-pulls-scroll'),g=rowGeometry(tree,width,zoom,height),fb=g.get(footer),lb=g.get(list);
 assert.ok(lb.height>=84*zoom,'Healthy rows retain a usable PR viewport with 23 failing siblings');
 assert.ok(fb.height<=120*zoom+.001,'Notice region has a finite logical cap');
 assert.ok(fb.height<=(height-72)*zoom/3+.001,'Small panels reserve at least two thirds of body height for the list');
 near(fb.y+fb.height,height*zoom-zoom,'All notices remain within the panel bottom');
 assert.ok(footer.attrs.overflow_y_scroll,'Capped notices scroll independently without a size-full wrapper');
 assert.ok(footer.kids.length>=22,'All repository-specific recovery details remain mounted and reachable');
 assert.ok(find(tree,'pr-owner/repo#1'),'Healthy repository row remains mounted');
 assert.equal(find(list,'git-read-footer'),undefined);
 const before=lb.height;f.setFailure(null);p.aggregate.refresh(cx);await f.drain();tree=f.render();
 assert.equal(find(tree,'git-read-footer'),undefined,'All recovered failures reclaim the footer');
 assert.ok(rowGeometry(tree,width,zoom,height).get(find(tree,'task-pulls-scroll')).height>before);
}
console.log('PASS ordinary/coordinator short/long lists and mixed-success many-notice inventory; bounded independently scrolling footer preserves usable PR viewport at 100/130%');
