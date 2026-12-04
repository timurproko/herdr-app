// Exact production permission/hash predicate under injected POSIX stat metadata.
// This also runs on Windows; it is not claimed as execution on a Unix host.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';
const home='/fixture/home',bin='/fixture/bin',launcher=bin+'/herdr-trello',record=home+'/.customizations/trello-launchers.json';
let mode=0o755,uid=1000,nlink=1,content='owned shell launcher';
const dirs=new Set(['/','/fixture',home,home+'/.customizations',bin]),extra=new Map();
const fakeFs={existsSync:p=>dirs.has(p)||p===launcher||extra.has(p),lstatSync:p=>{if(!dirs.has(p)&&p!==launcher&&!extra.has(p))throw Object.assign(Error(),{code:'ENOENT'});return {uid:p===launcher?uid:1000,mode:dirs.has(p)?0o40700:0o100000|(p===launcher?mode:extra.get(p).mode),nlink:p===launcher?nlink:1,isSymbolicLink:()=>false,isDirectory:()=>dirs.has(p),isFile:()=>!dirs.has(p)};},readFileSync:p=>{if(p===launcher)return Buffer.from(content);if(extra.has(p))return Buffer.from(extra.get(p).text);throw Object.assign(Error(),{code:'ENOENT'});}};
const modules={'node:fs':{default:fakeFs},'node:path':{default:path.posix},'node:os':{default:{homedir:()=>'/fixture/user'}},'node:child_process':{execFileSync(){assert.fail('No child process expected');}},'node:crypto':{randomBytes(){assert.fail('No write expected');}},'../src/plugins/trello/credentials.cjs':{default:{safePath(){}}},'./files.mjs':{contained:(h,p)=>path.posix.resolve(h,p),digest(){assert.fail('No writer expected');}}};
const context=vm.createContext({process:{platform:'linux',getuid:()=>1000},Buffer,console}),mod=new vm.SourceTextModule(fs.readFileSync(new URL('../tools/trello-launchers.mjs',import.meta.url),'utf8'),{context});
await mod.link(id=>{const values=modules[id];assert.ok(values,id);return new vm.SyntheticModule(Object.keys(values),function(){for(const [k,v]of Object.entries(values))this.setExport(k,v);},{context});});await mod.evaluate();
const encoded=Buffer.from(content).toString('base64'),plan={version:3,home,bin,jobs:['herdr-trello','herdr-trello.cmd','herdr-trello.ps1','herdr-trello.exe'].map(name=>({name,file:bin+'/'+name,before:name==='herdr-trello'?encoded:null,after:name==='herdr-trello'?encoded:null}))};plan.jobs.push({file:record,before:null,after:null});
const check=()=>mod.namespace.verifyLauncherRecovery(home,plan),refuses=()=>assert.throws(check,e=>e.code==='STORE_PERMISSIONS');
for(const allowed of [0o700,0o750,0o755]){mode=allowed;check();}
for(const unsafe of [0o775,0o777,0o757]){mode=unsafe;refuses();}
mode=0o755;uid=1001;refuses();uid=1000;nlink=2;assert.throws(check);nlink=1;
content+=' personal edit';assert.throws(check,e=>e.reason==='launcher');content='owned shell launcher';
extra.set(record,{mode:0o644,text:'{}'});refuses();extra.delete(record);
const scope={root:'/fixture',sharedParents:['/fixture',home,home+'/.customizations']};
for(const name of ['trello-runtime-pending.json','recovery-journal.json']){const file=home+'/.customizations/'+name;extra.set(file,{mode:0o644,text:'{}'});assert.throws(()=>mod.namespace.verifyTrelloOutputs([file],scope),e=>e.code==='STORE_PERMISSIONS');extra.delete(file);}
check();console.log('PASS: owned unchanged POSIX 0755 launcher recovers; writable/foreign/hardlinked/edited launchers and readable recovery records still refuse (injected metadata)');
