// Opt-in real Edge/Chrome cut regression through the production Browser class + service.
// This is CDP/native-browser proof, not Herdr GPUI or OS-clipboard interaction proof.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {browserView} from '../support/browser-view.mjs';
const require=createRequire(import.meta.url),{executable}=require('../../src/services/browser/browser.cjs');
const {Pipe}=require('../../src/services/browser/transport.cjs');
const {BrowserService,browserArgs}=require('../../src/services/browser/service.cjs');
assert.ok(process.argv.includes('--run'),'Opt-in --run required');
const output=path.resolve(process.argv[process.argv.indexOf('--output')+1]);assert.ok(path.relative(process.cwd(),output).startsWith('..'),'Output must stay outside the checkout');
await fs.mkdir(output,{recursive:true});const home=await fs.mkdtemp(path.join(output,'cut-fix-')),profile=path.join(home,'profile');await fs.mkdir(profile);
const child=spawn(executable(),browserArgs(profile),{windowsHide:true,stdio:['ignore','ignore','ignore','pipe','pipe']});
const pipe=new Pipe(child),service=new BrowserService(home,pipe),{browser:b,cx}=await browserView();
const socket={readyState:1,send(text){const msg=JSON.parse(text);if(msg.event==='frame')b.present(msg.frame,cx);}};
b.ws={close:async()=>{},async write(text){const msg=JSON.parse(text);try{const result=await service.operation(socket,msg.op,msg.args);const p=b.pending.get(msg.id);if(p){p.timer.cancel();b.pending.delete(msg.id);p.resolve(result);}}catch(error){const p=b.pending.get(msg.id);if(p){p.timer.cancel();b.pending.delete(msg.id);p.reject(error);}}}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),receipt={home,cases:[],clipboard:'In-memory Herdr clipboard sink; no personal clipboard is read'};
let session;
const evaluate=async expression=>{const result=await pipe.send('Runtime.evaluate',{expression,returnByValue:true},session);assert.equal(result.exceptionDetails,undefined,'Fixture evaluation succeeded');return result.result.value;};
const reset=async(start,end)=>evaluate(`(()=>{document.body.innerHTML='<input id="field" value="abcd">';const f=document.querySelector('#field');f.focus();f.setSelectionRange(${start},${end});return true;})()`);
const value=()=>evaluate('document.querySelector("#field").value');
const settle=async()=>{await sleep(250);await b.queue;await sleep(100);};
try {
 receipt.browser=(await pipe.send('Browser.getVersion')).product;
 await service.acquire(socket,{pane:'p1'});session=socket.tab.session;
 let clipboard=[];cx.write_to_clipboard=text=>clipboard.push(text);
 await reset(1,1);b.key({key:'x',modifiers:{control:true}},cx);await settle();assert.equal(await value(),'abcd');assert.deepEqual(clipboard,[]);receipt.cases.push({selection:[1,1],after:'abcd',copied:[]});
 await reset(1,3);b.key({key:'x',modifiers:{control:true}},cx);await settle();assert.equal(await value(),'ad');assert.deepEqual(clipboard,['bc']);receipt.cases.push({selection:[1,3],after:'ad',copied:['bc']});
 await reset(1,3);cx.write_to_clipboard=()=>{throw Error('Clipboard unavailable');};b.key({key:'x',modifiers:{control:true}},cx);await settle();assert.equal(await value(),'abcd');receipt.cases.push({selection:[1,3],clipboardFailure:true,after:'abcd'});
 // Collapse selection after copy but before queued Cut: native Cut must not act like Delete.
 await reset(1,3);clipboard=[];cx.write_to_clipboard=text=>{clipboard.push(text);};
 const send=b.send.bind(b);b.send=async(op,args)=>{const result=await send(op,args);if(op==='copy')await evaluate('document.querySelector("#field").setSelectionRange(1,1);true;');return result;};
 b.key({key:'x',modifiers:{control:true}},cx);await settle();assert.equal(await value(),'abcd');assert.deepEqual(clipboard,['bc']);receipt.cases.push({selectionCollapsedAfterCopy:true,after:'abcd',copied:['bc']});
 receipt.passed=true;
} catch(error){receipt.error=String(error.stack??error);}
finally {
 await b.disconnect();await service.stop();await pipe.send('Browser.close').catch(()=>{});
 for(let n=0;n<40&&child.exitCode===null&&child.signalCode===null;n++)await sleep(100);
 if(child.exitCode===null&&child.signalCode===null){child.kill();for(let n=0;n<20&&child.exitCode===null&&child.signalCode===null;n++)await sleep(100);}
 pipe.close();receipt.browserStopped=child.exitCode!==null||child.signalCode!==null;
 await fs.rm(home,{recursive:true,force:true,maxRetries:10,retryDelay:200});receipt.profileAndFramesRemoved=true;
 await fs.writeFile(path.join(output,'cut-fix-receipt.json'),JSON.stringify(receipt,null,2));
}
console.log(JSON.stringify(receipt,null,2));if(!receipt.passed||!receipt.browserStopped)process.exitCode=1;
