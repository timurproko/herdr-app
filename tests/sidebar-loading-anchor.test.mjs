// Actual Git section header and shared feedback rows; geometry only, no host IO.
import assert from 'node:assert/strict';
import {rowHarness,element,find,nodes,t,rowGeometry} from './support/git-row.mjs';
const h=await rowHarness({modules:{'panel-kit.js':'src/ui/panel-kit.js'}}),p=h.panel;
const near=(a,b,message)=>assert.ok(Math.abs(a-b)<1e-6,`${message}: ${a} != ${b}`);
for(const zoom of [1,1.3])for(const width of [280,390]){
 h.setZoom(zoom);
 const wrap=row=>element().flex().flex_col().w_full().py(4).px(7).child(row);
 const loading=p.loadingMessage(t,'feedback'),empty=p.bodyMessage(t,'feedback','No open pull requests');
 const header=p.repositoryHeader(t,'owner/repo','scope',2);
 const ga=rowGeometry(wrap(loading),width,zoom),gb=rowGeometry(wrap(header),width,zoom),gc=rowGeometry(wrap(empty),width,zoom);
 const label=nodes(header).find(n=>n.attrs.id?.[0]?.includes('-available-'));
 const l=ga.get(find(loading,'feedback-text')),r=gb.get(label),e=gc.get(find(empty,'feedback-text'));
 for(const field of ['x','y','height']) {
  near(l[field],r[field],`Header text ${field}`);
  near(l[field],e[field],`Empty text ${field}`);
 }
 near(ga.get(loading).height,gb.get(header).height,'Identical row height');
 assert.equal(ga.textLines.find(n=>n.text==='Refreshing…').fontSize,gb.textLines.find(n=>n.text==='owner/repo').fontSize);
 assert.deepEqual(nodes(loading).map(n=>n.attrs),nodes(empty).map(n=>n.attrs));
 assert.equal(loading.attrs.text_color[0],t.dim);assert.equal(loading.kids.length,1);
}
console.log('PASS Refreshing… matches the Git empty row and header anchor at 100/130% and narrow/normal widths');
