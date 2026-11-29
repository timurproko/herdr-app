// Opt-in real local-Core proof; never reads a token or writes production setup.
import fs from 'node:fs';import path from 'node:path';import {spawn,spawnSync} from 'node:child_process';import {createRequire} from 'node:module';import assert from 'node:assert/strict';
import {build} from '../../tools/build.mjs';
const require=createRequire(import.meta.url),core=require('../../src/services/private-actions/trello-core.cjs'),installer=require('../../src/services/private-actions/trello-install.cjs'),service=require('../../src/services/private-actions/trello-transport.cjs'),{serve}=require('../../src/services/private-actions/bridge.cjs'),WebSocket=require('../../src/services/private-actions/vendor/ws/index.js');
const args=process.argv.slice(2),out=args[args.indexOf('--output')+1];
if(!args.includes('--run')||!args.includes('--output')||!path.isAbsolute(out))throw Error('Use --run [--lifecycle] --output ABSOLUTE_OUTSIDE_CHECKOUT_DIRECTORY');
for(let p=path.resolve(out);;p=path.dirname(p)){if(fs.existsSync(path.join(p,'.git')))throw Error('Proof output must be outside checkouts');if(path.dirname(p)===p)break;}
fs.mkdirSync(out,{recursive:true});
const hc=process.platform==='win32'?'hc.exe':'hc',status=JSON.parse(spawnSync(hc,['server','status'],{encoding:'utf8'}).stdout),inventory=JSON.parse(spawnSync(hc,['machine','ls','--json'],{encoding:'utf8'}).stdout);
const {output}=build(),runtime=fs.mkdtempSync(path.join(out,'public-runtime-'));for(const name of ['lib','scripts'])fs.cpSync(path.join(output,name),path.join(runtime,name),{recursive:true});fs.writeFileSync(path.join(runtime,'package.json'),'{"type":"module"}\n');
const config={version:1,machine:{id:status.core.id,session:process.env.HC_SESSION||'default'},expected:installer.payload(runtime).revision},children=new Set(),steps=[];
const receipt={kind:'real-local-Core-public-probe',version:status.version,core:status.core,session:config.machine.session,remoteMachines:inventory.machines?.map(m=>({name:m.name,state:m.state})),productionSetupChanged:false,realTrelloRequests:0,steps};
let bridge;
try{
 assert.equal(core.capability(),true);
 const probe=await core.invoke({name:null},config,{version:1,kind:'probe',remaining:55000},c=>children.add(c),{runtime});
 assert.equal(probe.ok,true,JSON.stringify(probe));assert.equal(probe.data.destination.id,status.core.id);assert.match(probe.data.proof,/^[a-f0-9]{64}$/);receipt.proof=probe;
 steps.push('production public bootstrap, real Core stdin and normal-user SID/profile/Core-process proof');
 if(args.includes('--lifecycle')){
  const fixture=fs.mkdtempSync(path.join(out,'lifecycle-')),home=path.join(fixture,'desktop'),remote=path.join(fixture,'execution-home'),bin=path.join(fixture,'bin'),userHome=path.join(fixture,'skills-user');
  receipt.fixture=fixture;
  const A='a'.repeat(24),key='FAKE_REAL_CORE_KEY_NOT_VALID',token='FAKE_REAL_CORE_TOKEN_NOT_VALID';
  const provider=`async url=>{const u=new URL(url);if(u.origin!=='https://api.trello.com')throw Error('No real network');if(u.pathname==='/1/members/me')return Response.json({id:'${A}',username:'fixture',fullName:'Core fixture owner'});if(u.pathname==='/1/members/me/boards')return Response.json([{id:'${A}',name:'Core fixture board',closed:false}]);if(u.pathname==='/1/boards/${A}')return Response.json({id:'${A}',name:'Core fixture board',closed:false});throw Error('No unfaked route');}`;
  // Fixture-only public home/bin and provider seams. Shipped main accepts none of these options.
  const bootstrap=path.join(runtime,'lib/private-actions/trello-bootstrap.cjs'),worker=path.join(runtime,'lib/private-actions/trello-core-bootstrap.cjs'),cli=path.join(runtime,'lib/trello/cli.cjs');
  fs.appendFileSync(bootstrap,`\nconst originalHome=module.exports.privateHome;module.exports.privateHome=()=>({...originalHome(),home:${JSON.stringify(remote)}});\n`);
  fs.writeFileSync(worker,fs.readFileSync(worker,'utf8').replace('result=await run(config,request,sources);',`result=await run(config,request,sources,{installOptions:{bin:${JSON.stringify(bin)}},ownerOptions:{userHome:${JSON.stringify(userHome)},transport:${provider}}});`));
  fs.writeFileSync(cli,`globalThis.fetch=${provider};\n`+fs.readFileSync(cli,'utf8').replace(/^#![^\n]*\n/,''));
  const machine={name:'fixture-local-core',id:status.core.id,session:config.machine.session,target:'fixture-local-core',state:'connected'};
  const options={runtime,spawnSync:(program,argv,opts)=>argv[0]==='machine'?{status:0,stdout:JSON.stringify({machines:[machine]})}:spawnSync(program,argv,opts),spawn:(program,argv,opts)=>{
   // This machine has no remote inventory: map the captured fixture route to actual LOCAL Core exec.
   const i=argv.indexOf('--on'),actual=[...argv];if(i>=0)actual.splice(i,2);assert.ok(!JSON.stringify(actual).includes(token));assert.ok(!JSON.stringify(opts).includes(key));const child=spawn(program,actual,opts);children.add(child);return child;
  }};
  const call=async payload=>{
   bridge=await serve({home,target:'trello',dispatch:(_h,_t,p,register)=>service.dispatch(home,{machine:machine.name},p,register,options)});
   try{
    const socket=new WebSocket(`ws://127.0.0.1:${bridge.address.port}/`);await new Promise((resolve,reject)=>{socket.once('open',resolve);socket.once('error',reject);});
    const read=new Promise((resolve,reject)=>{socket.once('message',bytes=>resolve(JSON.parse(bytes)));socket.once('error',reject);socket.once('close',()=>reject(Error('Bridge closed before result')));});
    socket.send(JSON.stringify({session:bridge.address.session,payload}));return await read;
   }finally{await bridge.stop();bridge=null;}
  };
  let s;const step=async(name,payload)=>{console.log('Core proof:',name);const r=await call(payload);assert.equal(r.ok,true,JSON.stringify(r));steps.push(name);s=r;return r;};
  await step('public install via real Core and protected owned launchers',{action:'runtime.install'});
  await step('unconfigured status',{action:'status'});
  await step('fake credential save with real private ACL checks',{action:'save',apiKey:key,token,expected:s.data.revision});assert.equal(s.data.localWrites,false);assert.equal(s.data.activation,'enabled');
  await step('fake account verification',{action:'verify',expected:s.data.revision});
  await step('board discovery',{action:'discover',expected:s.data.revision});
  await step('explicit board grant',{action:'policy',add:[A],expected:s.data.revision});
  const credential=path.join(remote,'.customizations/trello/credentials.json'),before=fs.readFileSync(credential);
  await step('runtime update preserves private bytes',{action:'runtime.install'});assert.deepEqual(fs.readFileSync(credential),before);
  await step('status after update',{action:'status'});
  await step('launch preparation with owned disposable skills',{action:'discovery.prepare',enabled:true,generation:1});assert.deepEqual(s.data.launch.pathEntries,[bin]);
  // No desktop/bridge is running now. The installed local CLI calls only its fixture provider.
  const command=path.join(bin,process.platform==='win32'?'herdr-trello.exe':'herdr-trello');
  const result=spawnSync(hc,['exec','--json',command,'boards','list'],{encoding:'utf8',timeout:65000,maxBuffer:2097152});
  const envelope=JSON.parse(result.stdout);assert.equal(envelope.code,0,'Installed CLI failed; inspect disposable fixture only');const listed=JSON.parse(Buffer.from(envelope.stdout,'base64').toString());assert.equal(listed.ok,true,JSON.stringify(listed));assert.ok(JSON.stringify(listed).includes('Core fixture board'));steps.push('installed CLI direct fake-provider read after all desktop bridges stopped');
  await step('status before rotation',{action:'status'});
  await step('rotation clears board/write authority',{action:'replace',apiKey:key,token:token+'_ROTATED',expected:s.data.revision});assert.equal(s.data.allowedBoards,0);assert.equal(s.data.localWrites,false);
  await step('remove account',{action:'remove',expected:s.data.revision});assert.equal(s.data.configured,false);
  await step('remove owned disposable announcements',{action:'discovery.prepare',enabled:false,generation:2});
  assert.equal(fs.existsSync(path.join(home,'.customizations/trello/credentials.json')),false);
  receipt.kind='real-local-Core-bridge-installed-lifecycle';receipt.fixture=fixture;receipt.seams=['fixture machine inventory and removal of --on map to local Core, not remote proof','disposable worker home/bin/skill user overrides','fake provider only, no live Trello authentication'];
 }
 console.log('PASS: real normal-user Core proof; configured remote machines:',inventory.machines?.length??0);
}catch(e){receipt.failure=String(e.message);throw e;}
finally{await bridge?.stop();for(const c of children)c.kill();receipt.stoppedOwnedChildren=true;fs.writeFileSync(path.join(out,'core-proof.json'),JSON.stringify(receipt,null,2));}
