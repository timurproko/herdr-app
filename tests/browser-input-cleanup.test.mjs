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
console.log('PASS saturated ordered down/up, old-frame resize release, safe coalesced hover leave and re-entry');
