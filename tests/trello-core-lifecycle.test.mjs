import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {createRequire} from 'node:module';import {EventEmitter} from 'node:events';import {PassThrough} from 'node:stream';
import {createHash} from 'node:crypto';import {mock} from 'node:test';import {build} from '../tools/build.mjs';
import {protectFixtureDirectories,ownFixturePaths,inspect,powershell,restoreDacl} from './support/trello-windows-acl.mjs';
const require=createRequire(import.meta.url),service=require('../src/services/private-actions/trello-transport.cjs'),worker=require('../src/services/private-actions/trello-core-bootstrap.cjs'),installer=require('../src/services/private-actions/trello-install.cjs');
const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-core-lifecycle-')),home=path.join(root,'desktop'),remote=path.join(root,'remote'),userHome=path.join(root,'remote-user'),bin=path.join(root,'bin');
const {Store,security}=require('../src/plugins/trello/credentials.cjs'),storeOptions={security(file,create,directory,options){if(create)security(file,true,directory,options);}}, store=new Store(remote,storeOptions);
const key='FAKE_CORE_LIFECYCLE_KEY',token='FAKE_CORE_LIFECYCLE_TOKEN',A='a'.repeat(24),machine={name:'pc2',id:'fake-core',session:'default',target:'fixture-host',state:'connected'};
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex'),user=os.userInfo();
const binding={id:machine.id,session:machine.session,principal:hash([user.username,user.uid,os.homedir()]),home:hash(path.resolve(remote))},proof='d'.repeat(64),execution={home:remote,user:user.username,uid:user.uid,userHome:os.homedir()};
let now=0;
try{
 // Core is simulated in-process, but Windows ACL work is real. Drive its
 // existing finite deadlines explicitly instead of timing fixture filesystem
 // work against runner speed. Native spawnSync/PowerShell limits stay real.
 mock.method(performance,'now',()=>now);mock.timers.enable({apis:['setTimeout']});
 const advance=ms=>{now+=ms;mock.timers.tick(ms);};
 protectFixtureDirectories(root);
 const {output}=build(),runtime=path.join(root,'runtime');fs.mkdirSync(runtime);for(const name of ['lib','scripts'])fs.cpSync(path.join(output,name),path.join(runtime,name),{recursive:true});fs.writeFileSync(path.join(runtime,'package.json'),'{"type":"module"}\n');const p=installer.payload(runtime),sources={bootstrap:fs.readFileSync(path.join(runtime,'lib/private-actions/trello-bootstrap.cjs'),'utf8')+'\nmodule.exports.privateHome=()=>('+JSON.stringify(execution)+');',installer:fs.readFileSync(path.join(runtime,'lib/private-actions/trello-install.cjs'),'utf8')};
 const provider=async url=>{const route=new URL(url).pathname;assert.ok(route==='/1/members/me'||route==='/1/members/me/boards');return Response.json(route.endsWith('/boards')?[{id:A,name:'Fixture board',closed:false}]:{id:A,username:'fixture',fullName:'Fixture owner'});};
 let offline=false,lost=false,hold=false,held=false,holdKind='owner',calls=0;
 const spawnSync=(_p,args)=>({status:0,stdout:JSON.stringify(args[0]==='schema'?{methods:[{name:'machine.exec',params:[{name:'input'}]}]}:{machines:[{...machine,state:offline?'disconnected':'connected'}]})});
 const spawn=(program,args)=>{
  assert.match(program,/hc(?:\.exe)?$/);assert.ok(!JSON.stringify(args).includes(token));const child=new EventEmitter();child.stdin=new PassThrough();child.stdout=new PassThrough();child.stderr=new PassThrough();child.kill=()=>{};
  let text='';child.stdin.on('data',b=>text+=b);child.stdin.on('end',async()=>{
   const request=JSON.parse(text);calls++;
   assert.equal(request.remaining,request.kind==='install'?180000:55000,'Only install receives the longer execution allowance');
   if(hold&&request.kind===holdKind){hold=false;held=true;return;}
   const result=await worker.run({version:1,machine,binding:request.kind==='probe'?null:binding,proof:request.kind==='probe'?null:proof,expected:p.revision},request,sources,{attest:async()=>({execution,binding,proof}),installOptions:{bin},ownerOptions:{transport:provider,userHome,store,storeOptions}});
   if(lost&&request.kind!=='probe'){lost=false;child.emit('close',1);return;}
   child.stdout.end(JSON.stringify({code:0,stdout:Buffer.from(JSON.stringify(result)).toString('base64')}));child.emit('close',0);
  });return child;
 };
 const options={runtime,spawn,spawnSync,storeOptions},call=payload=>service.dispatch(home,{machine:'pc2'},payload,()=>{},options);
 let r=await call({action:'runtime.probe'});assert.equal(r.ok,true,JSON.stringify(r));assert.equal(r.data.runtime,'missing');
 fs.mkdirSync(bin);protectFixtureDirectories(root,bin);
 const personal=path.join(bin,'herdr-trello');fs.writeFileSync(personal,'OTHER_MANAGER_PRIVATE_SENTINEL');
 // Elevated Windows runners create Administrators-owned files by default.
 // This fixture tests launcher content ownership, not a foreign filesystem owner.
 ownFixturePaths(root,personal);
 r=await call({action:'runtime.install'});assert.equal(r.ok,false);
 assert.equal(r.error.code,'RUNTIME_CONFLICT');assert.equal(r.error.reason,'launcher');assert.equal(r.error.outcome,'refused','A proven preflight refusal is not an unknown write');
 assert.ok(!JSON.stringify(r).includes('PRIVATE_SENTINEL'));assert.equal(fs.readFileSync(personal,'utf8'),'OTHER_MANAGER_PRIVATE_SENTINEL');
 assert.equal(fs.existsSync(path.join(remote,'.customizations/trello-runtime-backups')),false);fs.unlinkSync(personal);
 r=await call({action:'runtime.install'});assert.equal(r.ok,true,JSON.stringify(r));assert.equal(r.data.runtime,'ready');
 // Core must consume the hardened installer, not bypass its ancestor refusals.
 if(process.platform==='win32'){
  const dir=path.join(remote,'.customizations/runtime/lib'),original=inspect(dir).sddl;
  const journals=path.join(remote,'.customizations/trello-runtime-backups'),before=fs.readdirSync(journals);
  try{
   powershell("$a=[Security.AccessControl.DirectorySecurity]::new();$a.SetSecurityDescriptorSddlForm((Get-Acl -LiteralPath $env:TRELLO_PRIVATE_PATH).Sddl,[Security.AccessControl.AccessControlSections]::Access);$a.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new([Security.Principal.SecurityIdentifier]::new('S-1-1-0'),'WriteData','Deny'));[IO.Directory]::SetAccessControl($env:TRELLO_PRIVATE_PATH,$a)",dir);
   const unsafe=inspect(dir).sddl,refused=await call({action:'runtime.install'});
   assert.equal(refused.ok,false);assert.equal(refused.error.code,'RUNTIME_CONFLICT');assert.equal(refused.error.reason,'permissions');assert.equal(refused.error.outcome,'refused');
   assert.equal(inspect(dir).sddl,unsafe);assert.deepEqual(fs.readdirSync(journals),before);
  }finally{restoreDacl(dir,original);}
 }
 const state=()=>call({action:'status'});let s=await state();
 const action=async(action,extra={})=>{const r=await call({action,expected:s.data.revision,...extra});if(r.ok)s=r;return r;};
 assert.equal((await action('save',{apiKey:key,token})).ok,true);assert.equal(s.data.localWrites,false);assert.equal(s.data.account.name,'Fixture owner');
 assert.equal(fs.existsSync(path.join(home,'.customizations/trello/credentials.json')),false);
 assert.equal((await action('verify')).ok,true);assert.equal((await action('discover')).data.items[0].label,'Fixture board');assert.equal((await action('policy',{add:[A]})).data.allowedBoards,1);
 const saved=fs.readFileSync(path.join(remote,'.customizations/trello/credentials.json'));
 assert.equal((await call({action:'runtime.install'})).ok,true);assert.deepEqual(fs.readFileSync(path.join(remote,'.customizations/trello/credentials.json')),saved);
 let g=await service.dispatch(home,{machine:null},{action:'global.status'},()=>{},options);
 g=await service.dispatch(home,{machine:null},{action:'global.apply',access:'read-write',expected:g.data.global.revision},()=>{},options);assert.equal(g.ok,true,JSON.stringify(g));s=await state();assert.equal(s.data.localWrites,true);
 offline=true;g=await service.dispatch(home,{machine:null},{action:'global.apply',access:'read-only',expected:g.data.global.revision},()=>{},options);assert.ok(g.data.global.pending.includes('pc2'));offline=false;
 s=await state();assert.equal(s.data.localWrites,true,'Offline host retains acknowledged rights');
 g=await service.dispatch(home,{machine:null},{action:'global.apply',access:'read-only',expected:g.data.global.revision},()=>{},options);s=await state();assert.equal(s.data.localWrites,false);
 const prepared=await call({action:'discovery.prepare',enabled:true,generation:1});assert.equal(prepared.ok,true,JSON.stringify(prepared));assert.deepEqual(prepared.data.launch.pathEntries,[bin]);assert.ok(fs.existsSync(path.join(userHome,'.agents/skills/herdr-trello/SKILL.md')));
 assert.equal((await call({action:'discovery.prepare',enabled:false,generation:2})).ok,true);
 lost=true;const before=calls;const unknown=await action('remove');assert.equal(unknown.error.code,'CONFIG_UNKNOWN');assert.equal(calls,before+2,'One probe and one action, never replay');s=await state();assert.equal(s.data.configured,false);
 assert.equal((await action('save',{apiKey:key,token})).ok,true);assert.equal(s.data.allowedBoards,0);assert.equal(s.data.localWrites,false);
 assert.equal((await action('policy',{add:[A]})).data.allowedBoards,1);assert.equal((await action('replace',{apiKey:key,token:token+'_ROTATED'})).ok,true);assert.equal(s.data.allowedBoards,0);assert.equal(s.data.localWrites,false);
 // The unchanged 55s transport deadline must still settle a lost mutation,
 // without executing/replaying it or reporting success even one tick early.
 hold=true;let settled=false;const beforeExpiry=calls,pending=action('remove').then(r=>{settled=true;return r;});
 for(let turn=0;!held&&turn<20;turn++)await new Promise(setImmediate);
 assert.equal(held,true);advance(54999);await Promise.resolve();assert.equal(settled,false);
 advance(1);const expired=await pending;
 assert.equal(expired.ok,false);assert.equal(expired.error.code,'CONFIG_UNKNOWN');assert.equal(expired.error.outcome,'unknown');
 assert.equal(calls,beforeExpiry+2,'One probe and one timed-out action, never replay');
 s=await state();assert.equal(s.data.configured,true,'The held action was not executed');
 // The worker independently refuses expired admission before installer effects.
 const journals=path.join(remote,'.customizations/trello-runtime-backups'),beforeJournals=fs.readdirSync(journals);
 await assert.rejects(worker.run({version:1,machine,binding,proof,expected:p.revision},{version:1,kind:'install',remaining:55000,payload:p},sources,{attest:async()=>{advance(55000);return {execution,binding,proof};},installOptions:{bin}}),{code:'RUNTIME_TIMEOUT'});
 assert.deepEqual(fs.readdirSync(journals),beforeJournals);
 assert.equal((await action('remove')).data.configured,false);
 hold=true;held=false;holdKind='install';let installSettled=false;const installCalls=calls,installPending=call({action:'runtime.install'}).then(r=>{installSettled=true;return r;});
 for(let turn=0;!held&&turn<20;turn++)await new Promise(setImmediate);assert.equal(held,true);
 advance(55000);await Promise.resolve();assert.equal(installSettled,false,'Install outlives the unchanged credential allowance');
 advance(254999);await Promise.resolve();assert.equal(installSettled,false,'Rollback/delivery headroom stays available');
 advance(1);const installTimeout=await installPending;assert.equal(installTimeout.error.code,'RUNTIME_TIMEOUT');assert.equal(installTimeout.error.outcome,'unknown');assert.equal(calls,installCalls+2,'One install dispatch, never a timeout replay');
 await assert.rejects(worker.run({version:1,machine,binding,proof,expected:p.revision},{version:1,kind:'owner',remaining:180000,payload:{action:'status'}},sources,{attest:async()=>assert.fail('Long credential request must refuse before attestation')}),{code:'INPUT'});
 console.log('PASS: Core adapter + installed worker install/update, protected owner lifecycle, offline global access, preparation, uncertain-result reconciliation and exact transport/worker deadlines');
}finally{mock.timers.reset();mock.restoreAll();fs.rmSync(root,{recursive:true,force:true});}
