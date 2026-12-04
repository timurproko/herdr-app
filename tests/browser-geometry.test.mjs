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
const crisp=fit({width:1280,height:612.5},{width:2558,height:1224,display:{width:2558,height:1224,scale:2},viewport:{width:1706,height:816}});assert.equal(crisp.width,1279);assert.equal(crisp.height,612);assert.equal(toPage({x:1279.5,y:20},crisp),null,'Subpixel spare edge is a margin, not a resampling transform');
const {browser:b}=await browserView();b.pageSize={width:1280,height:720};b.root={width:1280,height:764};b.frame={width:1280,height:720,viewport:{width:1280,height:720,generation:1}};b.viewportGeneration=2;let sent=[];b.send=async(op,args)=>{sent.push({op,args});};
await b.mouse('mousePressed',{local_position:{x:50,y:50}});assert.equal(sent.length,0,'Old viewport cannot accept input after resize');b.frame.viewport.generation=2;await b.mouse('mousePressed',{local_position:{x:50,y:50}});assert.equal(sent.length,1);assert.deepEqual(b.size(),b.pageSize,'Measure the page, not root minus an unscaled toolbar');
console.log('PASS geometry: window/builder units, capture-independent CSS mapping, margins and viewport generations');
