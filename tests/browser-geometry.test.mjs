import assert from 'node:assert/strict';
import {fit,toPage} from '../src/plugins/browser/mod/input.js';
import {browserView} from './support/browser-view.mjs';
for(const zoom of [1,1.25,1.3,1.5])for(const capture of [.5,1,2,3]){
 const frame={width:1280*capture,height:720*capture,viewport:{width:1280,height:720,generation:2}},box=fit({width:1280,height:720},frame);
 assert.equal(box.width/zoom*zoom,1280,'Builder dimensions convert once, not twice');
 for(const [x,y]of [[0,0],[.99,0],[.5,.5],[0,.99],[.99,.99]])assert.deepEqual(toPage({x:x*1280,y:y*720},box),{x:x*1280,y:y*720});
 assert.equal(toPage({x:-1,y:3},box),null);assert.equal(toPage({x:1280,y:3},box),null);
 const letterbox=fit({width:1280,height:800},frame);assert.equal(toPage({x:1,y:750},letterbox),null);
}
// Captured drags keep CSS geometry across all edges, letterbox margins and
// capture/app/page scales. Only the already-admitted gesture gets this mapping.
for(const appZoom of [1,1.3])for(const pageZoom of [.75,1,1.25,1.5])for(const capture of [.5,1,2]){
 const box={left:5,top:7,width:800*appZoom,height:400*appZoom,viewportWidth:800/pageZoom,viewportHeight:400/pageZoom};
 for(const [x,y]of [[-20,20],[820,20],[20,-20],[20,420]]){
  const point={x:box.left+x*appZoom,y:box.top+y*appZoom};assert.equal(toPage(point,box),null);
  const mapped=toPage(point,box,true);assert.ok(Math.abs(mapped.x-Math.max(0,Math.min(box.viewportWidth-1,x/pageZoom)))<1e-10);assert.ok(Math.abs(mapped.y-Math.max(0,Math.min(box.viewportHeight-1,y/pageZoom)))<1e-10);
 }
 assert.deepEqual(toPage({x:1e9,y:-1e9},box,true),{x:box.viewportWidth-1,y:0});
 assert.equal(toPage({x:NaN,y:0},box,true),null);assert.equal(toPage({x:0,y:Infinity},box,true),null);
}
const crisp=fit({width:1280,height:612.5},{width:2558,height:1224,display:{width:2558,height:1224,scale:2},viewport:{width:1706,height:816}});assert.equal(crisp.width,1279);assert.equal(crisp.height,612);assert.equal(toPage({x:1279.5,y:20},crisp),null,'Subpixel spare edge is a margin, not a resampling transform');
const {browser:b}=await browserView();b.pageSize={width:1280,height:720};b.root={width:1280,height:764};b.frame={width:1280,height:720,viewport:{width:1280,height:720,generation:1}};b.viewportGeneration=2;let sent=[];b.send=async(op,args)=>{sent.push({op,args});};
await b.mouse('mousePressed',{local_position:{x:50,y:50}});assert.equal(sent.length,0,'Old viewport cannot accept input after resize');b.frame.viewport.generation=2;await b.mouse('mousePressed',{local_position:{x:50,y:50}});assert.equal(sent.length,1);assert.deepEqual(b.size(),b.pageSize,'Measure the page, not root minus an unscaled toolbar');
// Pending held motion is frozen through same-generation frame replacements;
// even a shifted element box cannot move the admitted gesture's window origin.
b.press('left',{local_position:{x:50,y:50},bounds:{x:100,y:200}});
assert.deepEqual({...b.dragPoint({position:{x:1400,y:250},local_position:{x:1200,y:50}})},{x:1279,y:50});
b.frame={width:640,height:360,viewport:{width:640,height:360,generation:2}};
assert.deepEqual({...b.dragPoint({local_position:{x:1300,y:50}})},{x:1279,y:50});
await b.release('left',{local_position:{x:1300,y:50}});assert.equal(sent.at(-1).args.x,1279);
b.press('left',{local_position:{x:50,y:50}});b.viewportGeneration=3;b.frame.viewport.generation=3;
await b.release('left',{local_position:{x:60,y:50}});assert.equal(sent.at(-1).args.x,-1,'Old gesture never borrows a new ready viewport');
console.log('PASS geometry: scale-independent captured edges, finite bounds, fixed gesture origin, margins and viewport cleanup');
