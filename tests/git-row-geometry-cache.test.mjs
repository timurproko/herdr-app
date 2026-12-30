import assert from 'node:assert/strict';
import {element,rowHarness,rowGeometry,lineHeightPixels,t} from './support/git-row.mjs';

// Differential oracle: execute the exact existing box model with reuse disabled.
// Compare every box, natural width and text receipt, not a sampled/rounded shape.
const source=rowGeometry.toString(),lookup='if(cache.has(key))return cache.get(key);';
assert.equal(source.split(lookup).length,2,'Keep the uncached oracle explicit');
const uncached=new Function('lineHeightPixels',`return (${source.replace(lookup,'')});`)(lineHeightPixels);
let comparisons=0;
function compare(tree,width,zoom=1,height){
 const expected=uncached(tree,width,zoom,height),actual=rowGeometry(tree,width,zoom,height);
 assert.deepEqual([...actual],[...expected]);
 assert.deepEqual([...actual.naturalWidths],[...expected.naturalWidths]);
 assert.deepEqual(actual.textLines,expected.textLines);
 assert.deepEqual(actual.visibleTextLines,expected.visibleTextLines);
 comparisons++;return actual;
}

// Alias a recorded subtree under different inherited fonts and line boxes.
// This stresses the geometry cache; an actual GPUI builder cannot be aliased.
const shared=element().flex().child('Mi 111 🤖');
const left=element().text_size(11).line_height(1.5).child(shared);
const right=element().text_size(20).line_height('18px');
right.kids.push(shared);
const hidden=element().invisible().absolute().child('intrinsic probe');
const tree=element().flex().gap(6).p(3).children([left,right,hidden]);
for(const width of [100,280,480])for(const zoom of [0.75,1,1.3,2])compare(tree,width,zoom,90);
let geometry=compare(tree,280);
assert.deepEqual(geometry.visibleTextLines.map(l=>[l.fontSize,l.lineHeight]),[[11,16.5],[20,18]]);
// Separate passes must see mutations to attributes, descendants and inherited
// style, even with the same root identity; zoom/available size are never reused.
shared.kids.push('a longer changed fact');left.attrs.text_size=[17];left.attrs.line_height=[2];right.attrs.line_height=['23px'];
geometry=compare(tree,320,1.3,120);
assert.equal(geometry.visibleTextLines[0].lineHeight,34*1.3);
assert.ok(geometry.visibleTextLines.some(l=>l.text==='a longer changed fact'));

// Real renderer trees retain all measurement probes, pin/list/ghost modes,
// natural metadata, absolute trailing columns and hidden intrinsic sizes.
const h=await rowHarness(),{panel,facts}=h;
const pr=facts.pullRow({number:17,title:'Long title for cache parity',url:'https://github.com/owner/repo/pull/17',author:{login:'fixture'},createdAt:'2026-11-20T10:00:00Z',state:'OPEN',body:'- [x] done\n- [ ] next',labels:[{name:'🤖 Review',color:'840479'}],statusCheckRollup:[{name:'CI',status:'COMPLETED',conclusion:'SUCCESS'}]},'owner',Date.parse('2026-11-20T14:00:00Z'));
for(const mode of ['ordinary','pinned','scrolling','coordinator','ghost'])for(const width of [280,390,480])for(const zoom of [0.75,1,1.3,2]){
 h.setZoom(zoom);
 const {tree}=h.settle(()=>{
  if(mode==='pinned'||mode==='scrolling'){
   panel.pulls.open=[pr,{...pr,number:18}];panel.agentPull=mode==='pinned'?17:null;return panel.renderPulls(t);
  }
  if(mode==='coordinator'){
   const rows=[{...pr,key:'owner/repo#17',repo:'owner/repo'}],slice=panel.taskSections([{repo:'owner/repo',rows}],'home');
   return panel.repositorySection(t,slice.sections[0],'home',slice.window);
  }
  return panel.pullRow(t,pr,mode==='ghost');
 },width,zoom,600);
 compare(tree,width,zoom,600);
}
console.log(`PASS ${comparisons} exact cached/uncached layouts: all boxes, text, natural widths, inherited styles, aliases, mutations and real row modes`);
