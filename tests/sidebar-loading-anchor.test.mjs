// Actual Git section header and shared loading row; geometry only, no host IO.
import assert from 'node:assert/strict';
import {rowHarness,element,find,nodes,t,rowGeometry} from './support/git-row.mjs';
const h=await rowHarness({modules:{'panel-kit.js':'src/ui/panel-kit.js'}}),p=h.panel;
const near=(a,b,message)=>assert.ok(Math.abs(a-b)<1e-6,`${message}: ${a} != ${b}`);
for(const zoom of [1,1.3])for(const width of [280,390]){
 h.setZoom(zoom);
 const wrap=row=>element().flex().flex_col().w_full().py(4).px(7).child(row);
 const loading=p.loadingMessage(t,'loading'),header=p.repositoryHeader(t,'owner/repo','scope',2),a=wrap(loading),b=wrap(header);
 const ga=rowGeometry(a,width,zoom),gb=rowGeometry(b,width,zoom);
 const label=nodes(header).find(n=>n.attrs.id?.[0]?.includes('-available-')),text=find(loading,'loading-text');
 const l=ga.get(text),r=gb.get(label);
 near(l.x,r.x,'Loading and first header have one left edge');near(l.y,r.y,'Identical label line box top');near(l.height,r.height,'Identical baseline-producing line height');
 near(ga.get(loading).height,gb.get(header).height,'Identical row height');
 assert.equal(ga.textLines.find(n=>n.text==='Loading').fontSize,gb.textLines.find(n=>n.text==='owner/repo').fontSize,'Identical text size');
 const dot=nodes(loading).find(n=>n.attrs.rounded_full&&n.attrs.bg?.[0]===t.working);
 assert.ok(ga.get(dot).x>l.x,'Working dot is trailing, never a text prefix');
 assert.equal(loading.kids[0],text);assert.equal(loading.attrs.py[0],0);
}
console.log('PASS: shared Loading and real Git header text/row geometry match at 100/130% and narrow/normal widths; activity is trailing');
