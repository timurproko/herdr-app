import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{Pipe}=require('../src/services/browser/transport.cjs'),{LavishAdapter}=require('../src/services/lavish/adapter.cjs');
// Exercise the actual adapter -> pipe boundary with a virtual monotonic clock.
// This proves a healthy >10s response without adding a slow test or replay.
const originalSet=globalThis.setTimeout,originalClear=globalThis.clearTimeout;
let now=0,id=0;const timers=new Map(),packets=[];
globalThis.setTimeout=(fn,delay)=>{const ticket=++id;timers.set(ticket,{fn,at:now+delay,delay});return ticket;};
globalThis.clearTimeout=ticket=>timers.delete(ticket);
const advance=time=>{now=time;for(const[ticket,timer]of [...timers])if(timer.at<=now){timers.delete(ticket);timer.fn();}};
let pipe;
try{
 const child=new EventEmitter();child.stdio=[];child.stdio[3]=new EventEmitter();child.stdio[4]=new EventEmitter();child.stdio[3].write=(text,done)=>{packets.push(JSON.parse(text.replace(/\0$/,'')));done?.();};
 pipe=new Pipe(child);
 const tab={session:'session',url:'http://127.0.0.1:4387/session/0123456789abcdef',loadEpoch:1},adapter=new LavishAdapter(pipe,tab);adapter.binding={session:tab.session,url:tab.url,epoch:1,key:'0123456789abcdef'};
 const publish=adapter.call('publish','{}'),exported=adapter.call('exportBegin'),ordinary=pipe.send('Browser.getVersion');
 assert.equal(packets[0].params.timeout,48000);assert.equal(packets[1].params.timeout,18000);
 assert.deepEqual([...timers.values()].map(timer=>timer.delay),[50000,20000,10000]);assert.equal(packets[0].timeout,undefined,'Transport allowance is not forwarded as a CDP field');
 advance(11000);await assert.rejects(ordinary,/timed out/);assert.equal(pipe.pending.size,2,'Only the ordinary 10s request expires');
 const reply=(packet,value)=>{const wire=Buffer.from(JSON.stringify({id:packet.id,result:{result:{value}}})+'\0');for(const byte of wire)child.stdio[4].emit('data',Buffer.from([byte]));};
 reply(packets[1],{key:'0123456789abcdef',size:10,name:'résumé 😀'});const exportResult=await exported;assert.equal(exportResult.size,10);assert.equal(exportResult.name,'résumé 😀','Extended deadlines preserve fragmented UTF-8 reply framing');
 advance(45000);assert.equal(pipe.pending.size,1,'A healthy slow publish retains its own finite budget');reply(packets[0],{key:'0123456789abcdef',result:{outcome:'published'}});assert.equal((await publish).result.outcome,'published');
 const before=packets.length;for(const timeout of [0,-1,60001,Infinity,1.5])await assert.rejects(pipe.send('Runtime.evaluate',{},'session',{timeout}),/Invalid/);assert.equal(packets.length,before);
 const expires=adapter.call('publish','{}');const rejection=assert.rejects(expires,/timed out/);advance(95001);await rejection;assert.equal(packets.length,before+1,'Timeout never retries publishing');assert.equal(pipe.pending.size,0);
 const closing=pipe.send('Browser.getVersion');const closed=assert.rejects(closing,/closed/);pipe.close();await closed;assert.equal(timers.size,0,'Settlement, timeout and close clear all timer slots');
 console.log('PASS actual Lavish adapter/pipe slow publish/export budgets, unchanged ordinary timeout, finite allowance bounds, no replay and timer cleanup');
}finally{pipe?.close();globalThis.setTimeout=originalSet;globalThis.clearTimeout=originalClear;}
