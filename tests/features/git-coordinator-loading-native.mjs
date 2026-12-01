// Opt-in native coordinator reproduction: real provider, restoration and Git owners.
// Topology, Crew transport and GitHub replies are synthetic; no credentials/terminals.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn,execFileSync,spawnSync} from 'node:child_process';
import {build,project} from '../../tools/build.mjs';
import {deploy} from '../../tools/deploy.mjs';
assert.ok(process.platform==='win32'&&process.argv.includes('--run'));
const arg=(k,d)=>process.argv.includes(k)?process.argv[process.argv.indexOf(k)+1]:d;
const output=path.resolve(arg('--output')),baseline=arg('--baseline',null),scope=arg('--scope','tasks'),fold=arg('--fold','collapsed'),scenario=arg('--scenario','rate'),remote=process.argv.includes('--remote'),view=arg('--view','open');
if(process.argv.includes('--matrix')){
 const results=[];
 for(const scope of ['absent','tasks','all'])for(const fold of ['expanded','collapsed','individual'])for(const remote of [false,true])for(const view of ['open','closed']){
  const args=[process.argv[1],'--run','--output',output,'--scope',scope,'--fold',fold,'--view',view,'--scenario','healthy',...(remote?['--remote']:[])];
  const child=spawnSync(process.execPath,args,{env:process.env,encoding:'utf8',timeout:90000,maxBuffer:16*1024*1024});
  assert.equal(child.status,0,child.stderr+'\n'+child.stdout);const result=JSON.parse(child.stdout);results.push(result);console.error(`PASS native ${scope}/${fold}/${remote?'pc2':'local'}/${view}`);
 }
 fs.writeFileSync(path.join(output,'native-matrix.json'),JSON.stringify(results,null,2));console.log('PASS '+results.length+' native upgrade entries, each with verified app/Core shutdown');process.exit(0);
}
assert.ok(path.relative(project,output).startsWith('..'));assert.ok(['tasks','all','absent'].includes(scope));
const appBin=path.resolve(process.env.HERDR_APP_BIN),core=path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe');
const sha=x=>createHash('sha256').update(x).digest('hex'),archive=path.resolve(appBin,'../../app.tar.gz');
assert.equal(sha(fs.readFileSync(archive)),'e6e78e1bec1f47bd0d94dbc872a5670f4ac9c8f6740210b62365ab8b28f897c1');
assert.equal(sha(execFileSync(path.join(process.env.SystemRoot,'System32/tar.exe'),['-xOf',archive,'herdr-app/herdr-app.exe'],{maxBuffer:100*1024*1024})),sha(fs.readFileSync(appBin)));
fs.mkdirSync(output,{recursive:true});const root=fs.mkdtempSync(path.join(output,'gc-')),home=path.join(root,'a'),control=path.join(root,'control');
assert.ok(Buffer.byteLength(path.join(home,'herdr-app.sock'))<104);
const env={...process.env,HERDR_APP_HOME:home,USERPROFILE:home,LOCALAPPDATA:path.join(root,'l'),APPDATA:path.join(root,'r'),XDG_STATE_HOME:path.join(root,'s'),XDG_CONFIG_HOME:path.join(root,'c'),HC_SESSION:`coordinator-proof-${Date.now()}`,HERDR_APP_ID:'herdr-disposable-coordinator',HERDR_RELEASES_URL:'http://127.0.0.1:1'};
for(const k of ['HC_TERMINAL_ID','HC_PARENT','HC_ADDRESS','HC_TERMINAL_SOCKET','HC_SCOPE','GH_TOKEN','GITHUB_TOKEN'])delete env[k];
fs.mkdirSync(home,{recursive:true});fs.mkdirSync(env.LOCALAPPDATA,{recursive:true});fs.writeFileSync(control,'0');
deploy(build().output,home,{repair:false});
const put=(f,v)=>{f=path.join(home,f);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,typeof v==='string'?v:JSON.stringify(v));};
if(baseline)for(const file of ['main.js','aggregate.js','coordinator-pages.js'])put('mods/custom-changes/'+file,execFileSync('git',['show',baseline+':src/plugins/git/mod/'+file],{encoding:'utf8'}));
put('settings.json',{core,telemetry:false,zoom:1});put('update-notes.json',{last_run:'0.1.18',presented:['0.1.18']});
put('shared.json',{layout:'CoordinatorProof','frame.welcomed':'skipped','custom.plugins':{git:{enabled:true},crew:{enabled:true},files:{enabled:false},usage:{enabled:false}},'custom.spaces.preferences':{connectFleetToCoordinator:true}});
put('layouts/CoordinatorProof.json',{id:'root',type:'row',theme:'Custom',titlebar:'system',children:[{id:'note',type:'block',content:{mod:'custom-proof-note'}},{id:'sidebar',type:'block',size:{px:460},content:{mod:'custom-changes'}}]});
put('mods/custom-proof-note/mod.json',{place:'none'});put('mods/custom-proof-note/main.js',`import {View,div} from 'gpui-kit';export default class Note extends View{render(){return div().p(24).child('Disposable coordinator · four project children · ${remote?'pc2':'local'} · ${scope} · ${fold} · ${scenario}');}}`);
const persisted=JSON.parse(fs.readFileSync(new URL('../fixtures/git-disclosure-pre138.json',import.meta.url))).records[fold];assert.ok(persisted);
fs.renameSync(path.join(home,'mods/custom-changes/host.js'),path.join(home,'mods/custom-changes/native-host.js'));
put('mods/custom-changes/fixture.js',`import * as native from './native-host.js';
export const state={reads:0,fail:${scenario!=='healthy'},offset:0,events:[]};const actualNow=Date.now.bind(Date);Date.now=()=>actualNow()+state.offset;
export const machine=${remote?"'pc2'":"null"},q=s=>machine?machine+'/'+s:s;
export const projects=['.xrbuild','xrbuild','herdr-app','core'];
export const groups=()=>[{id:q('coordinator'),machine,active:true,tabs:[{id:q('owner-tab'),active:true}]},...projects.map((name,i)=>({id:q('fm-crew-home-project-'+name),machine,name,tabs:[{id:q('tab'+i)}]}))];
export const members=()=>[{tab:q('owner-tab'),pane:q('owner-pane'),terminal:q('owner'),cwd:'C:/fixture/.crew'},...projects.map((name,i)=>({tab:q('tab'+i),pane:q('pane'+i),terminal:q('t'+i)}))];
export const live=()=>[{address:q('owner'),state:'live',labels:{'custom.crew.home':'1'}},...projects.map((name,i)=>({address:q('t'+i),state:'live',labels:{'crew.home':'home','crew.task':'task'+i,'herdr.space':'fm-crew-home-project-'+name,'crew.space.version':'1','crew.space.mode':'per-project','crew.space.project':name,'crew.space.name':name}}))];
export const location=()=>({space:q('coordinator'),on:machine,terminal:q('owner'),pane:q('owner-pane'),tab:q('owner-tab'),cwd:'C:/fixture/.crew'});
export const report=()=>({home:'C:/fixture/.crew',owner:{terminal:'owner',live:true},tasks:projects.flatMap((name,i)=>[{id:'task'+i,project:name,terminal:'t'+i,state:'working',pr:'https://github.com/fixture/'+name+'/pull/'+(i+1)},{id:'old'+i,project:name,terminal:null,state:'closed',pr:'https://github.com/fixture/'+name+'/pull/'+(i+101)}])});
const raw=(repo,n)=>({number:n,title:repo+' task PR',url:'https://github.com/'+repo+'/pull/'+n,state:n>100?'MERGED':'OPEN',mergedAt:n>100?new Date(Date.now()-3600000).toISOString():null,closedAt:n>100?new Date(Date.now()-3600000).toISOString():null,author:{login:'fixture'},createdAt:'2026-11-30T12:00:00Z',headRefOid:'a'.repeat(40),headRefName:'work',body:'',labels:{nodes:[]},commits:{nodes:[{commit:{statusCheckRollup:null}}]}});
export async function exec(cmd,args,options={}){if(cmd==='git')throw Error('Coordinator must never probe cwd');if(cmd!=='node')throw Error('No real IO: '+cmd);const repo=args[2],argv=JSON.parse(args[3]),query=argv.find(a=>a.startsWith('query='))??'';state.reads++;const failed=state.fail&&(${JSON.stringify(scenario)}!=='partial'||repo==='fixture/xrbuild');state.events.push({repo,at:Date.now(),kind:failed?'refused':'success'});if(failed){if(${JSON.stringify(scenario)}==='hung')await new Promise(()=>{});if(${JSON.stringify(scenario)}==='partial')await state.sleep(300);return {code:1,stderr:'HTTP 429 secondary rate limit exceeded',headers:{'retry-after':'1200'}};}
const repository={open:{totalCount:1},closed:{totalCount:1}};if(query.includes('pullRequests(first:')){const n=projects.indexOf(repo.split('/')[1])+1;repository.pullRequests={nodes:[raw(repo,query.includes('states:[OPEN]')?n:n+100)],totalCount:1,pageInfo:{endCursor:null,hasNextPage:false}};}for(const [,n]of query.matchAll(/pr(\\d+):pullRequest/g))repository['pr'+n]=raw(repo,Number(n));return {code:0,stdout:JSON.stringify({data:{repository}})};}
`);
put('mods/custom-changes/host.js',`export * from './native-host.js';export {exec,groups as spaces,members as panes,live as terminals} from './fixture.js';import {machine,q} from './fixture.js';export const machines=()=>[{name:machine,layout:'ready'}];export const focused=()=>({space:q('coordinator')});export const hc=async()=>{throw Error('No real Crew/SSH');};export const run=()=>{throw Error('No model mutation');};export const props=()=>({});export const layout=()=>({id:'panel',children:[{id:'panel-body',active:'changes'}]});`);
fs.renameSync(path.join(home,'mods/custom-changes/location.js'),path.join(home,'mods/custom-changes/native-location.js'));
put('mods/custom-changes/location.js',`export * from './native-location.js';export {location} from './fixture.js';`);
fs.renameSync(path.join(home,'mods/custom-changes/main.js'),path.join(home,'mods/custom-changes/changes-view.js'));
put('mods/custom-changes/main.js',`import Changes from './changes-view.js';import {readTextFile,setShared} from './host.js';import * as fleet from './plugins/crew/fleet.js';import {state,report,machine} from './fixture.js';import {gitReads} from './pulls.js';import {exec} from './host.js';
export default class Fixture extends Changes{
init(p,cx){state.sleep=ms=>new Promise(resolve=>cx.timer.after(ms,()=>resolve()));localStorage.setItem('custom.git.view',${JSON.stringify(view)});for(const [k,v]of Object.entries(${JSON.stringify(persisted)}))localStorage.setItem(k,v);${scope==='absent'?'':`localStorage.setItem('custom.git.coordinator.scope',JSON.stringify({version:1,scope:${JSON.stringify(scope)}}));`}this.notices={sync(){},configuration(){return {};},retryNow(){},presentation(){},stop(){}};this.enrollmentPicker={render(){},stop(){}};super.init(p,cx);gitReads(exec).onDiagnostic=e=>{state.events.push(e);};let command='0';
cx.timer.every(100,cx=>cx.spawn(async view=>{const next=await readTextFile(${JSON.stringify(control)});if(next!==command){command=next;if(next==='advance')state.offset=61000;else if(next==='recover'){state.fail=false;state.offset=1300000;this.requestRefresh(view);}}fleet.refreshFleets(view,async()=>JSON.stringify(report()),false);const a=this.aggregate;setShared('fixture.state',{scope:this.pullScope?.value,context:this.context,stale:a?.context?.stale,cold:a?this.aggregateCold():true,mode:a?.mode,view:this.view,headers:this.headers??0,notices:a?.repositories().map(r=>a.readNotice(r,this.view)).filter(Boolean)??[],rows:a?.presentationRows(this.view).length??0,waiting:a?.waiting,busy:a?.busy,reads:state.reads,events:state.events.slice(-40),entries:a?.entries.size,pages:a?.pages?[...a.pages].map(([r,p])=>[r,{initialized:p.initialized,keys:p.open.keys,count:p.open.count}]):null,notice:a?.loadingNotice??null,visible:this.visible??0});view.notify();}));}
render(cx){this.visible=0;this.headers=0;return super.render(cx);}repositorySection(...args){this.headers++;return super.repositorySection(...args);}renderPullRow(...args){this.visible++;return super.renderPullRow(...args);}shown(){return true;}syncWebhooks(){}syncTaskWebhooks(){}syncChecksFallback(){}
}
`);
const log=fs.openSync(path.join(root,'app.log'),'w'),child=spawn(appBin,[],{env,stdio:['ignore',log,log]});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),app=args=>execFileSync(appBin,args,{env,encoding:'utf8',timeout:20000});
const receipt={scope,fold,scenario,remote,view,baseline,sourceHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),mainSha256:sha(fs.readFileSync(path.join(home,'mods/custom-changes/changes-view.js'))),clock:'Date.now advanced by control file; native layout and timers remain real',root,pid:child.pid,executableSha256:sha(fs.readFileSync(appBin)),synthetic:true,frames:[]};
const current=()=>{try{return JSON.parse(fs.readFileSync(path.join(home,'shared.json')))['fixture.state'];}catch{return null;}};
const wait=async(fn,label)=>{for(let n=0;n<200;n++){await sleep(100);assert.equal(child.exitCode,null);if(fn(current()))return;}throw Error(label+' '+JSON.stringify(current()));};
const capture=name=>{app(['shot',path.join(root,name+'.png')]);receipt.frames.push({name,state:current()});};
try{
 await wait(s=>s?.reads>0,'first reads');await sleep(1000);capture('initial');
 if(scenario==='partial')assert.equal(current().rows,baseline?0:3,'Healthy siblings publish beside a rate-deferred repository');
 if(scenario!=='healthy'){fs.writeFileSync(control,'advance');await sleep(1500);capture('after-bound');if(scenario==='partial')assert.equal(current().rows,baseline?0:3);else if(baseline)assert.equal(current().cold,true,'Baseline reproduces endless Loading after simulated 61s');else assert.equal(current().cold,false,'Deadline/refusal must leave Loading');fs.writeFileSync(control,'recover');}
 await wait(s=>s?.rows===4&&!s.cold,'four repositories published');await sleep(600);capture('recovered');assert.equal(current().headers,4,'Four real repository headers paint with remembered disclosure');
 assert.ok(current().notices.length===0,'Successful replacement clears read notices');
 receipt.status=JSON.parse(app(['status']));assert.deepEqual(receipt.status.errors,[]);
 assert.doesNotMatch(fs.readFileSync(path.join(root,'app.log'),'utf8'),/render failed|previous render did not complete|child\(value\) expects/);
}finally{
 try{app(['do','app.quit']);}catch{}await sleep(700);if(child.exitCode===null){child.kill();await sleep(400);}receipt.stopped=child.exitCode!==null||child.signalCode!==null;
 try{receipt.coreStop=JSON.parse(execFileSync(core,['server','stop'],{env,encoding:'utf8',timeout:10000}));}catch(e){receipt.coreStop={code:e.status};}
 fs.closeSync(log);fs.writeFileSync(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));assert.ok(receipt.stopped);assert.equal(receipt.coreStop.stopped,true);
}
console.log(JSON.stringify(receipt,null,2));
