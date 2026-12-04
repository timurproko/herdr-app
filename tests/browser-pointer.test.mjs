import assert from 'node:assert/strict';import {browserView} from './support/browser-view.mjs';
const {browser:b}=await browserView();b.pageSize={width:200,height:100};b.frame={width:200,height:100};let calls=[],finish;
b.send=(op,args)=>{calls.push({op,args});return calls.length===1?new Promise(r=>finish=r):Promise.resolve({});};
const event=x=>({local_position:{x,y:30},modifiers:{}});
b.move(event(1));for(let x=2;x<100;x++)b.move(event(x));assert.equal(calls.length,1);finish({});await new Promise(r=>setImmediate(r));assert.equal(calls.length,2);assert.equal(calls[1].args.x,99,'Final hover position is retained');assert.equal(calls[1].args.buttons,0);
b.press('left',{...event(50),click_count:2});b.release('left',event(60));b.release('left',event(60));assert.equal(calls.filter(c=>c.args.type==='mouseReleased').length,1);assert.equal(calls.at(-1).args.clickCount,2);assert.equal(calls.at(-1).args.buttons,0);
await b.releaseFlight;b.press('right',event(20));await b.release('right',event(-10));assert.equal(calls.at(-1).args.type,'mouseReleased');assert.equal(calls.at(-1).args.x,0,'An admitted gesture releases at the clamped outside coordinate');assert.equal(b.pressed,null);
const turn=()=>new Promise(r=>setImmediate(r));
for(const button of ['left','right']){
 const {browser:c}=await browserView();c.pageSize={width:200,height:100};c.frame={width:200,height:100};const rows=[];c.send=async(op,args)=>{rows.push(args);return {};};
 c.press(button,{...event(190),click_count:2});
 for(const x of [198,205,225,250,80]){c.move({...event(x),pressed_button:button});await turn();}
 assert.deepEqual(rows.filter(e=>e.type==='mouseMoved').map(e=>e.x),[198,199,199,199,80],'Repeated outside moves clamp per axis; held re-entry resumes actual coordinates');
 assert.ok(rows.filter(e=>e.type==='mouseMoved').every(e=>e.buttons===(button==='left'?1:2)));
 await c.release(button,event(260));assert.equal(rows.at(-1).x,199);assert.equal(rows.at(-1).clickCount,2);assert.equal(c.pressed,null);
 c.move(event(-5));await turn();assert.equal(rows.filter(e=>e.type==='mouseReleased').length,1);
 c.press(button,event(40));c.move(event(50));await c.releaseFlight;
 assert.equal(c.pressed,null,'Host serialization omits pressed_button when no button is held; re-entry cleans up');
 assert.equal(rows.filter(e=>e.type==='mouseReleased').length,2);
 c.move({...event(60),pressed_button:null});await turn();assert.equal(rows.filter(e=>e.type==='mouseReleased').length,2);
 c.press(button,event(40));c.move({...event(60),pressed_button:button==='left'?'right':'left'});await c.releaseFlight;assert.equal(c.pressed,null,'A conflicting observed button cannot continue or replace the admitted gesture');
 const downs=rows.filter(e=>e.type==='mousePressed').length;c.press(button,event(-10));assert.equal(rows.filter(e=>e.type==='mousePressed').length,downs,'Outside presses remain refused');
}
console.log('PASS latest hover, both-button captured exit/re-entry, repeated outside points, masks, clicks and absent-button cleanup');
