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
 near(l.y,r.y,'Identical label line box top');near(l.height,r.height,'Identical baseline-producing line height');
 near(ga.get(loading).height,gb.get(header).height,'Identical row height');
 assert.equal(ga.textLines.find(n=>n.text==='Loading').fontSize,gb.textLines.find(n=>n.text==='owner/repo').fontSize,'Identical text size');
 const dot=nodes(loading).find(n=>n.attrs.rounded_full&&n.attrs.bg?.[0]===t.working);
 const d=ga.get(dot);
 near(d.x,r.x,'Dot left edge equals the first header text anchor');near(d.width,7*zoom,'Checking dot diameter');
 near(l.x-d.x-d.width,4*zoom,'Checking dot-to-label gap');near(d.y+d.height/2,l.y+l.height/2,'Dot centred on the label');
 assert.equal(loading.kids.length,2,'No trailing status slot');assert.equal(loading.kids[0],dot);assert.equal(loading.kids[1],text);assert.equal(loading.attrs.py[0],0);
 assert.equal(dot.attrs.loop[1].period,1100);assert.equal(dot.attrs.loop[1].from,0.25);assert.equal(dot.attrs.loop[1].to,1);
}
console.log('PASS: leading Loading dot anchors to the real Git header at 100/130% and narrow/normal widths; label vertical geometry and Checking gap/pulse match');
