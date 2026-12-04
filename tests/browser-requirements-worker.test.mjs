// Exercise the real packaged CLI/probe and production Settings consumer together.
// Only the native launch/stop boundary is injected; no launch JSON is fabricated.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {build} from '../tools/build.mjs';
import {loadMod} from '../tools/plugin-harness.mjs';
const out=path.resolve(process.env.BROWSER_TEST_OUTPUT??'.artifacts');await fs.mkdir(out,{recursive:true});
const root=await fs.mkdtemp(path.join(out,'requirements-worker-')),output=build().output;
try{
 for(const [mode,status,reason]of [['ready','ready',null],['denied','unavailable','ACCESS_DENIED'],['uncertain','unavailable','PROFILE_BUSY']]){
  const home=path.join(root,mode),runtime=path.join(home,'.customizations/runtime/lib');
  await fs.cp(path.join(output,'lib'),runtime,{recursive:true});
  const profile=path.join(home,'data/browser/profile');await fs.mkdir(profile,{recursive:true});
  const marker=path.join(profile,'saved-site-data'),bookmarks=path.join(home,'data/browser/bookmarks.json');
  await fs.writeFile(marker,'untouched site data');await fs.writeFile(bookmarks,'untouched bookmarks');
  const traceFile=path.join(home,'launch-trace.json'),preload=path.join(home,'native-launch-boundary.cjs');
  await fs.writeFile(preload,`const fs=require('node:fs');const path=require('node:path');const launch=require(${JSON.stringify(path.join(runtime,'browser/launch.cjs'))});
launch.boot=async(_exe,args)=>{const profile=args.find(arg=>arg.startsWith('--user-data-dir=')).slice('--user-data-dir='.length),trace={profile,stops:0};fs.writeFileSync(${JSON.stringify(traceFile)},JSON.stringify(trace));if(${JSON.stringify(mode)}==='denied')throw Object.assign(Error('injected native permission refusal'),{code:'EACCES'});return {stop:async()=>{trace.stops++;fs.writeFileSync(${JSON.stringify(traceFile)},JSON.stringify(trace));return ${JSON.stringify(mode)}!=='uncertain';}};};`);
  let produced;
  const api=await loadMod({mod:'custom-settings',host:{appHome:()=>home,exec:async(command,args,options)=>{
   assert.equal(command,'node');assert.equal(args[1],'check');assert.equal(args[2],home);assert.equal(options.on,null);assert.equal(options.timeout,20000);
   const env={...process.env,HERDR_BROWSER:process.execPath};delete env.NODE_OPTIONS;
   const child=spawnSync(process.execPath,['--require',preload,...args],{env,encoding:'utf8',timeout:15000});
   assert.equal(child.status,0,child.stderr);produced=JSON.parse(child.stdout);return {code:child.status,stdout:child.stdout,stderr:child.stderr};
  }},entry:"export {default as plugin} from './plugins/browser/plugin.js';"});
  const result=await api.plugin.prerequisites.find(row=>row.id==='browser').check({isCurrent:()=>true});
  assert.equal(produced.launch.status,status);assert.equal(produced.launch.reasonCode,reason);
  assert.equal(result.status,status==='ready'?'ready':'error');assert.notEqual(result.statusLabel,'Not checked','The bundled producer supplies launch evidence rather than a permanent legacy fallback');
  assert.equal(result.profile.keep,true,'Probe status does not hide retention metadata');
  const trace=JSON.parse(await fs.readFile(traceFile,'utf8'));
  assert.ok(path.relative(path.join(home,'data/browser/probes'),trace.profile).startsWith('check-'));assert.notEqual(trace.profile,profile);
  assert.equal(trace.stops,mode==='denied'?0:1,'Only confirmed stop evidence can produce Ready');
  if(mode==='uncertain')assert.ok((await fs.stat(trace.profile)).isDirectory(),'Uncertain cleanup preserves the probe directory');
  else await assert.rejects(fs.stat(trace.profile),{code:'ENOENT'});
  assert.equal(await fs.readFile(marker,'utf8'),'untouched site data');assert.equal(await fs.readFile(bookmarks,'utf8'),'untouched bookmarks');
 }
}finally{await fs.rm(root,{recursive:true,force:true});}
console.log('PASS real bundled check/probe -> Requirements Ready or Unavailable, confirmed-stop gating and saved profile/bookmark preservation');
