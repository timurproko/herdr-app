// Customization deployment only. Never builds/replaces Herdr or edits core documents.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import cp from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {digest,read,put,json,contained,safeRelative} from './files.mjs';
import {planLaunchers,applyLaunchers,acquireLauncherLock,prepareTrello,writeTrelloOutput,removeTrelloOutput,homeOutputScope,removalLaunchers,defaultTrelloBin} from './trello-launchers.mjs';
// Resolve the current implementation, not the older worker a rollback restores.
export function reconcilePalette(home){
  const directory=path.dirname(fileURLToPath(import.meta.url)),development=path.join(directory,'runtime/palette-policy.mjs');
  const worker=fs.existsSync(development)?development:path.join(directory,'palette-policy.mjs');
  return JSON.parse(cp.execFileSync(process.execPath,[worker,'reconcile',home],{encoding:'utf8',timeout:15000,windowsHide:true}));
}
// The running App's own mount-time repair runs the same worker under
// startup-frames.lock, and a killed worker leaves a stale lock that the next
// run clears before exiting busy (75). Both are transient: wait for the lock
// within a bounded time instead of failing the whole install.
export const STARTUP_FRAMES_BUSY=75;
// Prefer a worker's typed {error|reason} line, then a thrown Error line, then
// the first plain line; never the child command line Node puts in message.
export function stepFailure(error){
  if(error?.code==='ETIMEDOUT'||error?.signal==='SIGTERM')return 'timed out';
  const lines=[error?.stderr,error?.stdout].map(text=>String(text??'').trim()).filter(Boolean).flatMap(text=>text.split(/\r?\n/)).map(line=>line.trim()).filter(line=>line&&!/^at\s/.test(line)&&!/^\^+$/.test(line)&&!/^Node\.js v\d/.test(line));
  for(const line of lines){if(!line.startsWith('{'))continue;try{const value=JSON.parse(line),detail=value?.error??value?.reason??value?.deploymentFailure?.reason;if(typeof detail==='string'&&detail.trim())return detail.trim();}catch{}}
  const thrown=lines.find(line=>/^(?:[A-Z]\w*)?Error(?: \[\w+\])?: /.test(line));
  if(thrown)return thrown.replace(/^(?:[A-Z]\w*)?Error(?: \[\w+\])?: /,'');
  if(lines[0])return lines[0];
  return typeof error?.status==='number'?`exited with code ${error.status}`:String(error?.message||error||'failed').split(/\r?\n/)[0];
}
// child_process sync errors carry status/signal and captured output; spawnargs
// is absent on execFileSync failures, so identify the step from Node's message.
export const childFailure=error=>Boolean(error)&&(typeof error.status==='number'||typeof error.signal==='string'||error.code==='ETIMEDOUT')&&('stderr' in error||'stdout' in error);
export function stepName(error){
  const args=Array.isArray(error?.spawnargs)?error.spawnargs:String(error?.message??'').split(/\r?\n/)[0].replace(/^Command failed:\s*/,'').split(/\s+/);
  const script=args.map(arg=>path.basename(arg)).find(arg=>/\.[cm]?js$/.test(arg));
  return script??'child step';
}
export const installFailure=error=>childFailure(error)?`${stepName(error)} failed: ${stepFailure(error)}`:String(error?.message??error);
const pause=ms=>Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms);
export function runStartupFrames(worker,home,{budget=45000,interval=500,exec=cp.execFileSync,now=Date.now,sleep=pause}={}){
  const deadline=now()+budget;
  for(let attempt=1;;attempt++){
    let output;
    try{output=exec(process.execPath,[worker,home],{encoding:'utf8',timeout:30000,windowsHide:true});}
    catch(error){
      if(error?.status===STARTUP_FRAMES_BUSY&&now()+interval<deadline){sleep(interval);continue;}
      if(error?.status===STARTUP_FRAMES_BUSY)throw Error(`Native patch refresh stayed busy for ${Math.round(budget/1000)}s after ${attempt} attempts: another startup repair holds .customizations/startup-frames.lock`);
      throw Error(`Native patch refresh failed: ${stepFailure(error)}`);
    }
    try{return JSON.parse(output);}catch{throw Error('Native patch refresh returned unreadable output');}
  }
}
export const defaultHome=()=>process.env.HERDR_APP_HOME||path.join(os.homedir(),'.config/herdr-app');
export const shellPaths=['bash-cwd-loader.sh','bash-cwd.sh','powershell-cwd.ps1','revision'].map(name=>`.customizations/runtime/shell/${name}`);
export const shellRevisionPath=shellPaths.at(-1);
export function allowedPath(rel) {
  safeRelative(rel);
  // One reviewed source-built launcher, not a general executable deployment grant.
  if(rel==='.customizations/runtime/lib/browser/desktop-launcher.exe')return rel;
  if(rel.startsWith('.customizations/runtime/shell/')) {
    if(!shellPaths.includes(rel))throw Error(`Unowned deployment path: ${rel}`);
    return rel;
  }
  if(!/^(?:mods\/custom-[a-z-]+\/(?:[a-zA-Z0-9_.-]+\/)*[a-zA-Z0-9_.-]+\.(?:js|cjs|json|svg|txt)|layouts\/(?:Custom\.json|custom\.svg)|themes\/Custom\.json|\.customizations\/runtime\/(?:[a-zA-Z0-9_.-]+\/)*[a-zA-Z0-9_.-]+\.(?:js|mjs|cjs|json|svg|txt))$/.test(rel))throw Error(`Unowned deployment path: ${rel}`);
  return rel;
}
import {layoutOverrides,projectLayout} from './layout-preferences.mjs';
export {layoutOverrides,projectLayout} from './layout-preferences.mjs';
function bundleAt(root) {const manifest=json(path.join(root,'bundle.json'));if(manifest?.version!==2||manifest.id!=='custom'||!manifest.files)throw Error('Build the customization package first.');for(const rel of Object.keys(manifest.files))allowedPath(rel);return manifest;}
export function app(args,home=defaultHome()) {
  const executable=process.env.HERDR_APP_BIN||path.join(process.env.LOCALAPPDATA??'', 'Programs/herdr-app/herdr-app.exe');
  // Native checks can spawn read-only git/core children which inherit stdout.
  // Do not wait on a captured pipe after the checker itself has already exited.
  const output=cp.execFileSync(executable,args,{encoding:'utf8',timeout:30000,windowsHide:true,stdio:args[0]==='check'?['ignore','inherit','inherit']:'pipe',env:{...process.env,HERDR_APP_HOME:home}});
  return (output??'').trim();
}
function withLock(home,fn) {
  const owner=contained(home,'.customizations');fs.mkdirSync(owner,{recursive:true});const file=path.join(owner,'deploy.lock');let fd;
  try{fd=fs.openSync(file,'wx');fs.writeFileSync(fd,String(process.pid));}catch(e){throw Error(`Deployment lock exists or cannot be created (${file}); verify no deployment is running before clearing it.`);}
  try{return fn();}finally{fs.closeSync(fd);fs.unlinkSync(file);}
}
export const TRELLO_SKIPPED='Trello skipped. Check its storage ownership and permissions locally.';
export const trelloPayload=rel=>/^\.customizations\/runtime\/(?:lib\/trello\/|lib\/private-actions\/trello[^/]*\.cjs$|scripts\/trello-launchers\.mjs$)/.test(rel);
function preflightTrello(home,bin,paths,migrate=false) {
  // Metadata only, before launcher planning can read any refused output.
  if(fs.existsSync(path.join(bin,'.herdr-trello.lock')))throw Object.assign(Error('Trello installer is busy.'),{code:'EEXIST'});
  prepareTrello(home,bin,paths.map(rel=>path.join(home,rel)),[],{migrate});
}
export function deploy(root,home=defaultHome(),{adopt={},repair=true,sources=null,shellOnly=false,trelloBin=null}={}) {
  return withLock(home,()=>{
    const bundle=bundleAt(root),owner=contained(home,'.customizations'),stateFile=path.join(owner,'manifest.json');
    const old=json(stateFile);if(old&&(old.version!==2||old.id!=='custom'))throw Error('Unrecognized deployment ownership record.');
    for(const rel of Object.keys(old?.files??{}))allowedPath(rel);
    const partial=sources!==null,retained=partial||shellOnly;
    // The CLI opts into user-bin installation; library fixtures inject a disposable bin.
    let launchers=null,launcherLock=null,trelloSkipped=false,deploymentResult;
    if(!partial&&!shellOnly&&trelloBin!==null&&bundle.files['.customizations/runtime/lib/trello/cli.cjs']) {
      try {
        const paths=[...new Set([...Object.keys(bundle.files),...Object.keys(old?.files??{})].filter(trelloPayload))];
        preflightTrello(home,trelloBin,paths);
        launchers=planLaunchers(home,trelloBin);
        for(const rel of paths){const file=path.join(home,rel),actual=fs.existsSync(file)?digest(fs.readFileSync(file)):null;
          if(actual!==null&&actual!==old?.files?.[rel]&&actual!==adopt[rel]&&actual!==bundle.files[rel]?.hash)throw Error('Trello output ownership conflict.');}
        preflightTrello(home,trelloBin,paths,true);
        launcherLock=acquireLauncherLock(home,launchers);
      }catch {trelloSkipped=true;launchers=null;}
    }
    try {
    if(shellOnly&&partial)throw Error('Shell-only deployment does not accept source selectors.');
    if(partial && (!old || !Array.isArray(sources) || !sources.length))throw Error('Source-scoped deployment needs an existing owned installation and nonempty source selectors.');
    for(const source of sources??[]) {
      if(typeof source!=='string' || !/^(src|tools)\//.test(source))throw Error('Invalid deployment source selector.');
      safeRelative(source.replace(/\/$/,''));
      if(!Object.values(bundle.files).some(entry=>source.endsWith('/')?entry.source?.startsWith(source):entry.source===source))throw Error(`No packaged source matches: ${source}`);
    }
    let selected=Object.entries(bundle.files).filter(([,entry])=>!partial || sources.some(source=>source.endsWith('/')?entry.source?.startsWith(source):entry.source===source));
    // A revision describes the whole shell package, even for source-scoped updates.
    if(partial && selected.some(([rel])=>shellPaths.includes(rel)))selected=[...selected.filter(([rel])=>!shellPaths.includes(rel)),...shellPaths.map(rel=>{
      if(!bundle.files[rel])throw Error(`Missing shell package file: ${rel}`);
      return [rel,bundle.files[rel]];
    })];
    if(shellOnly)selected=shellPaths.map(rel=>{
      if(!bundle.files[rel])throw Error(`Missing shell package file: ${rel}`);
      return [rel,bundle.files[rel]];
    });
    if(partial && selected.some(([rel])=>!rel.startsWith('mods/')&&!rel.startsWith('.customizations/runtime/')))throw Error('Source-scoped deployment preserves layouts/themes; use a full deployment to change them.');
    const prefsFile=contained(home,'.customizations/layout-preferences.json');
    // Shell mode journals bytes only: do not parse, normalize a BOM or project them.
    const prefsRaw=shellOnly?(fs.existsSync(prefsFile)?fs.readFileSync(prefsFile,'utf8'):null):read(prefsFile);
    const prefs=shellOnly||prefsRaw===null?{version:1,overrides:{}}:JSON.parse(prefsRaw);
    if(prefs.version!==1||!prefs.overrides||Array.isArray(prefs.overrides))throw Error('Unsupported layout preferences.');
    const layoutFile='layouts/Custom.json',base=retained?old?.layoutBase:JSON.parse(read(path.join(root,layoutFile))),currentRaw=retained?null:read(contained(home,layoutFile));
    let overrides={...prefs.overrides};
    if(!retained && currentRaw!==null&&old?.layoutBase)overrides={...layoutOverrides(old.layoutBase,JSON.parse(currentRaw)),...overrides};
    if(trelloSkipped)selected=selected.filter(([rel])=>!trelloPayload(rel));
    const layout=retained?null:projectLayout(base,overrides),jobs=[],files=retained?{...old?.files}:trelloSkipped?Object.fromEntries(Object.entries(old?.files??{}).filter(([rel])=>trelloPayload(rel))):{};
    for(const [rel,entry]of selected) {
      const file=contained(home,rel),current=fs.existsSync(file)?fs.readFileSync(file):null;
      let bytes=entry.text!==undefined?Buffer.from(entry.text):fs.readFileSync(contained(root,entry.from??rel));
      if(digest(bytes)!==entry.hash)throw Error(`Build output changed: ${rel}`);
      if(rel===layoutFile)bytes=Buffer.from(JSON.stringify(layout,null,2)+'\n');
      const actual=digest(current),next=digest(bytes);
      const owned=old?.files?.[rel]===actual||adopt[rel]===actual;
      if(current!==null&&actual!==next&&!owned&&!(rel===layoutFile&&old?.layoutBase))throw Error(`Personal file conflict: ${rel}; nothing deployed.`);
      files[rel]=next;jobs.push({rel,file,current,bytes,before:actual});
    }
    // Preflight conflicts before payload writes; final reconciliation derives
    // policy from the resulting installed payload, never a key rollback snapshot.
    const paletteWorker=path.join(root,'scripts/palette-policy.mjs');
    if(!shellOnly&&files['mods/custom-palette/main.js']&&fs.existsSync(paletteWorker))
      cp.execFileSync(process.execPath,[paletteWorker,'preflight',home],{encoding:'utf8',timeout:15000,windowsHide:true});
    const stale=Object.entries(old?.files??{}).filter(([rel])=>!Object.hasOwn(files,rel)).map(([rel,hash])=>{const file=contained(home,rel);return {rel,file,hash,current:fs.existsSync(file)?fs.readFileSync(file):null};});
    for(const item of stale)if(fs.existsSync(item.file)&&digest(fs.readFileSync(item.file))!==item.hash)throw Error(`Modified obsolete file: ${item.rel}; nothing deployed.`);
    const changed=jobs.filter(j=>j.before!==digest(j.bytes));
    const touchedMods=new Set(changed.map(j=>j.rel.match(/^(mods\/[^/]+)\//)?.[1]).filter(Boolean));
    // A dependency-only partial update still needs its native mod reloaded. Keep
    // the installed entrypoint's exact owned bytes, not this branch's version.
    // Preflight every such reload before performing any writes.
    if(partial)for(const mod of touchedMods) {
      const rel=`${mod}/main.js`;
      if(jobs.some(j=>j.rel===rel))continue;
      const file=contained(home,rel),bytes=fs.existsSync(file)?fs.readFileSync(file):null,before=digest(bytes);
      if(bytes===null || old.files[rel]!==before)throw Error(`Personal entrypoint conflict: ${rel}; nothing deployed.`);
      jobs.push({rel,file,current:bytes,bytes,before});
    }
    // Skipped Trello entries must keep their normal manifest order, so a later
    // no-op/full update does not invalidate an otherwise exact rollback receipt.
    if(!retained){const ordered=Object.keys(bundle.files).filter(rel=>Object.hasOwn(files,rel));ordered.push(...Object.keys(files).filter(rel=>!Object.hasOwn(bundle.files,rel)));const hashes=ordered.map(rel=>[rel,files[rel]]);for(const rel of Object.keys(files))delete files[rel];Object.assign(files,Object.fromEntries(hashes));}
    const manifestText=()=>JSON.stringify(shellOnly?{...(old??{version:2,id:'custom',supportedHerdr:bundle.supportedHerdr}),files}:{version:2,id:'custom',supportedHerdr:bundle.supportedHerdr,files,layoutBase:base},null,2)+'\n';
    let nextManifest=manifestText();
    const nextPrefs=retained?prefsRaw:JSON.stringify({version:1,overrides},null,2)+'\n';
    const commit=applyTrello=>{
    let backup=null,transaction=null;
    const saveJournal=()=>{
      if(!transaction){transaction=path.join(owner,'backups',`${Date.now()}-${process.pid}`);fs.mkdirSync(transaction,{recursive:true});backup=path.basename(transaction);}
      // Public payload originals only; private records are never deployment data.
      const rollback={version:1,files:{},after:{},manifest:read(stateFile),preferences:prefsRaw,afterManifest:digest(nextManifest),afterPreferences:digest(nextPrefs),...(shellOnly?{scope:'shell',afterState:nextManifest}:{}),...(launchers?.changed?{trelloLaunchers:launchers}:{})};
      for(const j of [...changed,...stale]){rollback.files[j.rel]=j.current===null?null:j.current.toString('base64');rollback.after[j.rel]=files[j.rel]??null;}
      put(path.join(transaction,'rollback.json'),JSON.stringify(rollback,null,2)+'\n');
    };
    if(changed.length||stale.length||launchers?.changed)saveJournal();
    // Finish the fallible optional transaction before any generic payload work.
    // Never replay the application install after a late Trello refusal.
    if(launchers){
      const written=[],scope=homeOutputScope(home);let launcherAttempted=false;
      try{
        for(const j of changed.filter(j=>trelloPayload(j.rel))){written.push(j);writeTrelloOutput(j.file,j.bytes,j.before,()=>{},scope);}
        for(const j of stale.filter(j=>trelloPayload(j.rel))){if(removeTrelloOutput(j.file,scope,j.hash))written.push({...j,before:j.hash,bytes:null});}
        if(launchers.changed){launcherAttempted=true;applyTrello();}
      }catch{
        // Restore only our own published bytes through the same safe guards.
        // An externally changed/refused target is never forced or taken over.
        let uncertain=false;
        if(launcherAttempted)try{launcherLock.rollback();}catch{uncertain=true;}
        for(const j of written.reverse())try{
          const current=fs.existsSync(j.file)?fs.readFileSync(j.file):null;
          if(digest(current)===j.before)continue;
          if(digest(current)!==digest(j.bytes)){uncertain=true;continue;}
          if(j.current===null)removeTrelloOutput(j.file,scope,digest(current));else writeTrelloOutput(j.file,j.current,digest(current),()=>{},scope);
        }catch{uncertain=true;}
        for(let i=jobs.length-1;i>=0;i--)if(trelloPayload(jobs[i].rel))jobs.splice(i,1);
        for(const rel of Object.keys(files))if(trelloPayload(rel))delete files[rel];
        for(const [rel,hash]of Object.entries(old?.files??{}))if(trelloPayload(rel))files[rel]=hash;
        for(let i=changed.length-1;i>=0;i--)if(trelloPayload(changed[i].rel))changed.splice(i,1);
        for(let i=stale.length-1;i>=0;i--)if(trelloPayload(stale[i].rel))stale.splice(i,1);
        if(uncertain&&transaction)put(path.join(transaction,'trello-outcome-unknown.json'),read(path.join(transaction,'rollback.json')));
        trelloSkipped=uncertain?'unknown':true;launchers=null;nextManifest=manifestText();
        if(transaction)saveJournal();
      }
    }
    // All conflicts checked first. Dependencies precede entrypoints; unchanged installs are quiet.
    const rank=j=>j.rel===shellRevisionPath?4:j.rel.startsWith('themes/')?0:j.rel.startsWith('layouts/')?3:j.rel.endsWith('/main.js')?2:1;
    const order=[...jobs].sort((a,b)=>rank(a)-rank(b));
    for(const j of order){if(launchers&&trelloPayload(j.rel))continue;if(j.before!==digest(j.bytes))put(j.file,j.bytes,j.before);else if(j.rel.endsWith('/main.js')&&touchedMods.has(path.posix.dirname(j.rel))) {if(digest(fs.readFileSync(j.file))!==j.before)throw Error(`Concurrent edit: ${j.rel}`);fs.writeFileSync(j.file,j.bytes);}}
    for(const j of stale){if(launchers&&trelloPayload(j.rel))continue;if(fs.existsSync(j.file)){if(digest(fs.readFileSync(j.file))!==j.hash)throw Error(`Concurrent obsolete edit: ${j.rel}`);fs.unlinkSync(j.file);}}
    if(!retained)put(prefsFile,nextPrefs,digest(prefsRaw));
    put(stateFile,nextManifest);
    const palette=shellOnly?null:reconcilePalette(home);
    // Native compatibility patches are not regular payload. Refresh only existing opt-ins.
    let patches=null;
    if(!shellOnly&&(repair||palette?.nativeRefreshRequired)){const worker=path.join(owner,'runtime/scripts/startup-frames.mjs');if(fs.existsSync(worker))patches=runStartupFrames(worker,home);}
    return {changed:changed.length,removed:stale.length,patches,palette,backup,...(trelloSkipped?{trelloCLI:{installed:false,skipped:true,message:TRELLO_SKIPPED,...(trelloSkipped==='unknown'?{outcome:'unknown'}:{})}}:launchers?{trelloCLI:{installed:true,bin:launchers.bin}}:{}),...(retained?{...(shellOnly?{scope:'shell'}:{sources}),preserved:Object.keys(old?.files??{}).filter(rel=>!selected.some(([target])=>target===rel)).length}:{})};
    };
    // Acquire even when launcher bytes are unchanged: runtime/mod upgrades and
    // ownership publication still belong to the same user-bin transaction.
    deploymentResult=commit(launcherLock?.apply);return deploymentResult;
    }finally{
      try{launcherLock?.release();}catch{if(deploymentResult)deploymentResult.trelloCLI={installed:false,skipped:true,outcome:'unknown',message:TRELLO_SKIPPED};}
    }
  });
}
export function doctor(home=defaultHome()) {
  const state=json(contained(home,'.customizations/manifest.json'));if(state?.version!==2)throw Error('No Custom deployment found.');
  const issues=[];
  try{removalLaunchers(home);}catch{issues.push('Trello launcher ownership or bytes changed; inspect before updating or removing.');}
  for(const [rel,hash]of Object.entries(state.files)){allowedPath(rel);const file=contained(home,rel);if(!fs.existsSync(file))issues.push(`Missing: ${rel}`);else if(digest(fs.readFileSync(file))!==hash){if(rel==='layouts/Custom.json'){try{layoutOverrides(state.layoutBase,JSON.parse(read(file)));}catch(e){issues.push(e.message);}}else issues.push(`Modified: ${rel}`);}}
  const prefs=json(contained(home,'.customizations/layout-preferences.json'));if(prefs)try{projectLayout(state.layoutBase,prefs.overrides);}catch(e){issues.push(e.message);}
  let version=null;try{version=app(['--version'],home).replace(/^herdr-app\s+/,'');}catch{}
  const registry=json(path.join(home,'.customizations/runtime/frame-patches/registry.json'));
  const patches=[],advisories=[];
  for(const patch of registry?.patches??[]) {
    const record=json(path.join(home,`.customizations/frame-${patch.id}.json`));if(!record)continue;
    try {
      const worker=path.join(home,'.customizations/runtime/scripts/frame-patch.mjs');
      const inspection=JSON.parse(cp.execFileSync(process.execPath,[worker,'inspect',patch.id,home],{encoding:'utf8',timeout:30000,windowsHide:true}));
      patches.push({id:patch.id,...inspection});
      if(inspection.status==='skipped')advisories.push(inspection.advisory);
      else if(!inspection.active)issues.push(`Compatibility patch ${patch.id} reset/modified; reviewed repair required.`);
    }catch(error){issues.push(`Compatibility patch ${patch.id}: ${error.stderr?.toString().trim()||error.message}`);}
  }
  let palette=null;
  const paletteWorker=path.join(home,'.customizations/runtime/scripts/palette-policy.mjs');
  if(state.files['mods/custom-palette/main.js']&&fs.existsSync(paletteWorker))try{
    const plan=JSON.parse(cp.execFileSync(process.execPath,[paletteWorker,'preflight',home],{encoding:'utf8',timeout:15000,windowsHide:true}));
    palette={status:plan.status??'awaiting-native-keys',configured:plan.status==='already-current'&&!plan.changed};
    if(plan.deferred)advisories.push('Custom palette awaits host initialization or native keys at desktop startup.');
    else if(!palette.configured)issues.push('Custom palette binding/intent needs guarded repair.');
  }catch{issues.push('Custom palette binding policy conflict; inspect the visible repair warning.');}
  return {ok:issues.length===0,version,reviewedVersion:state.supportedHerdr?.includes(version)??false,issues,advisories,patches,palette,ownedFiles:Object.keys(state.files).length};
}
export function nativeCheck(home=defaultHome()) {
  const state=json(contained(home,'.customizations/manifest.json'));if(!state)throw Error('No Custom deployment.');
  const mods=Object.keys(state.files).filter(p=>/^mods\/custom-[^/]+\/main\.js$/.test(p));
  for(const rel of mods)app(['check',path.dirname(contained(home,rel))],home);
  return {checked:mods.length};
}
export function remove(home=defaultHome()) {
  return withLock(home,()=>{
    const status=JSON.parse(app(['status'],home));if(status.layout==='Custom')throw Error('Switch to Herdr/main before removing Custom. Terminals need not stop.');
    const state=json(contained(home,'.customizations/manifest.json'));if(!state)throw Error('No owned installation.');
    const files=Object.entries(state.files).map(([rel,hash])=>{allowedPath(rel);return{rel,hash,file:contained(home,rel)};});
    // Keep all personal modifications, including projected layout preferences.
    const changed=files.filter(j=>fs.existsSync(j.file)&&digest(fs.readFileSync(j.file))!==j.hash);
    if(changed.some(j=>j.rel!=='layouts/Custom.json'))throw Error('Modified owned files; removal refused. Run doctor.');
    const trello=removalLaunchers(home);
    const runtime=path.join(home,'.customizations/runtime');
    const registry=json(path.join(runtime,'frame-patches/registry.json'));
    const paletteWorker=path.join(runtime,'scripts/palette-policy.mjs');
    if(fs.existsSync(paletteWorker))cp.execFileSync(process.execPath,[paletteWorker,'remove-plan',home],{encoding:'utf8',timeout:15000,windowsHide:true});
    if(fs.existsSync(path.join(home,'.customizations/terminal-input.json'))) cp.execFileSync(process.execPath,[path.join(runtime,'scripts/terminal-input.mjs'),'restore',home],{encoding:'utf8',timeout:30000});
    for(const patch of registry?.patches??[])if(fs.existsSync(path.join(home,`.customizations/frame-${patch.id}.json`)))cp.execFileSync(process.execPath,[path.join(runtime,'scripts/frame-patch.mjs'),'restore',patch.id,home],{encoding:'utf8',timeout:30000});
    if(fs.existsSync(paletteWorker))cp.execFileSync(process.execPath,[paletteWorker,'remove',home],{encoding:'utf8',timeout:15000,windowsHide:true});
    if(trello)applyLaunchers(home,trello,true);
    for(const j of files)if(fs.existsSync(j.file)&&digest(fs.readFileSync(j.file))===j.hash)fs.unlinkSync(j.file);
    fs.unlinkSync(path.join(home,'.customizations/manifest.json'));
    reconcilePalette(home);
    return {removed:files.length-changed.length,preserved:changed.map(j=>j.rel)};
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href) {
 try {
  const [action='doctor',...args]=process.argv.slice(2),root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../dist');
  let home=defaultHome(),hasHome=false;const sources=[];
  for(let i=0;i<args.length;i++) {
    if(action==='deploy' && args[i]==='--source' && args[i+1] && !args[i+1].startsWith('--'))sources.push(args[++i]);
    else if(!args[i].startsWith('--') && !hasHome){home=args[i];hasHome=true;}
    else throw Error('Use deploy [home] [--source <canonical-source-or-directory/> ...].');
  }
  let result;
  if(action==='deploy')result=deploy(root,home,{sources:sources.length?sources:null,trelloBin:defaultTrelloBin()});
  else if(action==='deploy-shell')result=deploy(root,home,{shellOnly:true});
  else if(action==='doctor')result=doctor(home);
  else if(action==='check')result=nativeCheck(home);
  else if(action==='enable')result=app(['do','layout.switch','--name','Custom'],home);
  else if(action==='disable')result=app(['do','layout.switch','--name','main'],home);
  else if(action==='remove')result=remove(home);
  else throw Error('Use deploy, deploy-shell, doctor, check, enable, disable or remove.');
  console.log(typeof result==='string'?result:JSON.stringify(result,null,2));if(result?.ok===false||result?.patches?.ok===false)process.exitCode=1;
 }catch(e){console.error(JSON.stringify({deploymentFailure:{stage:'install',reason:installFailure(e)}}));process.exitCode=1;}
}
