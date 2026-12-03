import assert from 'node:assert/strict';import {browserView} from './support/browser-view.mjs';
const {browser:b}=await browserView();b.pageSize={width:200,height:100};b.frame={width:200,height:100};let calls=[],finish;
b.send=(op,args)=>{calls.push({op,args});return calls.length===1?new Promise(r=>finish=r):Promise.resolve({});};
const event=x=>({local_position:{x,y:30},modifiers:{}});
b.move(event(1));for(let x=2;x<100;x++)b.move(event(x));assert.equal(calls.length,1);finish({});await new Promise(r=>setImmediate(r));assert.equal(calls.length,2);assert.equal(calls[1].args.x,99,'Final hover position is retained');assert.equal(calls[1].args.buttons,0);
b.press('left',{...event(50),click_count:2});b.release('left',event(60));b.release('left',event(60));assert.equal(calls.filter(c=>c.args.type==='mouseReleased').length,1);assert.equal(calls.at(-1).args.clickCount,2);assert.equal(calls.at(-1).args.buttons,0);
await b.releaseFlight;b.press('right',event(20));await b.release('right',event(-10));assert.equal(calls.at(-1).args.type,'mouseReleased');assert.equal(calls.at(-1).args.x,-1,'Outside release clears state without clicking the edge');assert.equal(b.pressed,null);
console.log('PASS pointer coalescing, latest hover, down/up masks, click count and outside release');
