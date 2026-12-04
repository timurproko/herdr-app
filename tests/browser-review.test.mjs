import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {EventEmitter} from 'node:events';
import vm from 'node:vm';
import {browserView} from './support/browser-view.mjs';
const require=createRequire(import.meta.url),{BrowserService}=require('../src/services/browser/service.cjs');
const home=await fs.mkdtemp(path.join(path.resolve(process.env.BROWSER_TEST_OUTPUT||'.artifacts'),'browser-review-'));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const until=async predicate=>{for(let n=0;n<200;n++){if(predicate())return;await sleep(10);}assert.fail('Browser recovery did not complete');};
class Cdp extends EventEmitter {calls=[];async send(method,params,session){this.calls.push({method,params,session});if(method==='Target.createTarget')return {targetId:'t1'};if(method==='Target.attachToTarget')return {sessionId:'s1'};return {};}}
const cdp=new Cdp(),service=new BrowserService(home,cdp),{browser:b,cx}=await browserView();
const socket={readyState:1,send(text){const msg=JSON.parse(text);if(msg.event==='frame')b.present(msg.frame,cx);}};
let unblock;const gate=new Promise(r=>unblock=r);const writes=[];let failAck=1;
b.ws={close:async()=>{},async write(text){
  const msg=JSON.parse(text);writes.push(msg.op);await gate;
  if(msg.op==='frameAck'&&failAck-- > 0)throw Error('One transient acknowledgement failure');
  try{const result=await service.operation(socket,msg.op,msg.args);const p=b.pending.get(msg.id);if(p){p.timer.cancel();b.pending.delete(msg.id);p.resolve(result);}}
  catch(error){const p=b.pending.get(msg.id);if(p){p.timer.cancel();b.pending.delete(msg.id);p.reject(error);}}
}};
const frame=n=>cdp.emit('event',{method:'Page.screencastFrame',sessionId:'s1',params:{metadata:{deviceWidth:2,deviceHeight:2},data:Buffer.from('frame'+n).toString('base64'),sessionId:n}});
let allJobs;
try {
  await service.acquire(socket,{pane:'p1',url:'https://example.com/'});
  allJobs=Promise.all(Array.from({length:32},()=>b.send('mouse',{type:'mouseWheel',x:1,y:1,deltaY:10})));allJobs.catch(()=>{});
  assert.equal(b.queued,32);await assert.rejects(b.send('mouse',{type:'mouseWheel',x:1,y:1}),/busy/);
  frame(1);const tab=service.tabs.get('p1');await until(()=>tab.published===1&&b.queued===33);
  assert.equal(tab.waiting,true);assert.ok(b.frameAck,'saturation retains the exact current acknowledgement');
  for(let n=2;n<40;n++)frame(n);
  assert.equal(tab.published,1);assert.ok(tab.latest,'only one latest frame accumulates behind the acknowledged publication');
  unblock();await allJobs;await until(()=>b.ackRetry);
  assert.equal(tab.waiting,true,'failed acknowledgement is not silently discarded');
  await until(()=>tab.published>=2);await until(()=>!b.frameAck&&!b.ackFlight);
  assert.ok(writes.filter(op=>op==='frameAck').length>=3,'reserved first attempt, safe retry, then next-frame acknowledgement');
  assert.equal(tab.waiting,false,'publication recovers after input drains without Reload or navigation');
  frame(40);await until(()=>tab.published===3);await until(()=>!b.frameAck&&!b.ackFlight);
  assert.equal(tab.waiting,false,'later frames continue normally');
  const before=tab.published;tab.waiting=true;
  await service.operation(socket,'frameAck',{path:'mods/custom-browser-frames/stale.svg'});assert.equal(tab.waiting,true,'stale retries cannot acknowledge a replacement frame');
  await service.operation(socket,'frameAck',{path:tab.frame.path});await service.operation(socket,'frameAck',{path:tab.frame.path});assert.equal(tab.waiting,false);assert.equal(tab.published,before,'duplicate matching acknowledgement is harmless');
  // No acknowledgement/retry survives a disconnected or retired view.
  const retry=b.cx.timer.after(10000,()=>assert.fail('Disconnected acknowledgement retried'));b.ackRetry=retry;b.frameAck={path:tab.frame.path,gen:b.gen,ws:b.ws};
  await b.disconnect();assert.equal(b.ackRetry,null);assert.equal(b.frameAck,null);
  await assert.rejects(service.operation(socket,'cut',{text:''}),/Invalid cut/);
  await service.operation(socket,'cut',{text:'bc'});const editing=cdp.calls.at(-1);assert.equal(editing.session,'s1');
  let deleted=0;const field={value:'abcd',selectionStart:1,selectionEnd:1};
  const dom={document:{activeElement:field,execCommand:command=>{assert.equal(command,'delete');deleted++;return true;}},getSelection:()=>({isCollapsed:false,toString:()=> 'bc'})};
  assert.equal(vm.runInNewContext(editing.params.expression,dom),false);assert.equal(deleted,0,'caret cannot fall back to unrelated document selection');
  field.selectionEnd=3;assert.equal(vm.runInNewContext(editing.params.expression,dom),true);assert.equal(deleted,1,'matching selected range may be removed');
  field.selectionStart=2;assert.equal(vm.runInNewContext(editing.params.expression,dom),false);assert.equal(deleted,1,'changed range is not cut');

  const {browser:cut}=await browserView();let text='',copied=[],actions=[],throwClipboard=false;
  cut.send=async()=>({text});cut.action=(op,args)=>actions.push({op,args});
  const cutCx={stop_propagation(){},write_to_clipboard(value){if(throwClipboard)throw Error('Clipboard unavailable');copied.push(value);}};
  for(const mac of [false,true]){
    cut.mac=mac;const event={key:'x',modifiers:mac?{platform:true}:{control:true}};
    text='';copied=[];actions=[];cut.key(event,cutCx);await sleep(0);assert.deepEqual(copied,[]);assert.deepEqual(actions,[],'empty selection never sends a destructive key');
    text='bc';throwClipboard=true;cut.key(event,cutCx);await sleep(0);assert.deepEqual(actions,[],'failed clipboard handling never cuts');
    throwClipboard=false;cut.key(event,cutCx);await sleep(0);assert.deepEqual(copied,['bc']);assert.deepEqual(actions.map(a=>a.op),['cut']);
    assert.equal(actions[0].args.text,'bc','selection-scoped Cut, never unconditional Delete');
  }
  let finishCopy;cut.send=()=>new Promise(r=>finishCopy=r);actions=[];cut.key({key:'x',modifiers:{platform:true}},cutCx);cut.gen++;finishCopy({text:'bc'});await sleep(0);assert.deepEqual(actions,[],'retired copy cannot cut a new session');
  console.log('browser review regressions: saturated 32-input queue, reserved ack, failed-ack retry, stale/duplicate ack, continued frames, disconnect and Windows/macOS cut guards passed');
} finally {unblock();await allJobs?.catch(()=>{});await b.disconnect();await service.stop();await fs.rm(home,{recursive:true,force:true});}
