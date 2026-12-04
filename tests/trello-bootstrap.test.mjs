// Real public bootstrap/owner/discovery, fake Core identities and isolated homes.
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {createRequire} from 'node:module';import {PassThrough} from 'node:stream';
import {build} from '../tools/build.mjs';
import {protectFixtureDirectories} from './support/trello-windows-acl.mjs';
const require=createRequire(import.meta.url),installer=require('../src/services/private-actions/trello-install.cjs'),bootstrap=require('../src/services/private-actions/trello-bootstrap.cjs');
const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-bootstrap-'));
const machine={name:'pc2',id:'fake-core',session:'test',target:'fixture-host',state:'connected'};
try{
 protectFixtureDirectories(root);
 const {output}=build(),runtime=path.join(root,'runtime');fs.mkdirSync(runtime);for(const dir of ['lib','scripts'])fs.cpSync(path.join(output,dir),path.join(runtime,dir),{recursive:true});fs.writeFileSync(path.join(runtime,'package.json'),'{"type":"module"}\n');
 const p=installer.payload(runtime),expected=Object.fromEntries(Object.entries(p.files).map(([n,v])=>[n,installer.hash(Buffer.from(v,'base64'))]));
 const noteHome=path.join(root,'note-host'),noteUser=path.join(root,'note-user'),noteBin=path.join(root,'note-bin');await installer.install(noteHome,p,{bin:noteBin,envPath:''});fs.writeFileSync(path.join(noteHome,'shared.json'),JSON.stringify({'custom.plugins':{trello:{enabled:true}}}));
 async function noteBoot(enabled,generation,execution=noteHome){
  const input=new PassThrough(),out=new PassThrough();let text='',sent=false;
  out.on('data',chunk=>{text+=chunk;if(!sent&&text.includes('"phase":"ready"')){sent=true;input.write(JSON.stringify({version:1,kind:'owner',payload:{action:'discovery.prepare',enabled,generation}})+'\n');}});
  await bootstrap.main({version:1,machine,expected:p.revision},fs.readFileSync(path.join(runtime,'lib/private-actions/trello-install.cjs'),'utf8'),{input,output:out,getHello:async()=>({core:{id:machine.id},generation:1}),executionHome:()=>({home:execution,user:'fake-user',uid:1000,userHome:noteUser}),checkWindows:()=>{}});
  return text.trim().split('\n').map(JSON.parse).at(-1).result;
 }
 const noteResult=await noteBoot(true,100);assert.equal(noteResult.ok,true,JSON.stringify(noteResult));assert.deepEqual(noteResult.data.launch.pathEntries,[noteBin]);assert.ok(fs.existsSync(path.join(noteUser,'.agents/skills/herdr-trello/SKILL.md')));assert.equal((await noteBoot(false,101)).ok,true);assert.equal((await noteBoot(true,100)).error.code,'STALE');assert.ok(!fs.existsSync(path.join(noteUser,'.claude/skills/herdr-trello/SKILL.md')));
 // An unused disabled plugin must not demand a remote runtime upgrade. Once
 // an owned announcement/journal exists, strict cleanup still cannot be skipped.
 const outdated=path.join(root,'disabled-outdated');await installer.install(outdated,p,{bin:path.join(root,'disabled-bin'),envPath:''});fs.appendFileSync(path.join(outdated,'.customizations/runtime/lib/trello/cli.cjs'),'\n// fake old runtime');
 assert.equal((await noteBoot(false,200,outdated)).ok,true);
 const announcement=path.join(outdated,'.customizations/trello-announcement.json');fs.writeFileSync(announcement,'owned cleanup required');assert.equal((await noteBoot(false,201,outdated)).error.code,'RUNTIME_OUTDATED');assert.equal(fs.readFileSync(announcement,'utf8'),'owned cleanup required');
 // Exercise the production bootstrap with only identity/Core/IO injected, never real SSH.
 const source=fs.readFileSync(new URL('../src/services/private-actions/trello-install.cjs',import.meta.url),'utf8');
 async function boot(kind,identity={core:{id:machine.id},generation:1},remaining){
  const input=new PassThrough(),out=new PassThrough();let text='',ready;
  out.on('data',chunk=>{text+=chunk;for(const line of text.trim().split('\n')){try{const r=JSON.parse(line);if(r.phase==='ready'&&!ready){ready=r;input.write(JSON.stringify({version:1,kind,...(remaining?{remaining}:{}),payload:{action:'status'}})+'\n');}}catch{}}});
  await bootstrap.main({version:1,machine,expected},source,{input,output:out,getHello:async()=>{if(identity==='unavailable')throw Object.assign(Error(),{code:'MACHINE_UNAVAILABLE'});return identity;},executionHome:()=>({home:noteHome,user:'fake-user',uid:1000,userHome:root}),checkWindows:()=>{}});
  return text.trim().split('\n').map(line=>JSON.parse(line));
 }
 for(const [exit,code] of [[31,'MACHINE_ELEVATED'],[32,'MACHINE_IDENTITY'],[33,'MACHINE_IDENTITY']])assert.throws(()=>bootstrap.windowsUser('test',{env:{SystemRoot:'C:/Windows',LOCALAPPDATA:'C:/fake'},execute(){throw Object.assign(Error('hostile'),{status:exit});}}),{code});
 const frames=await boot('probe');assert.equal(frames[0].phase,'ready');assert.equal(frames.at(-1).result.data.runtime,'ready');assert.equal((await boot('probe',{core:{id:'wrong-core'},generation:1}))[0].result.error.code,'MACHINE_CHANGED');assert.equal((await boot('probe','unavailable'))[0].result.error.code,'MACHINE_UNAVAILABLE');
 assert.equal((await boot('owner',undefined,180000)).at(-1).result.error.code,'STALE','SSH credentials cannot receive install time');
 assert.equal((await boot('install',undefined,180000)).at(-1).result.error.code,'RUNTIME_INVALID','Long install admission never invokes a private owner payload');
 {
  const input=new PassThrough(),out=new PassThrough();let text='',sent=false;
  out.on('data',chunk=>{text+=chunk;if(!sent&&text.includes('"phase":"ready"')){sent=true;input.write(JSON.stringify({version:1,kind:'install',remaining:180000,payload:p,installer:'throw Error("UNTRUSTED_SOURCE_SENTINEL")'})+'\n');}});
  await bootstrap.main({version:1,machine,expected,installerHash:installer.hash(Buffer.from(source))},installer.probeSource(),{input,output:out,getHello:async()=>({core:{id:machine.id},generation:1}),executionHome:()=>({home:noteHome,user:'fake-user',uid:1000,userHome:root}),checkWindows:()=>{}});
  assert.equal(JSON.parse(text.trim().split('\n').at(-1)).result.error.code,'RUNTIME_INVALID');assert.ok(!text.includes('UNTRUSTED_SOURCE_SENTINEL'));
 }
 console.log('PASS: real bootstrap/owner discovery, stale generations, disabled-outdated cleanup rules, READY/probe and pre-secret identity/elevation refusal');
}finally{fs.rmSync(root,{recursive:true,force:true});}
