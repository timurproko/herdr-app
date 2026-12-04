// Opt-in real Chromium pairing proof. Only a disposable profile/service; no personal sessions.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';import {spawn} from 'node:child_process';import {browserView} from '../support/browser-view.mjs';
assert.ok(process.argv.includes('--run'));const out=path.resolve(process.argv[process.argv.indexOf('--output')+1]);assert.ok(path.relative(process.cwd(),out).startsWith('..'));await fs.mkdir(out,{recursive:true});
const require=createRequire(import.meta.url),{executable}=require('../../src/services/browser/browser.cjs'),{Pipe}=require('../../src/services/browser/transport.cjs'),{BrowserService,browserArgs}=require('../../src/services/browser/service.cjs');
const home=await fs.mkdtemp(path.join(out,'input-pair-')),profile=path.join(home,'profile');await fs.mkdir(profile);const child=spawn(executable(),browserArgs(profile),{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']}),pipe=new Pipe(child),service=new BrowserService(home,pipe),{browser:b,cx}=await browserView();
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),until=async fn=>{for(let n=0;n<200;n++){if(await fn())return;await sleep(25);}throw Error('Native input timed out');};let freeze=false,releaseGate,jobs;const receipt={home,inputWire:[]};
const socket={readyState:1,send(text){const m=JSON.parse(text);if(m.event==='frame'&&!freeze)b.present(m.frame,cx);else if(m.event==='cursor')b.updateCursor(m);}};
b.ws={close:async()=>{},async write(text){const m=JSON.parse(text);if(m.op==='mouse')receipt.inputWire.push({...m.args,at:Date.now()});try{const result=await service.operation(socket,m.op,m.args);const p=b.pending.get(m.id);if(p){p.timer.cancel();b.pending.delete(m.id);p.resolve(result);}}catch(e){const p=b.pending.get(m.id);if(p){p.timer.cancel();b.pending.delete(m.id);p.reject(e);}}}};
let session;const evaluate=async expression=>(await pipe.send('Runtime.evaluate',{expression,returnByValue:true},session)).result.value;
const reset=()=>evaluate(`document.body.innerHTML='<div style="width:100vw;height:100vh;background:white">Drag target</div>';window.events=[];window.dragging=false;onmousedown=e=>{events.push('down');dragging=true};onmouseup=e=>{events.push('up');dragging=false};true;`),state=async()=>JSON.parse(await evaluate('JSON.stringify({events,dragging})'));
try{
 receipt.browser=(await pipe.send('Browser.getVersion')).product;await b.send('acquire',{pane:'p1'});session=socket.tab.session;b.pageSize={width:200,height:100};await b.resize();await until(()=>b.frame?.viewport?.generation===b.viewportGeneration);await reset();
 const nativeSend=pipe.send.bind(pipe);let held=true;const gate=new Promise(r=>releaseGate=r);pipe.send=async(method,params,...rest)=>{const r=await nativeSend(method,params,...rest);if(held&&method==='Input.dispatchMouseEvent'&&params.type==='mousePressed')await gate;return r;};const e={local_position:{x:50,y:40},modifiers:{}};
 b.press('left',e);await until(async()=>(await state()).dragging);jobs=Promise.all(Array.from({length:31},()=>b.send('history')));assert.equal(b.queued,32);const up=b.release('left',e);held=false;releaseGate();await jobs;await up;receipt.saturation=await state();assert.deepEqual(receipt.saturation,{events:['down','up'],dragging:false});
 await reset();b.press('left',e);await b.queue;freeze=true;b.pageSize={width:220,height:100};const resizing=b.resize();b.release('left',e);await resizing;assert.notEqual(b.frame.viewport.generation,b.viewportGeneration);await b.queue;receipt.resize=await state();assert.deepEqual(receipt.resize,{events:['down','up'],dragging:false});
 // Real Chromium controls, with the production view's press/move/up path.
 // No GPUI/OS pointer proof is claimed by this headless CDP test.
 freeze=false;b.pageSize={width:800,height:500};await b.resize();await until(()=>b.frame?.viewport?.generation===b.viewportGeneration);
 const fixture=`document.documentElement.style.cssText='overflow-y:scroll;scroll-behavior:auto';document.body.style.cssText='margin:0;height:5000px;background:linear-gradient(white,skyblue)';document.body.innerHTML='<style>::-webkit-scrollbar{width:16px}::-webkit-scrollbar-thumb{background:#678}</style><input id="slider" type="range" min="0" max="100" value="0" style="position:fixed;left:20px;top:20px;width:700px"><p id="selection" style="position:fixed;left:20px;top:100px;font:24px monospace;white-space:nowrap">Drag this selection across the page boundary and release outside.</p>';window.scrollTo(0,0);true;`;
 await evaluate(fixture);await sleep(150);
 const ev=(x,y)=>({local_position:{x,y},pressed_button:'left',modifiers:{}}),drain=()=>until(()=>!b.moving&&!b.moveDemand&&b.queued===0);
 const slide=JSON.parse(await evaluate('JSON.stringify({x:slider.getBoundingClientRect().left+8,y:slider.getBoundingClientRect().top+slider.offsetHeight/2})'));
 b.press('left',ev(slide.x,slide.y));await b.queue;receipt.slider=[];
 for(const x of [100,220,400,810,860]){b.move(ev(x,slide.y));await drain();receipt.slider.push(Number(await evaluate('slider.value')));}
 await b.release('left',ev(860,slide.y));assert.ok(receipt.slider.every((v,i,a)=>!i||v>=a[i-1]));assert.equal(receipt.slider.at(-1),100);
 receipt.metrics=await pipe.send('Page.getLayoutMetrics',{},session);
 const text=JSON.parse(await evaluate('JSON.stringify({x:selection.getBoundingClientRect().left+1,y:selection.getBoundingClientRect().top+selection.getBoundingClientRect().height/2})'));
 await evaluate(`window.selectionEvents=[];for(const type of ['mousedown','mousemove','mouseup'])addEventListener(type,e=>selectionEvents.push({type,x:e.clientX,y:e.clientY,target:e.target.id,buttons:e.buttons,selection:String(getSelection())}));true`);
 b.press('left',ev(text.x,text.y));await b.queue;b.move(ev(160,text.y));await drain();await sleep(100);b.move(ev(850,text.y));await drain();await sleep(100);await b.release('left',ev(850,text.y));
 receipt.selectionEvents=JSON.parse(await evaluate('JSON.stringify(selectionEvents)'));
 receipt.selection=await evaluate('String(getSelection())');
 await evaluate('getSelection().removeAllRanges();scrollTo(0,0);true');await sleep(100);
 // The native scrollbar thumb is 50px high in this 500/5000 viewport.
 // Hold one dispatch response while hundreds of later monotonic points arrive.
 const wireStart=receipt.inputWire.length;b.press('left',ev(792,15));await b.queue;
 let unblock,hold=true;pipe.send=async(method,params,...rest)=>{const r=await nativeSend(method,params,...rest);if(hold&&method==='Input.dispatchMouseEvent'&&params.type==='mouseMoved')await new Promise(resolve=>unblock=resolve);return r;};
 try{
  b.move(ev(792,40));await until(()=>unblock);for(let y=41;y<=200;y++)b.move(ev(792,y));
  assert.equal(b.moveDemand.args.y,200);assert.ok(b.queued<=1,'Held moves do not build a FIFO backlog');hold=false;unblock();await drain();
  // CDP ACK precedes compositor scroll application. Sample after its next
  // paint turn; ACK latency is not input-to-visible/settling latency.
  await sleep(100);receipt.scroll=[Number(await evaluate('scrollY'))];
  for(const [x,y]of [[792,240],[810,280],[820,320]]){b.move(ev(x,y));await drain();await sleep(100);receipt.scroll.push(Number(await evaluate('scrollY')));}
  const settled=Number(await evaluate('scrollY'));await sleep(300);assert.equal(Number(await evaluate('scrollY')),settled,'Stopped thumb movement has no continuing queued scroll');
  await b.release('left',ev(820,320));await drain();receipt.scrollWire=receipt.inputWire.slice(wireStart);
  assert.ok(receipt.scroll[0]>100);assert.ok(receipt.scroll.every((v,i,a)=>!i||v>=a[i-1]),'Page scroll follows monotonic held coordinates');
  const moves=receipt.scrollWire.filter(e=>e.type==='mouseMoved');assert.deepEqual(moves.map(e=>e.y),[40,200,240,280,320]);assert.equal(receipt.scrollWire.at(-1).type,'mouseReleased');assert.equal(b.pressed,null);
 }finally{hold=false;unblock?.();pipe.send=nativeSend;}
 assert.ok(receipt.selection.length>15,'Selection survives crossing the image edge');receipt.passed=true;
}catch(e){receipt.error=String(e.stack??e);process.exitCode=1;}
finally{releaseGate?.();await jobs?.catch(()=>{});await b.disconnect();await service.stop();await pipe.send('Browser.close').catch(()=>{});for(let n=0;n<40&&child.exitCode===null&&child.signalCode===null;n++)await sleep(100);if(child.exitCode===null&&child.signalCode===null){child.kill();for(let n=0;n<20&&child.exitCode===null&&child.signalCode===null;n++)await sleep(100);}pipe.close();receipt.browserStopped=child.exitCode!==null||child.signalCode!==null;await fs.rm(home,{recursive:true,force:true,maxRetries:10,retryDelay:200});receipt.profileAndFramesRemoved=true;await fs.writeFile(path.join(out,'input-pair-receipt.json'),JSON.stringify(receipt,null,2));}
console.log(JSON.stringify(receipt,null,2));
