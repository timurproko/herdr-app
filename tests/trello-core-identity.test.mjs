import assert from 'node:assert/strict';import os from 'node:os';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{attest}=require('../src/services/private-actions/trello-core-bootstrap.cjs');
const execution={home:'/fixture/herdr',user:os.userInfo().username,uid:os.userInfo().uid,userHome:os.userInfo().homedir},config={machine:{id:'fixture-core',session:'default'}},proof='a'.repeat(64);
const status={core:{id:'fixture-core'},version:'0.1.19',pid:123},hello={core:{id:'fixture-core'},generation:1};
const helpers={privateHome:()=>execution,hello:async()=>hello,windowsUser:()=>{}};
const options={getServer:()=>status,getWindowsProof:()=>proof};
const first=await attest(config,helpers,options);assert.equal(first.binding.id,config.machine.id);
for(const version of ['0.1.19','0.1.20','0.1.1000','0.2.0','1.0.0'])assert.equal((await attest(config,helpers,{...options,getServer:()=>({...status,version})})).binding.id,config.machine.id);
await assert.rejects(attest(config,helpers,{...options,getServer:()=>({...status,version:'0.1.18'})}),{code:'CORE_STDIN_UNSUPPORTED'});
await assert.rejects(attest(config,helpers,{...options,getServer:()=>({...status,version:'unverified'})}),{code:'MACHINE_IDENTITY'});
await assert.rejects(attest(config,{...helpers,hello:async()=>({...hello,generation:2})},options),{code:'MACHINE_CHANGED'});
await assert.rejects(attest(config,helpers,{...options,getServer:()=>({...status,core:{id:'replacement'}})}),{code:'MACHINE_CHANGED'});
await assert.rejects(attest({...config,proof:'b'.repeat(64)},helpers,options),{code:'MACHINE_CHANGED'});
await assert.rejects(attest({...config,binding:{...first.binding,home:'b'.repeat(64)}},helpers,options),{code:'MACHINE_CHANGED'});
if(process.platform==='win32'){
 await assert.rejects(attest(config,{...helpers,windowsUser:()=>{throw Object.assign(Error(),{code:'MACHINE_ELEVATED'});}},options),{code:'MACHINE_ELEVATED'});
 await assert.rejects(attest(config,helpers,{...options,getWindowsProof:()=>{throw Object.assign(Error(),{code:'MACHINE_IDENTITY'});}}),{code:'MACHINE_IDENTITY'});
}
console.log('PASS: Core identity/session, version evidence, profile/principal proof and elevated/unverifiable refusal');
