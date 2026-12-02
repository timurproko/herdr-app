import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {EventEmitter,once} from 'node:events';
import {PassThrough} from 'node:stream';
const require=createRequire(import.meta.url);
const {BrowserService,browserArgs,pageURL,start}=require('../src/services/browser/service.cjs');
const {Pipe}=require('../src/services/browser/transport.cjs');
const {Frames,KEEP,directory}=require('../src/services/browser/frames.cjs');
const {WebSocket}=require('../src/services/private-actions/vendor/ws');
const root=await fs.mkdtemp(path.join(path.resolve(process.env.BROWSER_TEST_OUTPUT || '.artifacts'),'browser-service-'));
class Cdp extends EventEmitter {
  calls=[]; n=0;
  async send(method,params,session){this.calls.push({method,params,session});if(method==='Target.createTarget')return {targetId:'t'+ ++this.n};if(method==='Target.attachToTarget')return {sessionId:'s'+this.n};if(method==='Runtime.evaluate')return {result:{value:'selection'}};return {};}
}
const cdp=new Cdp(),service=new BrowserService(root,cdp);const sockets=[];
const connect=async(auth=service.capability)=>{
 const socket=new WebSocket(`ws://127.0.0.1:${port}`);sockets.push(socket);await once(socket,'open');
 if(auth===false)return socket;
 const reply=once(socket,'message');socket.send(JSON.stringify({auth}));await reply;return socket;
};
let seq=0;
const call=async(socket,op,args={})=>{const reply=once(socket,'message');socket.send(JSON.stringify({id:++seq,op,args}));return JSON.parse((await reply)[0]);};
let port;
try {
 assert.ok(browserArgs('/private').includes('--remote-debugging-pipe'));
 assert.ok(!browserArgs('/private').some(x=>x.includes('remote-allow-origins')||x.includes('remote-debugging-port')));
 for(const value of ['file:///private','javascript:alert(1)','data:text/html,test','https://user:pass@example.com'])assert.throws(()=>pageURL(value));
 assert.equal(pageURL('https://example.com'),'https://example.com/');
 port=await service.listen();
 const bad=await connect(false);bad.send(JSON.stringify({auth:'0'.repeat(64)}));await once(bad,'close');assert.equal(service.tabs.size,0);
 const origin=new WebSocket(`ws://127.0.0.1:${port}`,{origin:'https://evil.example'});origin.on('error',()=>{});await new Promise(resolve=>origin.once('close',resolve));
 const a=await connect(),b=await connect();
 assert.equal((await call(a,'acquire',{pane:'p1',url:'about:blank'})).result.ready,true);
 assert.equal((await call(b,'acquire',{pane:'remote/p2',url:'https://example.com'})).result.ready,true);
 assert.equal(service.tabs.size,2);
 assert.ok((await call(a,'Runtime.evaluate',{expression:'evil'})).error);
 assert.ok((await call(a,'acquire',{pane:'remote/p2'})).error,'cannot switch a bound connection to another page');
 assert.ok((await call(a,'navigate',{url:'file:///private'})).error);
 assert.equal((await call(a,'copy')).result.text,'selection');
 assert.equal(cdp.calls.at(-1).session,'s1');
 await call(a,'paste',{text:'literal $ shell'});assert.equal(cdp.calls.at(-1).params.text,'literal $ shell');
 await call(a,'sync',{enabled:true,panes:['p1','remote/p2']});assert.equal(service.tabs.size,2,'hidden tab survives');
 // Reconciliation releases a hidden closed pane; it is not dependent on its close callback.
 const retired=once(b,'message');await call(a,'sync',{enabled:true,panes:['p1']});assert.equal(JSON.parse((await retired)[0]).event,'retired');assert.equal(service.tabs.size,1);
 const c=await connect(),oldClosed=once(a,'close');await call(c,'acquire',{pane:'p1'});await oldClosed;assert.equal(a.readyState,3,'replacement retires old transport');
 const lease=service.tabs.get('p1');assert.equal(lease.socket.tab,lease);
 await call(c,'resize',{width:640,height:480});assert.equal(cdp.calls.at(-1).session,'s1');
 assert.ok((await call(c,'resize',{width:Infinity,height:480})).error);
 const dir=path.join(root,'frame-home');await fs.mkdir(dir);
 const frames=new Frames(dir,'a'.repeat(32));await frames.init();
 for(let n=0;n<KEEP*3;n++)await frames.put({metadata:{deviceWidth:800,deviceHeight:600},data:Buffer.from('frame'+n).toString('base64')});
 assert.ok((await fs.readdir(frames.dir)).length<=KEEP+3);
 assert.ok(frames.layers.filter(Boolean).every(f=>frames.files.includes(path.basename(f.path))));
 await assert.rejects(frames.put({metadata:{deviceWidth:0,deviceHeight:2},data:'aaa'}));
 await assert.rejects(frames.put({metadata:{deviceWidth:2,deviceHeight:2},data:'a'.repeat(8*1024*1024+1)}));
 await fs.writeFile(path.join(frames.dir,'unknown.txt'),'keep');await frames.close();assert.deepEqual(await fs.readdir(frames.dir),['unknown.txt']);
 await assert.rejects(directory(dir,'../escape'));
 await fs.symlink(root,path.join(dir,'linked'),process.platform==='win32'?'junction':'dir');await assert.rejects(directory(dir,'linked'),/Unsafe/);
 const conflict=new Frames(dir,'b'.repeat(32));await conflict.init();await fs.writeFile(path.join(conflict.dir,'1.svg.tmp'),'unknown');
 await assert.rejects(conflict.put({metadata:{deviceWidth:2,deviceHeight:2},data:'YWJj'}),/EEXIST/);
 assert.equal(await fs.readFile(path.join(conflict.dir,'1.svg.tmp'),'utf8'),'unknown');await conflict.close();
 const pipeChild=new EventEmitter();pipeChild.stdio=[null,null,null,new PassThrough(),new PassThrough()];
 const pipe=new Pipe(pipeChild,30);let wire='';pipeChild.stdio[3].on('data',x=>wire+=x);
 const response=pipe.send('Browser.getVersion');const request=JSON.parse(wire.slice(0,-1));pipeChild.stdio[4].write('{"id":'+request.id+',"result":');pipeChild.stdio[4].write('{"ok":true}}\0');assert.equal((await response).ok,true);
 await assert.rejects(pipe.send('hang'),/timed out/);const pending=pipe.send('close');pipe.close();await assert.rejects(pending,/closed/);assert.equal(pipe.pending.size,0);
 // Guarded startup: exclusive lock, reuse only matching live ownership, finite failure.
 const startup=path.join(root,'startup');await fs.mkdir(startup);
 const launch=(_node,args)=>{const child=new EventEmitter();child.unref=()=>{};
   setTimeout(async()=>{await fs.writeFile(path.join(startup,'data/browser/service.json'),JSON.stringify({owner:args[3],pid:process.pid,port:1234,capability:'a'.repeat(64)}));},5);return child;};
 const begun=start(startup,'fake',{launch});await new Promise(r=>setTimeout(r,2));
 await assert.rejects(start(startup,'fake',{launch}),/starting|owned|EEXIST/);
 const ready=await begun;assert.equal(ready.port,1234);assert.deepEqual(await start(startup,'fake',{launch:()=>{throw Error('must not launch twice');}}),ready);
 const failedHome=path.join(root,'failed');await fs.mkdir(failedHome);
 await assert.rejects(start(failedHome,'missing',{attempts:1,pause:async()=>{},launch:()=>{const child=new EventEmitter();child.unref=()=>{};queueMicrotask(()=>child.emit('error',Error('missing')));return child;}}),/did not start/);
 const abandoned=new BrowserService(root,new Cdp());await abandoned.listen();abandoned.lastSync=Date.now()-46000;
 await new Promise(r=>setTimeout(r,1100));assert.equal(abandoned.stopping,true);await abandoned.stop();
 const release=once(c,'message');c.send(JSON.stringify({id:++seq,op:'release'}));await release;await new Promise(r=>setTimeout(r,20));assert.equal(service.tabs.size,0);
 console.log('browser service: pipe, authentication, Origin, targets, input, hidden/closed/replaced tabs, bounded frames and cleanup passed');
} finally {for(const socket of sockets)socket.terminate();await service.stop();await fs.rm(root,{recursive:true,force:true});}
