// Opt-in real installed browser/CDP proof, loopback only; no personal app/profile.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {cleanupSessionOwnership,completeOwner,processAlive} from '../support/browser-session-cleanup.mjs';
const require=createRequire(import.meta.url);
const {start}=require('../../src/services/browser/service.cjs');
const {executable}=require('../../src/services/browser/browser.cjs');
const {policy,manage}=require('../../src/services/browser/profile.cjs');
const {WebSocket}=require('../../src/services/private-actions/vendor/ws');
const args=process.argv.slice(2),out=args[args.indexOf('--output')+1];
if(!args.includes('--run')||!args.includes('--output')||!path.isAbsolute(out))throw Error('Use --run --output ABSOLUTE_PRIVATE_DIRECTORY');
const output=path.resolve(out),repo=path.resolve('.');
assert.ok(output!==repo&&!output.startsWith(repo+path.sep),'Proof output must be outside the checkout');
await fs.mkdir(output,{recursive:true});
const home=await fs.mkdtemp(path.join(output,'session-home-')),sockets=[],receipts=[],owners=[],launches=[];
const startupAttempts=args.includes('--startup-attempts')?Number(args[args.indexOf('--startup-attempts')+1]):240;
assert.ok(Number.isSafeInteger(startupAttempts)&&startupAttempts>=1&&startupAttempts<=240,'Invalid startup fault-injection bound');
let bootAttempts=0;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const alive=processAlive;
async function wait(fn){for(let n=0;n<240;n++){const v=await fn();if(v)return v;await pause(50);}throw Error('Fixture deadline');}
let info,seq=0,base,server;
async function connect(){const socket=new WebSocket(`ws://127.0.0.1:${info.port}`);sockets.push(socket);await new Promise((r,j)=>{socket.once('open',r);socket.once('error',j);});const reply=new Promise(r=>socket.once('message',x=>r(JSON.parse(x))));socket.send(JSON.stringify({auth:info.capability}));assert.equal((await reply).authenticated,true);return socket;}
function call(socket,op,args={}){return new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{socket.off('message',receive);reject(Error(`${op} deadline`));},12000);const receive=x=>{const value=JSON.parse(x);if(value.id!==id)return;socket.off('message',receive);clearTimeout(timer);value.error?reject(Error(value.error)):resolve(value.result);};socket.on('message',receive);socket.send(JSON.stringify({id,op,args}));});}
async function boot(){
 bootAttempts++;
 info=await start(home,executable(),{attempts:startupAttempts,launch(command,argv,options){
  const child=spawn(command,argv,options);launches.push({owner:argv[3],pid:child.pid});return child;
 }});
 const owner=JSON.parse(await fs.readFile(path.join(home,'data/browser/owner.json'),'utf8'));
 assert.ok(completeOwner(owner)&&owner.owner===info.owner&&owner.pid===info.pid,'Ready fixture must have complete matching ownership');owners.push(owner);return owner;
}
async function observe(socket){return wait(async()=>{try{return JSON.parse((await call(socket,'title')).title);}catch{return null;}});}
async function page(pane,route='/read'){const socket=await connect();await call(socket,'acquire',{pane,url:base+route});return {socket,state:await observe(socket)};}
function retained(state){assert.match(state.cookie,/durable=one/);assert.match(state.cookie,/session=one/);assert.equal(state.storage,'one');}
function record(transition,state){receipts.push({transition,...state,workerPid:info.pid,browserPid:owners.at(-1).browserPid});}
async function stopped(){const owner=owners.at(-1);await wait(()=>!alive(owner.pid));await wait(()=>!alive(owner.browserPid));}
try{
 server=http.createServer((req,res)=>{if(req.url==='/favicon.ico'){res.writeHead(204);return res.end();}const set=req.url==='/set';if(set)res.setHeader('Set-Cookie',['durable=one; Max-Age=86400; Path=/; HttpOnly','session=one; Path=/; HttpOnly']);res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','text/html');res.end(`<script>${set?'localStorage.setItem("kept","one");':''}document.title=JSON.stringify({cookie:${JSON.stringify(req.headers.cookie??'')},storage:localStorage.getItem('kept')});</script>`);});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));base=`http://127.0.0.1:${server.address().port}`;
 await boot();const a=await page('a','/set'),b=await page('b');retained(b.state);record('new B while A remains',b.state);
 await call(a.socket,'release');const c=await page('c');retained(c.state);record('A closed, C opened while B remains',c.state);
 for(const [quality,zoom]of [['low',.75],['medium',1],['high',1.25],['max',1.5]])await call(c.socket,'resize',{width:320,height:240,quality,zoom});
 await call(c.socket,'navigate',{url:base+'/read'});const display=await observe(c.socket);retained(display);record('all Quality tiers and page zoom changes',display);
 await call(b.socket,'release');await call(c.socket,'release');await stopped();const first=owners.at(-1);await boot();assert.notEqual(first.browserPid,owners.at(-1).browserPid);assert.notEqual(first.pid,info.pid);
 const d=await page('d');retained(d.state);record('all tabs closed; actual worker/browser restart',d.state);
 await call(d.socket,'sync',{enabled:false,panes:[]});await stopped();await boot();const e=await page('e');retained(e.state);record('app lifecycle shutdown/service restart',e.state);
 let setting=await policy(home);setting=await manage(home,{action:'keep',keep:false,revision:setting.revision});assert.equal(setting.keep,false);await stopped();
 await boot();const off=await page('off');assert.deepEqual(off.state,{cookie:'',storage:null});record('off never opens saved persistent data',off.state);await call(off.socket,'release');await stopped();
 await boot();const f=await page('f','/set'),g=await page('g');retained(g.state);record('off shares data within current session',g.state);await call(f.socket,'release');await call(g.socket,'release');await stopped();
 assert.deepEqual(await fs.readdir(path.join(home,'data/browser/sessions')),[],'Disposable profile deleted after proven browser exit');
 await boot();const h=await page('h');assert.deepEqual(h.state,{cookie:'',storage:null});record('off next companion session',h.state);await call(h.socket,'release');await stopped();
 setting=await manage(home,{action:'keep',keep:true,revision:setting.revision});await boot();const saved=await page('saved');retained(saved.state);record('on restores untouched dormant profile',saved.state);
 setting=await manage(home,{action:'clear',revision:setting.revision});assert.equal(setting.keep,true);await stopped();await boot();const cleared=await page('cleared');assert.deepEqual(cleared.state,{cookie:'',storage:null});record('confirmed clear, next explicit open',cleared.state);await call(cleared.socket,'release');await stopped();
 setting=await manage(home,{action:'keep',keep:false,revision:setting.revision});setting=await manage(home,{action:'clear',revision:setting.revision});assert.equal(setting.keep,false,'Clear preserves off mode');
 console.log(JSON.stringify({browser:info.browserVersion,receipts},null,2));
}finally{
 // start() can time out before publishing service.json. Track the launched worker
 // independently, then reconcile this exact home until its browser is observed and
 // both processes exit. An empty/unobserved owner list is never proof of cleanup.
 const cleanup=await cleanupSessionOwnership({home,launches,owners,bootAttempts,stop:async service=>{
  info=service;const socket=await connect();await call(socket,'sync',{enabled:false,panes:[]});
 }});
 for(const socket of sockets)socket.terminate();if(server)await new Promise(r=>server.close(r));cleanup.serverStopped=!server?.listening;
 await fs.writeFile(path.join(output,'session-evidence.json'),JSON.stringify({home,browser:info?.browserVersion,receipts,launches,owners,cleanup},null,2));
 assert.ok(cleanup.ownershipComplete&&cleanup.allWorkersStopped&&cleanup.allBrowsersStopped&&cleanup.serverStopped,'Every attempted launch needs complete, verified process-exit evidence');
}
