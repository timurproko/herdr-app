import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {failure,fromError,parseFailure,cliFailure,MESSAGES} from '../src/services/browser/failure.mjs';
import {browserView} from './support/browser-view.mjs';
const {BROWSER_PROTOCOL}=createRequire(import.meta.url)('../src/services/browser/service.cjs');
const out=path.resolve(process.env.BROWSER_TEST_OUTPUT??'.artifacts');await fs.mkdir(out,{recursive:true});
const home=await fs.mkdtemp(path.join(out,'failure-'));
try {
 for(const code of Object.keys(MESSAGES)){
  const detail=failure(code,'pipe',{osCode:'EACCES',exitCode:5});
  assert.equal(parseFailure(JSON.stringify({failure:detail})).code,code);
  assert.match(detail.diagnostic,/^BROWSER code=[A-Z_]+ step=pipe os=EACCES exit=5$/);
 }
 const poisoned={code:'ACCESS_DENIED',step:'control',message:'cookie secret C:/Users/Person/history',diagnostic:'secret',osCode:'C:/Users/Person',exitCode:'secret'};
 const safe=parseFailure(JSON.stringify({failure:{...poisoned,version:1}}));assert.equal(safe.message,MESSAGES.ACCESS_DENIED);assert.doesNotMatch(JSON.stringify(safe),/Person|history|secret/);
 assert.equal(fromError(Object.assign(Error('raw /private/profile'),{code:'EACCES'}),'profile').code,'ACCESS_DENIED');
 assert.equal(cliFailure({code:127,stdout:'',stderr:'private details'}).code,'NODE_MISSING');
 const missing=cliFailure({code:1,stdout:'',stderr:'Cannot find module C:/Users/Secret/runtime'});assert.equal(missing.code,'RUNTIME_MISSING');assert.doesNotMatch(JSON.stringify(missing),/Secret|Users/);
 assert.equal(fromError(Object.assign(Error('raw'),{code:'ENOSPC'}),'profile').code,'DISK_FULL');
 assert.equal(fromError(Object.assign(Error('raw'),{code:'EEXIST'}),'control').code,'CONTROL_BUSY');
 assert.equal(fromError(Error('Browser request timed out'),'pipe').code,'PIPE_TIMEOUT');
 await fs.mkdir(home+'/data/browser',{recursive:true});await fs.writeFile(home+'/data/browser/control.json',JSON.stringify({pid:process.pid,action:'privacy'}));
 const cli=spawnSync(process.execPath,['src/services/browser/browser.cjs','start',home],{encoding:'utf8',timeout:10000});
 assert.equal(cli.status,1);const detail=JSON.parse(cli.stdout).failure;assert.equal(detail.code,'PRIVACY_BUSY');assert.doesNotMatch(cli.stdout,/Check Requirements|Users|capability|cookie|history/);
 let result={code:1,stdout:JSON.stringify({failure:safe})},calls=0,clipboard='',jobs=[],published=[];
 const cx={notify(){},sleep:async()=>{},timer:{after(ms,fn){const t=setTimeout(fn,ms);return {cancel:()=>clearTimeout(t)};}},spawn(fn){const job=fn(cx);jobs.push(job);return job;}};
 const {browser:b}=await browserView({setShared(key,value){if(key==='custom.browser.bookmarks.pages')published.push(value);},appHome:()=>home,panes:()=>[{pane:'p',tab:'t',mod:'custom-browser',focused:true}],exec:async()=>{calls++;return result;}},cx,{websocket:{WebSocket:{async connect(){return {write:async()=>{},read:async()=>JSON.stringify({authenticated:true,protocol:BROWSER_PROTOCOL}),close:async()=>{}}}}}});
 b.start(cx);await jobs[0];assert.equal(b.state,'error');assert.equal(b.startFailure.code,'ACCESS_DENIED');assert.equal(b.error,MESSAGES.ACCESS_DENIED);assert.equal(calls,1);assert.equal(published.at(-1).p.ready,false,'Failed start retains live nonready identity for bookmarks');
 assert.equal(b.copyDiagnostic({write_to_clipboard:value=>{clipboard=value;}}),true);assert.equal(clipboard,safe.diagnostic);
 const old=b.gen;result={code:0,stdout:JSON.stringify({protocol:BROWSER_PROTOCOL,port:12345,capability:'a'.repeat(64)})};
 b.pump=async()=>{};b.send=async()=>({url:'about:blank'});b.syncDisplay=async()=>{};b.resize=async()=>{};b.history=()=>{};
 assert.equal(b.retry(cx),true);await jobs[1];assert.equal(b.state,'ready');assert.equal(calls,2);assert.equal(b.startFailure,null);
 assert.equal(b.retry(cx,old),false);assert.equal(b.copyDiagnostic(cx,old),false);
 let finishClose;b.connecting={close:()=>new Promise(resolve=>{finishClose=resolve;})};const closing=b.disconnect();
 const newer={timer:{cancel(){}},reject(){assert.fail('Old disconnect retired newer Retry operation');}};b.pending.set(999,newer);finishClose();await closing;assert.equal(b.pending.get(999),newer);b.pending.delete(999);
 await b.close();assert.equal(b.retry(cx),false);const count=published.length;b.publishBookmarkIdentity();assert.equal(published.length,count,'Retired pane cannot republish identity');
 console.log('PASS sanitized service/CLI/pane failure, copy diagnostic, successful explicit Retry and retired callback guards');
} finally {await fs.rm(home,{recursive:true,force:true});}
