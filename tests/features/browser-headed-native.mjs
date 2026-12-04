// Opt-in integrated Windows proof. Uses disposable App/Core/profile; no live-site challenges.
// HERDR_APP_BIN=<verified 0.1.18> node tests/features/browser-headed-native.mjs --run --output <outside> [--engine edge|chrome] [--zoom 1|1.3] [--no-matrix]
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {spawn,spawnSync} from 'node:child_process';import {once} from 'node:events';import {createRequire} from 'node:module';
assert.ok(process.platform==='win32'&&process.argv.includes('--run'));
const arg=(k,d)=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:d,output=path.resolve(arg('--output'));
assert.ok(path.relative(process.cwd(),output).startsWith('..'));fs.mkdirSync(output,{recursive:true});
const require=createRequire(import.meta.url),{candidates}=require('../../src/services/browser/browser.cjs');
const engines=[...new Set(candidates())].filter(x=>fs.existsSync(x)&&(!process.argv.includes('--engine')||(path.basename(x).toLowerCase()==='msedge.exe'?'edge':'chrome')===arg('--engine')));
assert.ok(engines.length);const results=[],delay=ms=>new Promise(r=>setTimeout(r,ms));
for(const exe of engines)for(const zoom of process.argv.includes('--zoom')?[arg('--zoom')]:['1','1.3']){
 const root=path.join(output,(path.basename(exe).startsWith('msedge')?'e':'c')+zoom);assert.ok(!fs.existsSync(root),'Use a fresh output folder; never reuse observer sentinels.');fs.mkdirSync(root,{recursive:true});
 const observer=spawn('powershell.exe',['-NoProfile','-NonInteractive','-File','tests/support/browser-desktop-observer.ps1','-Root',root],{windowsHide:true,stdio:['ignore','ignore','pipe']});const observerExit=once(observer,'exit');let observerError='';observer.stderr.on('data',x=>observerError+=x);
 let result,observation;
 try{
  for(let n=0;!fs.existsSync(path.join(root,'observer-ready'));n++){assert.ok(n<300&&observer.exitCode===null,'Observer unavailable: '+observerError);await delay(100);}
  const log=fs.openSync(path.join(root,'native.log'),'w');
  try{result=spawnSync(process.execPath,['tests/features/browser-polish-native.mjs','--run','--output',root,'--zoom',zoom,'--controls','--sample','--shell-proof',...(process.argv.includes('--no-matrix')?['--no-matrix']:[])],{env:{...process.env,HERDR_BROWSER:exe},stdio:['ignore',log,log],timeout:1200000});}finally{fs.closeSync(log);}
 }finally{
  fs.writeFileSync(path.join(root,'observer-stop'),'stop');await Promise.race([observerExit,delay(15000)]);
  if(observer.exitCode===null&&observer.signalCode===null){observer.kill();await observerExit;}
 }
 assert.equal(observerError,'','observer errors');observation=JSON.parse(fs.readFileSync(path.join(root,'desktop-observation.json'),'utf8').replace(/^\uFEFF/,''));
 const run=fs.readdirSync(root).find(x=>x.startsWith('after-')),receipt=run&&JSON.parse(fs.readFileSync(path.join(root,run,'receipt.json')));
 const summary={engine:path.basename(exe),zoom,code:result?.status,error:result?.error?.message,passed:receipt?.passed,mode:receipt?.browserMode,receipt:run,gridClicks:receipt?.clicks?.length,matrix:receipt?.matrix?.length,sampling:receipt?.sampling&&Object.fromEntries(Object.entries(receipt.sampling).map(([k,v])=>[k,{samples:v.samples,blank:v.blank,backward:v.backward,visibleUpdatesPerSecond:v.counterForwardFps,publishedFps:v.publishedFps}])),shellProof:receipt?.shellProof,observer:{samples:observation.samples,maxSampleGapMs:observation.maxSampleGapMs,maxTaskbarGapMs:observation.maxTaskbarGapMs,newChromeWindows:observation.windows.length,exposedChromeWindows:observation.windows.filter(x=>x.window.visible||x.window.foreground).length,newBrowserTaskbarPeers:observation.taskbar.length},cleanup:{app:receipt?.appStopped,service:receipt?.serviceStopped,browser:receipt?.browserStopped,helper:receipt?.helperStopped,desktopGone:receipt?.desktopGone,servers:receipt?.serversStopped}};
 results.push(summary);fs.writeFileSync(path.join(output,'headed-native-receipt.json'),JSON.stringify({results},null,2));
 assert.equal(receipt?.browserMode,'headed-desktop','qualification requires actual headed mode');
 assert.equal(observation.error,null,'native observer error');assert.equal(observation.dropped,0,'native observer overflow');
 for(const name of ['animation','menu']){assert.equal(receipt?.sampling?.[name]?.blank,0,`${name} blank samples`);assert.equal(receipt?.sampling?.[name]?.backward,0,`${name} backwards samples`);}
 assert.equal(result?.status,0,JSON.stringify(summary));assert.equal(receipt.passed,true,receipt.error);assert.equal(observation.windows.filter(x=>x.window.visible||x.window.foreground).length,0,'browser window exposed on default desktop');assert.equal(observation.taskbar.length,0,'new browser taskbar entry');assert.equal(receipt.shellProof.foregroundBefore,receipt.shellProof.foregroundAfter,'Alt-Tab cancelled without changing focus');
}
console.log(JSON.stringify({passed:true,results},null,2));
