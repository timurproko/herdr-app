// Real browser fallback proof, disposable loopback/profile only; no GUI App.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import http from 'node:http';import {createRequire} from 'node:module';
import {exception} from '../../src/services/browser/failure.mjs';
const require=createRequire(import.meta.url),{boot}=require('../../src/services/browser/launch.cjs'),{launchWithRecovery,browserArgs}=require('../../src/services/browser/service.cjs'),{executable}=require('../../src/services/browser/browser.cjs');
assert.ok(process.argv.includes('--run'));const out=path.resolve(process.argv[process.argv.indexOf('--output')+1]);assert.ok(path.relative(path.resolve('.'),out).startsWith('..'));await fs.mkdir(out,{recursive:true});const profile=await fs.mkdtemp(path.join(out,'fallback-'));
const seen=[],children=[],receipt={profile,children:[]},server=http.createServer((req,res)=>{seen.push({route:req.url,cookie:req.headers.cookie??''});if(req.url==='/set')res.setHeader('Set-Cookie','durable=one; Max-Age=86400; Path=/');res.setHeader('Content-Type','text/html');res.end('<title>Fallback fixture</title>');});await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}`,exe=executable(),pause=ms=>new Promise(r=>setTimeout(r,ms));
const wait=async fn=>{for(let n=0;n<100;n++){if(fn())return;await pause(50);}throw Error('Local fixture deadline');};let running;
const onChild=async child=>{children.push(child);receipt.children.push(child.pid);};
try {
 running=await boot(exe,browserArgs(profile,1,true),{onChild});await running.pipe.send('Target.createTarget',{url:url+'/set'});await wait(()=>seen.some(r=>r.route==='/set'));await pause(200);assert.equal(await running.stop(),true);running=null;
 let attempts=0;const modes=[];
 running=await launchWithRecovery(exe,profile,true,{onChild,launchBoot:async(exe,args,options)=>{modes.push(args.includes('--restore-last-session'));const first=attempts++===0;return boot(exe,args,{...options,...(first?{restore:async()=>{throw exception('RESTORE_FAILED','restore');}}:{})});}});
 assert.deepEqual(modes,[true,false]);await running.pipe.send('Target.createTarget',{url:url+'/read'});await wait(()=>seen.some(r=>r.route==='/read'));assert.ok(seen.some(r=>r.route==='/read'&&r.cookie.includes('durable=one')));receipt.cookieKept=true;receipt.restoreFaultInjected=true;receipt.modes=modes;assert.equal(await running.stop(),true);running=null;receipt.passed=true;
}finally {
 if(running)await running.stop();for(const child of children)if(child.exitCode===null&&child.signalCode===null){child.kill();await pause(500);}receipt.browsersStopped=children.every(c=>c.exitCode!==null||c.signalCode!==null);await new Promise(r=>server.close(r));receipt.serverStopped=true;await fs.writeFile(path.join(out,'fallback-evidence.json'),JSON.stringify(receipt,null,2));
}
console.log(JSON.stringify(receipt,null,2));assert.ok(receipt.passed&&receipt.browsersStopped&&receipt.serverStopped);
