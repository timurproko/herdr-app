import assert from 'node:assert/strict';
import {cleanupSessionOwnership} from './support/browser-session-cleanup.mjs';
const owner='a'.repeat(32),launches=[{owner,pid:101}],complete={owner,pid:101,browserPid:202};
const service={owner,pid:101,port:1234,capability:'b'.repeat(64)};
// A timed-out start has no returned info/owners yet. Metadata appears later in
// this exact home; cleanup must observe the browser, request stop, and wait.
let tick=0,stops=0;const owners=[],live=new Set([101,202]);
const delayed=await cleanupSessionOwnership({home:'/unused',launches,owners,bootAttempts:1,attempts:6,
 read:async name=>tick<1?null:tick<2?name==='owner.json'?{owner,pid:101}:null:name==='owner.json'?complete:service,
 alive:pid=>live.has(pid),sleep:async()=>{tick++;},stop:async info=>{assert.equal(info.owner,owner);assert.equal(info.pid,101);stops++;live.clear();}});
assert.equal(stops,1);assert.ok(tick>=2,'Cleanup waited for delayed publication');assert.equal(owners.length,1);assert.equal(delayed.ownershipComplete,true);assert.equal(delayed.allWorkersStopped,true);assert.equal(delayed.allBrowsersStopped,true);
for(const options of [
 {launches:[],owners:[],bootAttempts:0,read:async()=>null},
 {launches:[],owners:[],bootAttempts:1,read:async()=>null},
 {launches,owners:[],bootAttempts:1,read:async name=>name==='owner.json'?{owner,pid:101}:null},
 {launches,owners:[],bootAttempts:1,read:async name=>name==='owner.json'?{...complete,owner:'c'.repeat(32)}:{...service,owner:'c'.repeat(32)}},
 {launches,owners:[],bootAttempts:1,read:async()=>{throw Error('Partial ownership write');}}
]){
 let requested=0;const result=await cleanupSessionOwnership({home:'/unused',attempts:3,sleep:async()=>{},alive:()=>false,stop:async()=>{requested++;},...options});
 assert.equal(result.ownershipComplete,false);assert.equal(result.allWorkersStopped,false,'An empty or incomplete observation cannot certify worker cleanup');assert.equal(result.allBrowsersStopped,false);assert.equal(requested,0,'Unknown/incomplete ownership is not adopted');
}
// Even a stop ACK is not an exit receipt. Neither live process may be certified.
let requests=0;const stillLive=await cleanupSessionOwnership({home:'/unused',launches,owners:[],bootAttempts:1,attempts:3,read:async name=>name==='owner.json'?complete:service,alive:()=>true,sleep:async()=>{},stop:async()=>{requests++;}});
assert.equal(requests,1,'Cleanup never replays an uncertain stop request');assert.equal(stillLive.ownershipComplete,true);assert.equal(stillLive.allWorkersStopped,false);assert.equal(stillLive.allBrowsersStopped,false);
// Known exit evidence survives removal of the runtime records.
const exited=await cleanupSessionOwnership({home:'/unused',launches,owners:[complete],bootAttempts:1,attempts:1,read:async()=>null,alive:()=>false,stop:async()=>{assert.fail('Exited owners need no stop');}});
assert.equal(exited.allWorkersStopped,true);assert.equal(exited.allBrowsersStopped,true);
console.log('PASS delayed failed-start reconciliation, no vacuous cleanup proof, complete ownership binding and verified exits after stop');
