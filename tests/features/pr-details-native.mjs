// Opt-in, disposable native preview of the pull request details dialog.
// A fresh Herdr home runs a fixture copy of custom-changes whose exec is the
// fake GitHub layer (tests/fixtures/pr-details/fake-github.js): no credentials,
// no gh, no network and no real merge. It never touches the person's Herdr.
//   node tests/features/pr-details-native.mjs --run --output .artifacts/pr-details [--live]
// --live opens the isolated window without scripted shots (merging simulated) and
// keeps running until that window closes; only then are its core and fixture mod removed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {build,project} from '../../tools/build.mjs';
import {deploy} from '../../tools/deploy.mjs';
import {temporaryMod} from '../../tools/temporary-mod.mjs';
import {PULLS} from '../fixtures/pr-details/fake-github.js';
assert.ok(process.platform==='win32'&&process.argv.includes('--run'),'Explicit Windows --run required');
const arg=(key,fallback)=>{const at=process.argv.indexOf(key);return at<0?fallback:process.argv[at+1];};
const live=process.argv.includes('--live'),output=path.resolve(arg('--output','.artifacts/pr-details'));
assert.ok(!path.relative(project,output).startsWith('..')?path.relative(project,output).startsWith('.artifacts'):true,'Output stays in ignored .artifacts or outside the checkout');
const appBin=path.resolve(process.env.HERDR_APP_BIN??path.join(process.env.LOCALAPPDATA,'Programs/herdr-app/herdr-app.exe'));
const coreBin=path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const version=execFileSync(appBin,['--version'],{encoding:'utf8'}).trim();
fs.mkdirSync(output,{recursive:true});
// The isolated home sits under a short ignored folder: its socket path must stay under 104 bytes.
const runs=path.join(project,'.artifacts','p');fs.mkdirSync(runs,{recursive:true});
const root=fs.mkdtempSync(path.join(runs,'r')),home=path.join(root,'h'),control=path.join(root,'c.txt'),shots=path.join(output,'shots');
assert.ok(Buffer.byteLength(path.join(home,'herdr-app.sock'))<104,'Socket path fits');
const appId=`herdr-disposable-pr-details-${process.pid}`;
const env={...process.env,HERDR_APP_HOME:home,USERPROFILE:home,HOME:home,LOCALAPPDATA:path.join(root,'l'),APPDATA:path.join(root,'a'),XDG_STATE_HOME:path.join(root,'s'),XDG_CONFIG_HOME:path.join(root,'g'),HERDR_APP_ID:appId,HERDR_RELEASES_URL:'http://127.0.0.1:1',HC_SESSION:`pr-details-${Date.now()}`};
for(const k of Object.keys(env))if(k.startsWith('HC_')&&k!=='HC_SESSION'||k.startsWith('CREW_')||['GH_TOKEN','GITHUB_TOKEN','NODE_OPTIONS'].includes(k))delete env[k];
for(const dir of [home,env.LOCALAPPDATA,env.APPDATA,shots])fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(control,'idle');
const put=(rel,value)=>{const file=path.join(home,rel);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof value==='string'?value:JSON.stringify(value,null,2));};
deploy(build().output,home,{repair:false});
put('settings.json',{core:coreBin,telemetry:false,zoom:1});
put('update-notes.json',{last_run:version.split(' ').pop(),presented:[version.split(' ').pop()]});
put('shared.json',{layout:'PrDetailsPreview','frame.welcomed':'skipped','custom.plugins':{git:{enabled:true},files:{enabled:false},usage:{enabled:false},crew:{enabled:false}}});
const MOD='custom-prd-fixture';
put('layouts/PrDetailsPreview.json',{id:'root',type:'row',theme:'Custom',titlebar:'system',children:[{id:'body',type:'block',content:{mod:MOD}}]});
const dispose=temporaryMod(home,MOD);
try {
const base=path.join(home,'mods',MOD);
fs.cpSync(path.join(home,'mods/custom-changes'),base,{recursive:true});
fs.renameSync(path.join(base,'main.js'),path.join(base,'changes-view.js'));
fs.renameSync(path.join(base,'host.js'),path.join(base,'native-host.js'));
fs.copyFileSync(path.join(project,'tests/fixtures/pr-details/fake-github.js'),path.join(base,'fake-github.js'));
put(`mods/${MOD}/mod.json`,{place:'none'});
put(`mods/${MOD}/fixture.js`,`export const MOD=${JSON.stringify(MOD)};export const control=${JSON.stringify(control)};
export const place={cwd:'/fixture/sample-app',on:null,terminal:'fixture',space:'fixture',tab:'fixture',app:null};
import {createFakeGitHub} from './fake-github.js';
// Copies of a mod share the realm, not module instances: one fake per window via globalThis.
export const github=globalThis[Symbol.for('fixture.prd.github')]??=createFakeGitHub();`);
put(`mods/${MOD}/host.js`,`export * from './native-host.js';
import {github} from './fixture.js';
export const exec=(command,args,options)=>github.exec(command,args,options);
export const hc=()=>{throw Error('No core control in the preview');};
export const run=()=>{throw Error('No app commands in the preview');};
export const agents=()=>[],terminals=()=>[],panes=()=>[],spaces=()=>[],machines=()=>[];`);
put(`mods/${MOD}/location.js`,`import {place} from './fixture.js';export const location=()=>place;export const namedPullNumber=()=>null;export const entryLocation=()=>place;`);
put(`mods/${MOD}/main.js`,`import {div} from 'gpui-kit';
import Changes from './changes-view.js';
import {AgentLinks} from './agent-links.js';
import {AggregatePulls} from './aggregate.js';
import {pullRow} from './pulls.js';
import {theme,props,openOverlay,closeOverlay,readTextFile,setShared,notify} from './host.js';
import {openDetails,confirmMerge} from './pull-details-view.js';
import {pullDetailsStore} from './pull-details-store.js';
import {PULLS,rowOf} from './fake-github.js';
import {place,control,MOD,github} from './fixture.js';
export default class Fixture extends Changes {
 init(p,cx){
  if(props()?.pullDetails){setShared('fixture.prd.dialog',{target:pullDetailsStore.target?.number??null,mark:globalThis.__prdMark??null,sameStore:globalThis.__prdStore===pullDetailsStore,panelTarget:globalThis.__prdStore?.target?.number??null,reads:github.reads.length});super.init(p,cx);
   // The dialog copy follows confirm/merge commands; merging goes only to the fake layer.
   cx.timer.every(150,cx=>cx.spawn(async view=>{let command='';try{command=String(await readTextFile(control)).trim();}catch{}
    if(command===this.dialogCommand||!this.pd?.details)return;this.dialogCommand=command;const [kind,value]=command.split(':');
    if(Number(value)!==this.pd.target.number)return;
    if(kind==='confirm'){this.pd.confirm={method:this.pd.details.methods[0]};view.notify();}
    if(kind==='merge'){if(!this.pd.confirm)this.pd.confirm={method:this.pd.details.methods[0]};confirmMerge(this,view);}}));
   return;}
  globalThis.__prdMark='panel';globalThis.__prdStore=pullDetailsStore;
  this.resetRepository();this.repo={name:'example-org/sample-app'};this.root=place.cwd;this.context=JSON.stringify([place.cwd,place.on]);this.view='open';
  this.foldedRepositories=new Set();this.agentLinks=new AgentLinks();this.aggregate=new AggregatePulls({shown:()=>true});
  this.rows=PULLS.map(s=>pullRow(rowOf(s),'sample-author'));this.pulls.open=this.rows;this.pulls.closed=[];
  cx.timer.every(150,cx=>cx.spawn(async view=>{
   let command='idle';try{command=String(await readTextFile(control)).trim();}catch{}
   if(command===this.command)return;this.command=command;
   const [kind,value]=command.split(':');
   if(kind==='open'||kind==='unverified'){this.unverified=kind==='unverified';if(this.overlay!=null){try{closeOverlay(this.overlay);}catch{}this.overlay=null;}const pr=this.rows.find(r=>r.number===Number(value));if(pr)this.openPull(pr);}
   if(kind==='confirm'){const target=pullDetailsStore.target;setShared('fixture.prd.confirm',target?target.number:null);}
   setShared('fixture.prd',{command,open:pullDetailsStore.target?.number??null,reads:github.reads.length,merges:github.merges.length,at:Date.now()});
   view.notify();
  }));
 }
 shown(){return true;}
 openUrl(url){notify({title:'Preview: the browser would open',body:url,level:'info',timeout:3000});setShared('fixture.prd.browser',url);}
 openPull(pr,event){
  const m=event?.modifiers;if(m?.control||m?.platform){this.openUrl(pr.url);return;}
  // 'unverified' stands for a coordinator row with only a remembered attachment.
  openDetails(this,pr,this.unverified?()=>null:this.detailsAuthority(pr),pullDetailsStore,spec=>{this.overlay=openOverlay(spec);},MOD);
 }
 render(cx){
  if(this.pd)return super.render(cx);
  const t=theme();
  return div().size_full().bg(t.background).flex().flex_row()
   .child(div().w(360).h_full().flex().flex_col().border_r_1().border_color(t.border)
    .child(div().h(36).px(12).flex().items_center().text_size(12).text_color(t.muted).child('GIT · made-up pull requests'))
    .child(div().id('fixture-list').flex_1().min_h(0).flex().flex_col().overflow_y_scrollbar().child(this.renderPullList?this.renderPulls(t):this.renderPulls(t))))
   .child(div().flex_1().flex().flex_col().items_center().justify_center().gap(6).text_color(t.dim)
    .child(div().text_size(15).child('PR details preview'))
    .child(div().text_size(12).child('Made-up data. Merging is simulated; nothing reaches GitHub.')));
 }
}`);
const app=args=>execFileSync(appBin,args,{env,encoding:'utf8',timeout:20000}),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const log=fs.openSync(path.join(root,'app.log'),'w');
const child=spawn(appBin,[],{env,stdio:['ignore',log,log]});
const receipt={version,executableSha256:digest(fs.readFileSync(appBin)),appId,home,pid:child.pid,synthetic:true,frames:[]};
const snapshot=()=>{try{return JSON.parse(fs.readFileSync(path.join(home,'shared.json')));}catch{return {};}};
const ps=script=>execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{encoding:'utf8'});
const resize=(w,h)=>ps(`Add-Type @'
using System;using System.Runtime.InteropServices;public class PrdWin{[DllImport("user32.dll")]public static extern bool MoveWindow(IntPtr h,int x,int y,int w,int ht,bool r);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();}
'@;[void][PrdWin]::SetProcessDPIAware();$w=(Get-Process -Id ${child.pid}).MainWindowHandle;if(!$w){throw 'Disposable window missing'};[void][PrdWin]::MoveWindow($w,80,60,${w},${h},$true)`);
let stopped=false;
async function stop(){
 try{app(['do','app.quit']);}catch{}await sleep(800);if(child.exitCode===null){try{child.kill();}catch{}await sleep(500);}
 try{receipt.coreStop=execFileSync(coreBin,['server','stop'],{env,encoding:'utf8',timeout:10000}).trim();}catch(e){receipt.coreStop=String(e.status);}
 stopped=true;
}
const frames=[
 ['checking',101,600],['ready',102],['able',103],['pending',104],['required-failing',105],['review-required',106],['behind',107],['conflicts',108],
 ['draft',109],['merged',110],['closed',111],['unavailable',112,9000],['long-title',113],['changes-requested',114],['merge-queue',115],['blocked',116],['read-only',117],
];
try {
 for(let n=0;n<150;n++){await sleep(200);assert.equal(child.exitCode,null,'Isolated app is running');if(snapshot()['fixture.prd'])break;}
 assert.ok(snapshot()['fixture.prd'],'Fixture panel rendered');
 resize(1500,900);await sleep(800);
 if(live){
  receipt.preview='(live window only)';receipt.live={pid:child.pid,appId,home,launcher:process.pid};
  fs.writeFileSync(path.join(output,'live-receipt.json'),JSON.stringify(receipt,null,2));
  console.log(JSON.stringify({live:receipt.live},null,2));
  // The fixture mod must outlive this launcher's setup: wait for the person to close the window.
  await new Promise(resolve=>child.exitCode!==null?resolve():child.once('exit',resolve));
 }
 else {
 const shot=async(name,number,wait=1400)=>{
  fs.writeFileSync(control,`open:${number}:${name}`);await sleep(wait);
  const file=path.join(shots,`${name}.png`);app(['shot',file]);receipt.frames.push({name,number,file:path.relative(output,file)});
 };
 const only=arg('--only',null);
 for(const [name,number,wait] of frames)if(!only||only.split(',').includes(name))await shot(name,number,wait);
 receipt.dialog=snapshot()['fixture.prd.dialog'];
 const act=async(name,command,wait=1200)=>{fs.writeFileSync(control,command);await sleep(wait);const file=path.join(shots,`${name}.png`);app(['shot',file]);receipt.frames.push({name,number:Number(command.split(':')[1]),file:path.relative(output,file)});};
 if(!only){
  await shot('able-again',103,1200);receipt.frames.pop();await act('confirm-able','confirm:103');
  await shot('ready-again',102,1200);receipt.frames.pop();await act('confirm-ready','confirm:102');
  await act('merged-after-confirm','merge:102',1800);
  await act('coordinator-unverified','unverified:104',1200);
 }
 // The confirmation step, then a simulated merge through the fake layer.
 receipt.status=JSON.parse(app(['status']));
 resize(720,900);await sleep(900);
 if(!arg('--only',null)){await shot('narrow-pending',104);await shot('narrow-long-title',113);}
 resize(1500,900);await sleep(600);
 fs.writeFileSync(control,'idle');await sleep(300);fs.writeFileSync(control,'open:105:main');await sleep(1200);
 receipt.final=snapshot()['fixture.prd'];
 receipt.simulatedMerges=snapshot()['fixture.prd']?.merges;
 if(!arg('--only',null))assert.equal(receipt.final.merges,1,'Exactly the one simulated merge reached the fake layer');
 assert.doesNotMatch(fs.readFileSync(path.join(root,'app.log'),'utf8'),/render failed|previous render did not complete|expects/);
 const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>PR details dialog preview</title><style>
 body{font:14px/1.5 system-ui,sans-serif;background:#16181d;color:#e6e6e6;margin:0;padding:32px}h1{font-size:20px;margin:0 0 4px}p{color:#9aa0a6;margin:0 0 24px}
 figure{margin:0 0 36px}figcaption{font-weight:600;margin:0 0 8px}img{max-width:100%;border:1px solid #30343b;border-radius:8px}</style></head><body>
 <h1>Pull request details dialog: isolated preview</h1>
 <p>Real screenshots from an isolated Herdr ${version} (own home, app id ${appId}) running a fixture copy of the Git mod with the fake GitHub layer. Every pull request, person and repository is made up; no request reached GitHub and nothing was merged.</p>
 ${receipt.frames.map(f=>`<figure><figcaption>${f.name.replace(/-/g,' ')} · #${f.number}</figcaption><img alt="${f.name}" src="data:image/png;base64,${fs.readFileSync(path.join(output,f.file)).toString('base64')}"></figure>`).join('\n')}
 </body></html>`;
 fs.writeFileSync(path.join(output,'preview.html'),html);receipt.preview=path.join(output,'preview.html');
 }
} finally {
 await stop();fs.closeSync(log);
 fs.writeFileSync(path.join(output,live?'live-receipt.json':'receipt.json'),JSON.stringify(receipt,null,2));
}
console.log(JSON.stringify({dialog:receipt.dialog,preview:receipt.preview,frames:receipt.frames.length,pid:receipt.pid,live:receipt.live??null,stopped},null,2));
} finally { dispose(); }
