import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import os from 'node:os';
import {installTemporaryHostFacade} from '../tools/temporary-mod.mjs';
import {build,project} from '../tools/build.mjs';
import {createExecAdmission,EXEC_LEDGER} from '../src/integration/herdr/exec-admission.js';

const tick=()=>new Promise(resolve=>setImmediate(resolve));
const shared=new Map(),calls=[];let active=0,peak=0;
const nativeExec=async(command,args,options)=>{calls.push({command,args,options});peak=Math.max(peak,++active);await tick();active--;return {code:0,stdout:args.join(','),stderr:''};};
// Different policy-local stores and module caches, same public App model.
async function facade(exec=nativeExec) {
  const context=vm.createContext({console,sessionStorage:new Map()});
  const api={updates:()=>null,shared:k=>shared.get(k),setShared:(k,v)=>shared.set(k,structuredClone(v)),exec,
    knownAgents:async options=>{await exec('agent-probe',[],{timeout:30000,...options});return [];},
    readTextFile:async(file,options)=>{await exec('remote-file',[file],{timeout:30000,...options});return 'content';}};
  const native=new vm.SyntheticModule(Object.keys(api),function(){for(const[k,v]of Object.entries(api))this.setExport(k,v);},{context});
  const kit=new vm.SyntheticModule(['View'],function(){this.setExport('View',class{constructor(){this.init?.(null,{sleep:tick});}});},{context});
  const modules=new Map(),load=file=>{if(!modules.has(file))modules.set(file,new vm.SourceTextModule(fs.readFileSync(file,'utf8'),{context,identifier:file}));return modules.get(file);};
  const main=load(path.join(project,'src/integration/herdr/host.js'));
  await main.link((name,from)=>name==='herdr'?native:name==='gpui-kit'?kit:load(path.resolve(path.dirname(from.identifier),name)));await main.evaluate();return main.namespace;
}
const a=await facade(),b=await facade();
await Promise.all(Array.from({length:40},(_,i)=>(i%2?a:b).exec('probe',[String(i)],{on:i%2?'pc2':null,timeout:500})));
assert.equal(peak,8,'Independent host graphs share eight reservations, not eight each');
assert.deepEqual(calls.map(c=>Number(c.args[0])),Array.from({length:40},(_,i)=>i),'FIFO admission');
for(const c of calls){assert.equal(c.options.on,Number(c.args[0])%2?'pc2':null);assert.equal(c.options.timeout,500);}
assert.equal(shared.get(EXEC_LEDGER).active.length,0);
assert.ok(!JSON.stringify(shared.get(EXEC_LEDGER)).includes('probe'),'Ledger contains no command/argument payload');
await a.hc(['exec','--timeout','60','--','probe'],{read:true});
assert.equal(calls.at(-1).command,'hc');assert.equal(calls.at(-1).options.timeout,65000,'Core timeout plus delivery margin, not a fixed 30s wrapper');
peak=0;
await Promise.all(Array.from({length:24},(_,i)=>i%3===0?a.knownAgents({on:'pc2'}):i%3===1?b.readTextFile(`/file-${i}`,{on:'pc2'}):a.exec('probe',[String(i)])));
assert.equal(peak,8,'Implicit Core execs from SDK reads share the budget too');

let time=0;const model=new Map(),sleepers=[];
const make=()=>createExecAdmission({read:k=>model.get(k),write:(k,v)=>model.set(k,structuredClone(v)),now:()=>time,sleep:()=>new Promise(r=>sleepers.push(r))});
const advance=async ms=>{time+=ms;const callbacks=sleepers.splice(0);callbacks.forEach(r=>r());await tick();};
const q=make(),never=()=>new Promise(()=>{}),pending=[];let late;
// Simulate native promises abandoned by an owner: no finally can run.
for(let i=0;i<8;i++)pending.push(q(i===0?()=>new Promise(r=>late=r):never,['stuck',i],{timeout:1000}));
assert.equal(model.get(EXEC_LEDGER).active.length,8);
let started=0;const next=make()(()=>{started++;return 'replacement';},['replacement'],{timeout:1000});
await advance(15999);assert.equal(started,0,'Owner disappearance does not immediately release a dispatched reservation');
await advance(1);assert.equal(await next,'replacement','Timeout plus 15s lease bounds abandoned accounting');
// Old settlement cannot remove another token, including after a fresh reservation.
const held=make()(never,['new'],{timeout:1000});void held;
const newToken=model.get(EXEC_LEDGER).active[0].id;late('late');await pending[0];
assert.equal(model.get(EXEC_LEDGER).active[0].id,newToken);

const full=make();for(let i=0;i<7;i++)void full(never,['hold',i],{timeout:1000});
let current=true,dispatches=0;
const obsolete=full(()=>{dispatches++;},['queued'],{current:()=>current,read:true});
const refused=assert.rejects(obsolete,/superseded/);
current=false;await advance(100);await refused;assert.equal(dispatches,0);
assert.equal(model.get(EXEC_LEDGER).waiting.length,0);
await advance(16000);
await assert.rejects(make()(()=>{throw Error('Cannot start');},['bad']),/Cannot start/);
assert.equal(model.get(EXEC_LEDGER).active.length,0,'Rejection retires its exact reservation');
await assert.rejects(make()(()=>{},['bad'],{timeout:Infinity}),/timeout/);
let nativeTimeout;await make()((_args,options)=>{nativeTimeout=options.timeout;},['default']);assert.equal(nativeTimeout,30000);
await make()((_args,options)=>{nativeTimeout=options.timeout;},['cap'],{timeout:900000});assert.equal(nativeTimeout,600000);

const outputs=build();for(const feature of JSON.parse(fs.readFileSync(path.join(project,'customization.json'))).features)for(const helper of ['exec-admission.js','exec-clock.js'])assert.ok(fs.existsSync(path.join(project,'dist/mods',feature.mod,helper)),`${feature.mod}/${helper}`);
assert.ok(outputs);
const temporary=fs.mkdtempSync(path.join(process.env.HERDR_TEST_OUTPUT_ROOT??os.tmpdir(),'exec-facade-'));
try{installTemporaryHostFacade(temporary);for(const helper of ['host.js','exec-admission.js','exec-clock.js'])assert.equal(fs.readFileSync(path.join(temporary,helper),'utf8'),fs.readFileSync(path.join(project,'src/integration/herdr',helper),'utf8'));}
finally{fs.rmSync(temporary,{recursive:true,force:true});}
console.log('PASS exec cross-facade FIFO eight-slot soft budget, finite timeouts, lease recovery, late cleanup, cancellation, privacy and packaging');
