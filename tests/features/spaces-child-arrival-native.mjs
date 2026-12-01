// Opt-in native pixels with production Spaces/Agents and Crew binding. All
// topology/status facts are synthetic; no real terminals, spaces or Crew reads.
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {build,project} from '../../tools/build.mjs';import {deploy} from '../../tools/deploy.mjs';
assert.ok(process.platform==='win32'&&process.argv.includes('--run'),'Explicit Windows --run required');
const arg=(key,fallback)=>{const at=process.argv.indexOf(key);return at<0?fallback:process.argv[at+1];};
const output=path.resolve(arg('--output')),zoom=Number(arg('--zoom','1')),baseline=arg('--baseline',null);
assert.ok(path.relative(project,output).startsWith('..'));assert.ok([1,1.3].includes(zoom));
const appBin=path.resolve(process.env.HERDR_APP_BIN),binRoot=path.resolve(path.dirname(appBin),'..'),coreBin=path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe');
const digest=x=>createHash('sha256').update(x).digest('hex'),expected='e6e78e1bec1f47bd0d94dbc872a5670f4ac9c8f6740210b62365ab8b28f897c1';
assert.equal(digest(fs.readFileSync(path.join(binRoot,'app.tar.gz'))),expected,'Pinned published Windows 0.1.18 archive');
const archived=execFileSync(path.join(process.env.SystemRoot,'System32/tar.exe'),['-xOf',path.join(binRoot,'app.tar.gz'),'herdr-app/herdr-app.exe'],{maxBuffer:100*1024*1024});
assert.equal(digest(archived),digest(fs.readFileSync(appBin)));const version=execFileSync(appBin,['--version'],{encoding:'utf8'}).trim();assert.match(version,/0\.1\.18/);
const root=output,home=path.join(root,'a'),control=path.join(root,'control');assert.ok(!fs.existsSync(home),'Use a fresh output directory');
assert.ok(Buffer.byteLength(path.join(home,'herdr-app.sock'))<104,'Choose a short output path');
const env={...process.env,HOME:home,USERPROFILE:home,HERDR_APP_HOME:home,LOCALAPPDATA:path.join(root,'local'),APPDATA:path.join(root,'roam'),XDG_STATE_HOME:path.join(root,'state'),XDG_CONFIG_HOME:path.join(root,'config'),HERDR_APP_ID:'herdr-disposable-child-arrival',HERDR_RELEASES_URL:'http://127.0.0.1:1'};
for(const key of Object.keys(env))if(key.startsWith('HC_')||key.startsWith('CREW_')||['GH_TOKEN','GITHUB_TOKEN','NODE_OPTIONS'].includes(key))delete env[key];env.HC_SESSION='test-child-arrival-'+Date.now();
for(const dir of [home,env.LOCALAPPDATA,env.APPDATA])fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(control,'{}');
const previousPath=process.env.PATH,fixtureBin=path.join(root,'bin');process.env.PATH=fixtureBin+path.delimiter+previousPath;
try{deploy(build().output,home,{repair:false,trelloBin:fixtureBin});}finally{process.env.PATH=previousPath;}
const put=(rel,value)=>{const file=path.join(home,rel);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof value==='string'?value:JSON.stringify(value,null,2));};
put('settings.json',{core:coreBin,telemetry:false,zoom});put('update-notes.json',{last_run:'0.1.18',presented:['0.1.18']});
put('shared.json',{layout:'ChildFixture','frame.welcomed':'skipped','agents.sort':'grouped','custom.plugins':{crew:{enabled:true},git:{enabled:false},files:{enabled:false},usage:{enabled:false}},'custom.spaces.preferences':{connectFleetToCoordinator:true},'fixture.stages':{},'space.colors':{owner:'#8866ee','pc2/owner':'#00aaaa'}});
put('layouts/ChildFixture.json',{id:'root',type:'row',theme:'Custom',titlebar:'system',children:[{id:'sidebar',type:'block',size:{px:300},content:{mod:'custom-spaces'}},{id:'agents',type:'block',size:{px:320},content:{mod:'custom-agents'}},{id:'note',type:'block',content:{mod:'custom-arrival-note'}}]});
const fixture=`import * as native from './native-host.js';
export const hosts=[null,'pc2'],q=(id,m)=>m?m+'/'+id:id;
const stage=m=>native.shared('fixture.stages')?.[m??'local']??'base';
const level=m=>['base','space','pane','partial','labels','verified'].indexOf(stage(m));
export const groups=()=>hosts.flatMap(m=>['owner','fm-crew-home-project-one',...(level(m)>0?['fm-crew-home-project-two']:[])].map((id,i)=>({id:q(id,m),name:['coordinator','xrbuild','herdr-app'][i],named:i===0,machine:m,active:id==='owner'&&!m,tabs:[{id:q('tab'+i,m),active:true}]})));
export const members=()=>hosts.flatMap(m=>[0,1,...(level(m)>=2?[2]:[])].map(i=>({tab:q('tab'+i,m),pane:q('pane'+i,m),terminal:q('t'+i,m)})));
export const live=()=>hosts.flatMap(m=>[{address:q('t0',m),state:'live',labels:{'custom.crew.home':'1'}},...[1,...(level(m)>=3?[2]:[])].map(i=>({address:q('t'+i,m),state:'live',labels:i===2 && stage(m)==='partial'?{'crew.home':'home'}:{'crew.home':'home','crew.task':'task'+i,'herdr.space':'fm-crew-home-project-'+(i===1?'one':'two'),'crew.space.version':'1','crew.space.mode':'per-project','crew.space.project':i===1?'one':'two','crew.space.name':i===1?'xrbuild':'herdr-app'}}))]);
export const agents=()=>live().map((t,seq)=>{const p=members().find(p=>p.terminal===t.address),s=groups().find(s=>s.tabs.some(tab=>tab.id===p.tab));return {address:t.address,pane:p.pane,space:s.id,space_name:s.name,title:t.labels['crew.task']??'Coordinator',seq,status:'working'};});
export const report=m=>({home:'/fixture/'+(m??'local'),owner:{terminal:'t0',live:true},tasks:[1,...(level(m)>=5?[2]:[])].map(i=>({id:'task'+i,terminal:'t'+i,project:i===1?'one':'two',state:'working'}))});
`;
for(const mod of ['custom-spaces','custom-agents']) {
 const dir=path.join(home,'mods',mod);fs.renameSync(path.join(dir,'host.js'),path.join(dir,'native-host.js'));put('mods/'+mod+'/fixture.js',fixture);
 put('mods/'+mod+'/host.js',`export * from './native-host.js';export {groups as spaces,members as panes,live as terminals,agents} from './fixture.js';import * as native from './native-host.js';
export const machines=()=>[{name:null,layout:'ready'},{name:'pc2',layout:'ready'}],props=()=>({}),focused=()=>({space:'owner'}),layout=()=>({id:'sidebar',size:{px:300}}),setAgentOrder=()=>{};
export const run=()=>{throw Error('No real model actions');},exec=()=>{throw Error('No real subprocesses');},hc=exec,watchFolder=exec;
`);
}
if(baseline)for(const mod of ['custom-spaces','custom-agents'])for(const [dest,source]of [
 ['workspace-links.js','src/shared/workspace-links.js'],['plugins/crew/fleet.js','src/plugins/crew/fleet.js'],
 ['plugins/crew/plugin.js','src/plugins/crew/plugin.js'],['plugins/registry.js','src/plugins/registry.js'],
 ...(mod==='custom-spaces'?[['main.js','src/features/spaces/main.js']]:[]),
])put(`mods/${mod}/${dest}`,execFileSync('git',['show',`${baseline}:${source}`],{encoding:'utf8'}));
const spacesDir=path.join(home,'mods/custom-spaces');fs.renameSync(path.join(spacesDir,'main.js'),path.join(spacesDir,'spaces-view.js'));
put('mods/custom-spaces/main.js',`import Spaces from './spaces-view.js';import {ScrollHandle} from 'gpui-base';import {readTextFile,setShared,shared,spaces} from './host.js';import {refreshFleets} from './plugins/crew/fleet.js';import {report} from './fixture.js';
export default class Fixture extends Spaces{init(p,cx){this.git={};this.born={};this.shown=new Set(spaces().map(s=>s.id));this.folded=new Set();this.machines=[{name:'pc2',state:'connected'}];this.reconnecting={};this.rebuilt=()=>false;this.rename=null;this.listScroll=ScrollHandle.new();this.connectedSelection='owner';
refreshFleets(cx,async m=>JSON.stringify(report(m)),true);
cx.timer.every(100,cx=>cx.spawn(async view=>{const c=JSON.parse(await readTextFile(${JSON.stringify(control)}));if(c.id&&c.id!==this.action){this.action=c.id;if(c.stage)setShared('fixture.stages',{...shared('fixture.stages'),[c.machine??'local']:c.stage});for(const s of spaces())this.shown.add(s.id);if(c.fold){const row=this.ordered().find(r=>r.w.id===c.parent);if(!row)throw Error('Missing fixture parent');this.toggleConnected(row,view);}if(c.verify)refreshFleets(view,async m=>JSON.stringify(report(m)),true);setShared('fixture.ack',c.id);}
const rows=this.ordered();setShared('fixture.spaces',{visible:this.visibleRows(false,rows).map(r=>r.w.id),rows:rows.map(r=>({id:r.w.id,index:r.i,linked:r.linked,pending:r.pending,count:r.block.length-1,folded:r.block.length>1?this.connectedFolds().has(this.parentKey(r)):false}))});view.notify();}));}}
`);
put('mods/custom-arrival-note/mod.json',{place:'none'});
for(const file of ['compatibility.js','exec-admission.js','exec-clock.js','identity.js'])put('mods/custom-arrival-note/'+file,fs.readFileSync(path.join(spacesDir,file),'utf8'));
put('mods/custom-arrival-note/host.js',fs.readFileSync(path.join(spacesDir,'native-host.js'),'utf8'));
put('mods/custom-arrival-note/main.js',`import {View,div} from 'gpui-kit';import {theme} from './host.js';export default class Note extends View{render(){const t=theme();return div().size_full().p(24).bg(t.background).text_color(t.foreground).child('Disposable enrollment proof · local and pc2 · production Spaces / Agents / Crew provider · synthetic native membership and status · no real sessions');}}`);
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),app=args=>execFileSync(appBin,args,{env,encoding:'utf8',timeout:20000}),state=()=>JSON.parse(fs.readFileSync(path.join(home,'shared.json'),'utf8'));
const log=fs.openSync(path.join(root,'app.log'),'w'),child=spawn(appBin,[],{env,stdio:['ignore',log,log]});
const receipt={version,zoom,baseline,home,pid:child.pid,session:env.HC_SESSION,archiveSha256:expected,executableSha256:digest(archived),frames:[],synthetic:true,interaction:'Production callbacks and native pixels; no OS pointer, real spawn or remote transport'};
const wait=async predicate=>{for(let i=0;i<180;i++){await sleep(100);assert.equal(child.exitCode,null);try{if(predicate(state()))return;}catch{}}throw Error('Fixture timed out');};let id=0;
const command=async c=>{fs.writeFileSync(control,JSON.stringify({...c,id:++id}));await wait(s=>s['fixture.ack']===id);};
const capture=async name=>{await sleep(300);const file=path.join(root,name+'.png');app(['shot',file]);const status=JSON.parse(app(['status']));assert.deepEqual(status.errors,[]);receipt.frames.push({name,file,spaces:state()['fixture.spaces']});};
try {
 await wait(s=>Object.keys(s['custom.fleet.display']?.entries??{}).length===2&&s['fixture.spaces']);
 for(const machine of [null,'pc2']) {
  const parent=machine?'pc2/owner':'owner',first=machine?'pc2/fm-crew-home-project-one':'fm-crew-home-project-one',second=machine?'pc2/fm-crew-home-project-two':'fm-crew-home-project-two',name=machine??'local';
  await command({fold:true,parent});await wait(s=>!s['fixture.spaces'].visible.includes(first));await capture(name+'-collapsed-before');
  for(const stage of ['space','pane','partial','labels']){
   await command({machine,stage,verify:stage==='space'});
   await wait(s=>s['fixture.spaces'].rows.some(r=>r.id===second));
   assert.equal(state()['fixture.spaces'].visible.includes(second),Boolean(baseline),baseline?'Baseline reproduces the top-level sibling':'No sibling flash, including before terminal publication');
   await capture(name+'-'+stage);
  }
  if(!baseline){await wait(s=>s['fixture.spaces'].rows.find(r=>r.id===second)?.pending);assert.ok(!state()['fixture.spaces'].visible.includes(second));}
  await command({machine,stage:'verified',verify:true});
  await wait(s=>{const p=s['fixture.spaces'].rows.find(r=>r.id===parent);return p?.count===2&&(baseline || p.folded);});
  assert.equal(state()['fixture.spaces'].visible.includes(second),Boolean(baseline),'Baseline loses its fold; fixed parent stays collapsed');await capture(name+'-collapsed-new-child');
  if(!baseline)await command({fold:true,parent});await wait(s=>s['fixture.spaces'].visible.includes(second));await capture(name+'-expanded-after');
  assert.ok(state()['fixture.spaces'].rows.find(r=>r.id===second).linked);
 }
 receipt.status=JSON.parse(app(['status']));assert.deepEqual(receipt.status.errors,[]);assert.equal(receipt.status.zoom,zoom);
}finally {
 try{app(['do','app.quit']);}catch{}await sleep(700);if(child.exitCode===null){child.kill();await sleep(500);}receipt.stopped=child.exitCode!==null||child.signalCode!==null;
 try{receipt.coreStop=execFileSync(coreBin,['server','stop'],{env,encoding:'utf8',timeout:10000}).trim();}catch(e){receipt.coreStop={code:e.status,stderr:String(e.stderr)};}
 fs.closeSync(log);fs.writeFileSync(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));assert.ok(receipt.stopped);assert.equal(JSON.parse(receipt.coreStop).stopped,true,'Disposable Core stopped');
}
console.log(JSON.stringify(receipt,null,2));
