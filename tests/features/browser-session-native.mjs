// Opt-in real installed browser/CDP proof, loopback only; no personal app/profile.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {start}=require('../../src/services/browser/service.cjs');
const {executable}=require('../../src/services/browser/browser.cjs');
const {WebSocket}=require('../../src/services/private-actions/vendor/ws');
const args=process.argv.slice(2),out=args[args.indexOf('--output')+1];
if(!args.includes('--run')||!args.includes('--output')||!path.isAbsolute(out))throw Error('Use --run --output ABSOLUTE_PRIVATE_DIRECTORY');
const output=path.resolve(out),repo=path.resolve('.');
assert.ok(output!==repo&&!output.startsWith(repo+path.sep),'Proof output must be outside the checkout');
await fs.mkdir(output,{recursive:true});
const home=await fs.mkdtemp(path.join(output,'session-home-')),sockets=[],receipts=[],owners=[];
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const alive=pid=>{try{process.kill(pid,0);return true;}catch{return false;}};
async function wait(fn){for(let n=0;n<240;n++){const v=await fn();if(v)return v;await pause(50);}throw Error('Fixture deadline');}
let info,seq=0,base,server;
async function connect(){const socket=new WebSocket(`ws://127.0.0.1:${info.port}`);sockets.push(socket);await new Promise((r,j)=>{socket.once('open',r);socket.once('error',j);});const reply=new Promise(r=>socket.once('message',x=>r(JSON.parse(x))));socket.send(JSON.stringify({auth:info.capability}));assert.equal((await reply).authenticated,true);return socket;}
function call(socket,op,args={}){return new Promise((resolve,reject)=>{const id=++seq,timer=setTimeout(()=>{socket.off('message',receive);reject(Error(`${op} deadline`));},12000);const receive=x=>{const value=JSON.parse(x);if(value.id!==id)return;socket.off('message',receive);clearTimeout(timer);value.error?reject(Error(value.error)):resolve(value.result);};socket.on('message',receive);socket.send(JSON.stringify({id,op,args}));});}
async function boot(){info=await start(home,executable());const owner=JSON.parse(await fs.readFile(path.join(home,'data/browser/owner.json'),'utf8'));owners.push(owner);return owner;}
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
 await call(e.socket,'release');await stopped();
 console.log(JSON.stringify({browser:info.browserVersion,receipts},null,2));
}finally{
 if(info&&alive(info.pid)){try{const socket=await connect();await call(socket,'sync',{enabled:false,panes:[]});await stopped();}catch(error){console.error('Cleanup failed',error);process.exitCode=1;}}
 for(const socket of sockets)socket.terminate();if(server)await new Promise(r=>server.close(r));
 const cleanup={allWorkersStopped:owners.every(o=>!alive(o.pid)),allBrowsersStopped:owners.every(o=>!alive(o.browserPid)),serverStopped:true};
 await fs.writeFile(path.join(output,'session-evidence.json'),JSON.stringify({home,browser:info?.browserVersion,receipts,cleanup},null,2));
 assert.ok(cleanup.allWorkersStopped&&cleanup.allBrowsersStopped,'Every exact owned fixture process must be stopped');
}
