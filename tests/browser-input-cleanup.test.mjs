import assert from 'node:assert/strict';import {browserView} from './support/browser-view.mjs';
const turn=()=>new Promise(r=>setImmediate(r)),event=(x=50,y=40)=>({local_position:{x,y},modifiers:{}});
const view=async()=>{const {browser:b}=await browserView();b.pageSize={width:200,height:100};b.frame={width:200,height:100};return b;};
// A release gets one extra ordered slot, never a parallel action or a retry.
const b=await view(),wire=[];let finish,jobs;
b.ws={close:async()=>{},async write(text){const m=JSON.parse(text);wire.push(m);const reply=()=>{const p=b.pending.get(m.id);if(p){p.timer.cancel();b.pending.delete(m.id);p.resolve({});}};if(wire.length===1)finish=reply;else reply();}};
try{
 b.press('left',event());await turn();jobs=Promise.all(Array.from({length:31},()=>b.send('history')));jobs.catch(()=>{});assert.equal(b.queued,32);
 const up=b.release('left',event());assert.equal(b.queued,33);assert.equal(b.release('left',event()),up);b.press('right',event());assert.equal(b.pressed,null,'No second gesture can consume the outstanding release reservation');await assert.rejects(b.send('mouse',{type:'mouseReleased'},true),/busy/);await turn();assert.equal(wire.length,1,'Cleanup remains behind its held press');
 finish();await jobs;await up;await turn();assert.equal(b.queued,0);assert.equal(b.releaseQueued,0);assert.equal(wire.filter(m=>m.args.type==='mousePressed').length,1);assert.equal(wire.filter(m=>m.args.type==='mouseReleased').length,1);assert.equal(wire.at(-1).args.buttons,0);
 b.press('left',event());const firstUp=b.release('left',event());b.press('left',{...event(),click_count:2});const secondUp=b.release('left',event());await Promise.all([firstUp,secondUp]);assert.deepEqual(wire.slice(-4).map(m=>m.args.type),['mousePressed','mouseReleased','mousePressed','mouseReleased'],'Rapid successive gestures retain separate ordered reservations');assert.equal(wire.at(-1).args.clickCount,2);
}finally{finish?.();await jobs?.catch(()=>{});await b.disconnect();}
// Resize cancels the gesture before advancing generation; a physical up in the
// old still-visible image cannot be dropped or become a duplicate click.
const c=await view(),sent=[];c.ws={close:async()=>{}};c.viewportGeneration=1;c.frame.viewport={width:200,height:100,generation:1};c.send=async(op,args)=>{sent.push({op,args,generation:c.viewportGeneration});return {};};
c.press('left',event());const resizing=c.resize();c.release('left',event());await resizing;assert.deepEqual(sent.map(s=>s.args.type??s.op),['mousePressed','mouseReleased','resize']);assert.equal(sent[1].generation,1);assert.equal(sent[1].args.x,-1);assert.equal(c.viewportGeneration,2);assert.equal(c.frame.viewport.generation,1,'Replacement frame has not arrived');assert.equal(c.pressed,null);
// Defensive cleanup also works if a generation changes outside ordinary resize.
c.frame.viewport.generation=2;c.press('left',event());c.viewportGeneration=3;await c.release('left',event());assert.equal(sent.at(-1).args.type,'mouseReleased');assert.equal(sent.at(-1).args.x,-1);
// The latest outside position clears page hover once, but never admits clicks.
const d=await view(),moves=[];let complete;d.send=(op,args)=>{moves.push(args);return moves.length===1?new Promise(r=>complete=r):Promise.resolve({});};d.move(event());d.move(event(50,-10));for(let n=0;n<20;n++)d.move(event(50,-20));d.press('left',event(50,-10));assert.equal(moves.length,1);complete({});await turn();assert.equal(moves.length,2);assert.equal(moves[1].type,'mouseMoved');assert.equal(moves[1].x,-1);assert.equal(moves[1].y,-1);assert.equal(moves[1].buttons,0);d.move(event(50,-10));await turn();assert.equal(moves.length,2);d.move(event(60,40));await turn();assert.equal(moves.at(-1).x,60);
// A held move plus a saturated FIFO must retain only the latest CSS point,
// seal it before up, and never leak it into a later gesture or frame mapping.
const f=await view(),ordered=[];let finishMove,holdMove=true;
f.ws={close:async()=>{},async write(text){const m=JSON.parse(text);ordered.push(m);const reply=()=>{const p=f.pending.get(m.id);if(p){p.timer.cancel();f.pending.delete(m.id);p.resolve({});}};if(holdMove&&m.args.type==='mouseMoved')finishMove=reply;else reply();}};
try{
 f.press('left',event(40));await f.queue;f.move({...event(50),pressed_button:'left'});await turn();
 const full=Promise.all(Array.from({length:31},()=>f.send('history')));assert.equal(f.queued,32);
 for(let x=51;x<=500;x++)f.move({...event(x),pressed_button:'left'});
 assert.equal(f.moveDemand.args.x,199);assert.equal(ordered.filter(m=>m.args.type==='mouseMoved').length,1);
 f.frame={width:100,height:50,viewport:{width:100,height:50}};
 const token=f.pressReleaseToken,up=f.release('left',event(500));assert.equal(f.queued,34,'One final point and one up have separate bounded reservations');
 await assert.rejects(f.send('mouse',{type:'mouseMoved',x:500,y:40},token),/busy/,'The final-point reservation is single-use');
 holdMove=false;finishMove();await full;await up;await turn();
 assert.deepEqual(ordered.filter(m=>m.op==='mouse').map(m=>[m.args.type,m.args.x]),[['mousePressed',40],['mouseMoved',50],['mouseMoved',199],['mouseReleased',199]]);
 assert.equal(f.finalMoveQueued,0);assert.equal(f.releaseQueued,0);assert.equal(f.moveDemand,null);assert.equal(f.queued,0);
 const count=ordered.length;f.press('right',event(20));f.move({...event(30),pressed_button:'right'});await f.queue;await turn();await f.release('right',event(30));await turn();
 assert.ok(ordered.slice(count).every(m=>m.args.x<=30),'Old held callback cannot restart the earlier pending point');
 assert.ok(!ordered.some(m=>m.args.type==='mouseWheel'),'Drag dispatch does not manufacture wheel input');
}finally{holdMove=false;finishMove?.();await f.disconnect();}
// With no release yet, ordinary admission settlement wakes the one latest
// pending move (no timer loop, dropped final destination or continuing backlog).
const g=await view(),wake=[];let free;
g.ws={close:async()=>{},async write(text){const m=JSON.parse(text);wake.push(m);const reply=()=>{const p=g.pending.get(m.id);if(p){p.timer.cancel();g.pending.delete(m.id);p.resolve({});}};if(wake.length===2)free=reply;else reply();}};
try{
 g.press('left',event());await g.queue;const busy=Promise.all(Array.from({length:32},()=>g.send('history')));await turn();
 for(let x=60;x<=300;x++)g.move({...event(x),pressed_button:'left'});
 assert.equal(g.moveDemand.args.x,199);free();await busy;await turn();await g.queue;await turn();
 assert.deepEqual(wake.filter(m=>m.args.type==='mouseMoved').map(m=>m.args.x),[199]);assert.equal(g.moveDemand,null);assert.equal(g.pressed,'left');
 await g.release('left',event(300));
}finally{free?.();await g.disconnect();}
console.log('PASS saturated ordered final-point/up, monotonic latest-only held moves, admission wake, gesture retirement, resize and hover cleanup');
