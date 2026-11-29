// Reviewer reproduction: a stale public Trello file changes after preflight.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';
import {deploy} from '../tools/deploy.mjs';import {digest} from '../tools/files.mjs';
import credentials from '../src/plugins/trello/credentials.cjs';
import {planLaunchers,applyLaunchers} from '../tools/trello-launchers.mjs';
import {protectFixtureDirectories} from './support/trello-windows-acl.mjs';
const root=fs.mkdtempSync(path.join(process.env.TRELLO_TEST_ROOT||process.env.RUNNER_TEMP||os.tmpdir(),'trello-stale-output-')),home=path.join(root,'home'),bin=path.join(root,'bin');
const cli='.customizations/runtime/lib/trello/cli.cjs',obsolete='.customizations/runtime/lib/trello/obsolete.cjs',mod='mods/custom-fixture/main.js';
const original='// old owned content',personal=original+'\n// PERSONAL EDIT AFTER PREFLIGHT';
function bundle(dir,version){
 fs.mkdirSync(path.join(dir,'layouts'),{recursive:true});fs.writeFileSync(path.join(dir,'layouts/Custom.json'),'{}');
 const texts={[cli]:'// cli '+version,[mod]:'// app '+version,'layouts/Custom.json':'{}',...(version===1?{[obsolete]:original}:{})};
 fs.writeFileSync(path.join(dir,'bundle.json'),JSON.stringify({version:2,id:'custom',files:Object.fromEntries(Object.entries(texts).map(([rel,text])=>[rel,{text,hash:digest(Buffer.from(text))}]))}));
}
try{
 fs.mkdirSync(bin);const before=path.join(root,'before'),after=path.join(root,'after');bundle(before,1);bundle(after,2);deploy(before,home,{repair:false});
 if(process.platform==='win32'){
  protectFixtureDirectories(root,root,home,bin,path.join(home,'.customizations'));
  const runtime=path.join(home,'.customizations/runtime');for(const file of [runtime,...fs.readdirSync(runtime,{recursive:true}).map(rel=>path.join(runtime,rel))])credentials.security(file,true,fs.statSync(file).isDirectory());
 }
 applyLaunchers(home,planLaunchers(home,bin));
 const rename=fs.renameSync;let injected=false,appWrites=0,result;
 try{
  fs.renameSync=(from,to)=>{const value=rename(from,to);if(String(to)===path.join(home,mod))appWrites++;if(String(to)===path.join(home,cli)&&!injected){injected=true;fs.writeFileSync(path.join(home,obsolete),personal);}return value;};
  result=deploy(after,home,{repair:false,trelloBin:bin});
 }finally{fs.renameSync=rename;}
 assert.equal(injected,true);assert.equal(fs.existsSync(path.join(home,obsolete)),true,'A stale file personally edited after preflight must not be deleted');
 assert.equal(fs.readFileSync(path.join(home,obsolete),'utf8'),personal,'Neither deletion nor compensation may overwrite the personal edit');
 assert.equal(result.trelloCLI.skipped,true);assert.equal(result.trelloCLI.installed,false);assert.equal(result.removed,0);
 assert.equal(fs.readFileSync(path.join(home,cli),'utf8'),'// cli 1','Earlier still-owned optional output is safely restored');
 assert.equal(fs.readFileSync(path.join(home,mod),'utf8'),'// app 2');assert.equal(appWrites,1,'Unrelated application work is not replayed');
 const state=JSON.parse(fs.readFileSync(path.join(home,'.customizations/manifest.json')));assert.equal(state.files[obsolete],digest(Buffer.from(original)),'The personal edit is not adopted as owned output');
 const journal=JSON.parse(fs.readFileSync(path.join(home,'.customizations/backups',result.backup,'rollback.json')));assert.equal(Object.hasOwn(journal.files,obsolete),false,'Generic rollback must not contain a stale snapshot for the preserved personal edit');
 console.log('PASS: stale Trello output edited after preflight survives protected deletion and compensation; optional output is skipped while unrelated update completes once');
}finally{fs.rmSync(root,{recursive:true,force:true});}
