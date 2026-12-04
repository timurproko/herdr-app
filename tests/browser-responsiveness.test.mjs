import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';import {EventEmitter} from 'node:events';import {browserView} from './support/browser-view.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),until=async f=>{for(let i=0;i<200;i++){if(f())return;await sleep(5)}assert.fail('Scheduling did not settle')};
const {browser:b}=await browserView();const rows=[];let hold=true;
const ack=row=>{const p=b.pending.get(row.id);if(p){p.timer.cancel();b.pending.delete(row.id);p.resolve({})}};
b.ws={async write(raw){const r=JSON.parse(raw);rows.push(r);if(!(hold&&r.op==='mouse'&&r.args.type==='mouseWheel'))queueMicrotask(()=>ack(r));},async close(){}};b.pane='p';b.pageSize={width:200,height:100};b.frame={width:200,height:100,viewport:{width:200,height:100,generation:1}};b.viewportGeneration=1;
const wheel=(dy,extra={})=>b.mouse('mouseWheel',{local_position:{x:10,y:15},modifiers:{}},{deltaY:dy,...extra});
try{
 await wheel(1);await until(()=>rows.length===1);for(let i=0;i<100;i++)await wheel(2);await sleep(20);assert.equal(rows.length,1);assert.equal(b.wheelPending.args.deltaY,200);assert.equal(b.queued,1,'One active wheel plus one summed pending value');
 const key=b.send('key',{type:'char',text:'a'});assert.equal(b.wheelPending,null,'Barrier seals the older gesture before the key');hold=false;ack(rows[0]);await key;assert.deepEqual(rows.slice(0,3).map(r=>[r.op,r.args.deltaY]),[['mouse',1],['mouse',200],['key',undefined]]);
 const start=rows.length;await wheel(20);await wheel(-10);await until(()=>rows.length>=start+2);assert.deepEqual(rows.slice(start,start+2).map(r=>r.args.deltaY),[20,-10],'Direction reversals are not cancelled by summation');
 const modifierStart=rows.length;await wheel(5);await wheel(6,{modifiers:1});await until(()=>rows.length>=modifierStart+2);assert.deepEqual(rows.slice(modifierStart,modifierStart+2).map(r=>r.args.modifiers),[0,1]);
 await wheel(9);const navigation=b.send('navigate',{url:'http://example.test/'});await navigation;assert.deepEqual(rows.slice(-2).map(r=>r.op),['mouse','navigate'],'Navigation never overtakes a pending gesture');
 await wheel(20000);assert.equal(b.wheelPending.args.deltaY,16384);b.flushWheel(true);await until(()=>rows.at(-1)?.args.deltaY===16384);
 const before=rows.length;await wheel(15);b.viewportGeneration++;await sleep(25);assert.equal(rows.length,before,'Retired viewport pending wheel is discarded');b.viewportGeneration=1;
 b.queued=31;await wheel(9);const barrier=b.send('key',{type:'char',text:'b'});await barrier;assert.notEqual(rows.at(-2)?.args.deltaY,9,'A pending wheel cannot displace the final barrier slot');b.queued=0;
 await wheel(7);await b.disconnect();await sleep(20);assert.equal(b.wheelPending,null);assert.equal(b.wheelTimer,null);
}finally{await b.close()}
const require=createRequire(import.meta.url),{BrowserService}=require('../src/services/browser/service.cjs');let releaseQuery;
class Cdp extends EventEmitter{calls=[];async send(method,params){this.calls.push({method,params});if(method==='Target.createTarget')return {targetId:'t'};if(method==='Target.attachToTarget')return {sessionId:'s'};if(method==='Runtime.evaluate')return new Promise(r=>releaseQuery=()=>r({result:{value:'pointer'}}));if(method==='Page.getLayoutMetrics'){if(this.holdLayout)return new Promise(()=>{});if(this.layoutError)throw Error('Unavailable metrics');return {cssLayoutViewport:{clientWidth:184,clientHeight:100}};}return {}}}
const home=await fs.mkdtemp(path.join(path.resolve(process.env.BROWSER_TEST_OUTPUT||'.artifacts'),'browser-responsive-')),cdp=new Cdp(),service=new BrowserService(home,cdp),messages=[],socket={readyState:1,send:r=>messages.push(JSON.parse(r))};
try{
 await service.acquire(socket,{pane:'p',url:'https://example.com/'});const tab=socket.tab;await service.operation(socket,'resize',{width:200,height:100,quality:'high',generation:1});const viewport=tab.viewport,capture=tab.capture;
 assert.deepEqual(await service.operation(socket,'mouse',{type:'mouseMoved',x:10,y:15}),{});await until(()=>releaseQuery);let done=false;const input=service.operation(socket,'mouse',{type:'mouseWheel',x:10,y:15,deltaY:100}).then(()=>done=true);await sleep(15);assert.equal(done,true,'Held cursor Runtime evaluation cannot block wheel input');await input;await until(()=>tab.captureMode==='motion'&&!tab.captureFlight);
 const motion=cdp.calls.filter(c=>c.method==='Page.startScreencast').at(-1).params;assert.deepEqual([motion.format,motion.quality,motion.maxWidth,motion.maxHeight],['jpeg',80,150,75]);assert.equal(tab.viewport,viewport);assert.equal(tab.capture,capture);assert.equal(capture.quality,'high');
 const paint=setInterval(()=>cdp.emit('event',{method:'Page.screencastFrame',sessionId:'s',params:{data:Buffer.from('paint'+Date.now()).toString('base64'),metadata:{deviceWidth:200,deviceHeight:100}}}),20);try{await sleep(210);await until(()=>tab.captureMode==='base'&&!tab.captureFlight);assert.equal(cdp.calls.filter(c=>c.method==='Page.startScreencast').at(-1).params.format,'png','Continuous animation cannot postpone quiet-input restoration');}finally{clearInterval(paint)}
 await service.operation(socket,'mouse',{type:'mouseMoved',x:11,y:16,buttons:1});await until(()=>tab.motion);await service.operation(socket,'resize',{width:200,height:100,quality:'low',generation:2});releaseQuery();await sleep(200);assert.equal(tab.motionTimer,null);assert.equal(tab.captureMode,'base');assert.equal(tab.capture.quality,'low');assert.ok(!messages.some(m=>m.event==='cursor'),'Old cursor result is navigation/viewport guarded');assert.ok(!cdp.calls.some(c=>c.method==='Page.captureScreenshot'));
 const mouse=args=>service.operation(socket,'mouse',{button:'left',...args}),last=()=>cdp.calls.filter(c=>c.method==='Input.dispatchMouseEvent').at(-1).params;
 await mouse({type:'mousePressed',x:10,y:10,buttons:1});
 for(const y of [20,40,80])await mouse({type:'mouseMoved',x:199,y,buttons:1});
 assert.equal(last().x,183,'Text drag clamps before the real CSS scrollbar gutter, not onto it');assert.equal(last().y,80);
 await mouse({type:'mouseReleased',x:199,y:80,buttons:0});assert.equal(last().x,183);assert.equal(tab.dragBounds,null);
 assert.equal(cdp.calls.filter(c=>c.method==='Page.getLayoutMetrics').length,1,'One metrics read per press, never per move');
 await mouse({type:'mousePressed',x:192,y:10,buttons:1});await mouse({type:'mouseMoved',x:199,y:90,buttons:1});assert.equal(last().x,199,'A scrollbar press retains full widget travel');
 await mouse({type:'mouseReleased',x:-1,y:-1,buttons:0});assert.equal(last().x,-1,'Explicit off-content cleanup is not turned into an edge click');assert.equal(tab.dragBounds,null);
 cdp.layoutError=true;await mouse({type:'mousePressed',x:10,y:10,buttons:1});await mouse({type:'mouseReleased',x:199,y:90,buttons:0});assert.equal(last().x,199,'Unavailable read-only metrics do not replay or lose the button pair');
 assert.equal(cdp.calls.filter(c=>c.method==='Input.dispatchMouseEvent'&&c.params.type==='mousePressed').length,3);
 cdp.layoutError=false;cdp.holdLayout=true;const began=Date.now();await mouse({type:'mousePressed',x:10,y:10,buttons:1});assert.ok(Date.now()-began<1000,'A stuck optional metrics read has a 200ms budget, not the input timeout');await mouse({type:'mouseReleased',x:-1,y:-1,buttons:0});
 const queryCount=cdp.calls.filter(c=>c.method==='Page.getLayoutMetrics').length;await mouse({type:'mousePressed',x:10,y:10,buttons:1});await mouse({type:'mouseReleased',x:-1,y:-1,buttons:0});assert.equal(cdp.calls.filter(c=>c.method==='Page.getLayoutMetrics').length,queryCount,'An unresolved metrics read cannot accumulate pipe slots across later gestures');
 console.log('PASS independent cursor/input, bounded wheel and drag barriers, per-press CSS content/scrollbar clamp, safe release and motion restoration');
}finally{releaseQuery?.();await service.stop();await fs.rm(home,{recursive:true,force:true})}
