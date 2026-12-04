// Opt-in exclusive-foreground proof. Uses disposable App/Core/Lavish/browser homes only.
// HERDR_APP_BIN=<verified exe> node tests/features/lavish-native.mjs --run --package <lavish package> --output <outside>
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {once} from 'node:events';
const require=createRequire(import.meta.url),{WebSocket}=require('../../src/services/private-actions/vendor/ws');
import {build,project} from '../../tools/build.mjs';
import {deploy} from '../../tools/deploy.mjs';
assert.ok(process.platform==='win32'&&process.argv.includes('--run'));
const arg=k=>process.argv[process.argv.indexOf(k)+1],output=path.resolve(arg('--output')),pkg=path.resolve(arg('--package'));
assert.ok(path.relative(project,output).startsWith('..'));fs.mkdirSync(output,{recursive:true});
const root=fs.mkdtempSync(path.join(output,'native-')),home=path.join(root,'home');fs.mkdirSync(home);
const appBin=path.resolve(process.env.HERDR_APP_BIN),core=path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe');
const sha=x=>createHash('sha256').update(x).digest('hex');assert.equal(sha(fs.readFileSync(appBin)),'cfea987a8ccffa77fa4e4d463f9a9f13354510eb4e907ca818b5886613e1406c');
const env={...process.env,HERDR_APP_HOME:home,HOME:home,USERPROFILE:home,LOCALAPPDATA:path.join(root,'local'),APPDATA:path.join(root,'roam'),XDG_STATE_HOME:path.join(root,'state'),XDG_CONFIG_HOME:path.join(root,'config'),TEMP:path.join(root,'tmp'),TMP:path.join(root,'tmp'),HC_SESSION:'lavish-proof-'+Date.now(),HERDR_APP_ID:'lavish-proof-'+Date.now(),HERDR_RELEASES_URL:'http://127.0.0.1:1'};
for(const key of ['HC_TERMINAL_ID','HC_PARENT','HC_ADDRESS','HC_TERMINAL_SOCKET','HC_SCOPE','GH_TOKEN','GITHUB_TOKEN'])delete env[key];
fs.mkdirSync(env.LOCALAPPDATA,{recursive:true});fs.mkdirSync(env.TEMP,{recursive:true});
const put=(name,value)=>{const file=path.join(home,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof value==='string'?value:JSON.stringify(value));};
deploy(build().output,home,{repair:false});
const values={browser:{enabled:true},lavish:{enabled:true},files:{enabled:false},git:{enabled:false},usage:{enabled:false},crew:{enabled:false},'a1-colors':{enabled:false}};
put('settings.json',{core,telemetry:false,zoom:1});put('update-notes.json',{last_run:'0.1.18',presented:['0.1.18']});
put('shared.json',{layout:'Custom','frame.welcomed':'skipped','custom.plugins':values});
put('layouts/Custom.json',{id:'root',type:'column',theme:'Custom',children:[
 {id:'control',type:'block',size:{px:24},content:{mod:'custom-workspace-chrome'}},
 {id:'tabs',type:'block',size:{px:40},content:{mod:'custom-tabs'}},
 {id:'body',type:'row',children:[{id:'main',type:'block',content:{tab:'active',pane:{lone:true,header:{content:{mod:'custom-pane'},height:32,position:'top',reveal:'always'}}}},
 {id:'panel',type:'column',hidden:false,size:{px:368},children:[{id:'panel-body',type:'stack',active:'files',children:[{id:'files',type:'block',content:{mod:'custom-confirm'}},{id:'changes',type:'block',content:{mod:'custom-confirm'}},{id:'bookmarks',type:'block',content:{mod:'custom-confirm'}},{id:'conversation',type:'block',content:{mod:'custom-lavish'}}]}]}]},
 {id:'status',type:'block',size:{px:36},content:{mod:'custom-workspace-status'}}]});
// Mount production lifecycle in tiny fixture chrome. No unrelated fleet/usage/CI reads.
put('mods/custom-workspace-chrome/main.js',`import {View,div} from 'gpui-kit';import {pluginEvent,pluginById,setPluginEnabled,pluginPaneRole} from './plugins.js';import {nextCommand,theme,layout,shared,setShared,panes} from './host.js';export default class Proof extends View{init(p,cx){pluginEvent('sidebar.sync',{owner:this,cx});const find=(n,id)=>n?.id===id?n:(n?.children??[]).map(c=>find(c,id)).find(Boolean);cx.timer.every(250,()=>{const l=layout();setShared('fixture.panel',{active:find(l,'panel-body')?.active,hidden:find(l,'panel')?.hidden,roles:panes().map(p=>({pane:p.pane,role:pluginPaneRole({pane:p})})),records:(()=>{try{return Object.values(shared('custom.lavish.tabs')??{}).map(r=>({pane:r.pane,generation:r.generation,ready:r.ready,expires:r.expires,now:Date.now()}));}catch(e){return String(e);}})()});});cx.spawn(async cx=>{for(;;){const c=(await nextCommand()).split('.').pop();if(c==='proof-default-git')setShared('custom.panel.tabs',{version:2,default:{open:false,view:'changes'}});if(c==='proof-default-files')setShared('custom.panel.tabs',{version:2,default:{open:false,view:'files'}});if(c==='proof-disable')setPluginEnabled(pluginById('browser'),false);if(c==='proof-lavish-off')setPluginEnabled(pluginById('lavish'),false);}});}render(cx){pluginEvent('sidebar.sync',{owner:this,cx});return div().bg(theme().chrome).child('Disposable Lavish first-slice proof');}}`);
// Observations and deterministic native dispatch only. The actual views and session APIs are production code.
const imagePath=path.join(root,'native-proof.png');fs.writeFileSync(imagePath,Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aZ1sAAAAASUVORK5CYII=','base64'));
const imageSelection=await require('../../src/services/lavish/files.cjs').prepare(home,[imagePath]);
const exportPath=path.join(root,'native-export.html'),exportSelection=await require('../../src/services/lavish/files.cjs').saveOpen(home,exportPath);
// Stub only publishing's network hop in this owned deployment. No real hosting.
fs.appendFileSync(path.join(home,'.customizations/runtime/lib/lavish/adapter.cjs'),`\nconst originalCall=LavishAdapter.prototype.call;LavishAdapter.prototype.call=async function(action,...args){if(action==='publish'){await this.cdp.send('Runtime.evaluate',{expression:'if(!globalThis.__proofFetch){globalThis.__proofFetch=fetch;globalThis.fetch=(url,options)=>String(url).endsWith("/share")?Promise.resolve(new Response(JSON.stringify({url:"https://example.invalid/fixture",site_id:"fixture",update_key:"fixture-one-time-key",password:"fixture-password",public:false}),{status:200})):globalThis.__proofFetch(url,options);}',returnByValue:true},this.tab.session);}return originalCall.call(this,action,...args);};`);
// Replace only the interactive chooser in this disposable output; production
// validation, private chunk reads, broker transfer and cleanup remain exercised.
fs.renameSync(path.join(home,'mods/custom-lavish/host.js'),path.join(home,'mods/custom-lavish/production-host.js'));
put('mods/custom-lavish/host.js',`export * from './production-host.js';import {exec as nativeExec} from './production-host.js';export const exec=(cmd,args,options)=>args?.[0]?.endsWith('/lavish/files.cjs')&&args[1]==='pick'?Promise.resolve({code:0,stdout:${JSON.stringify(JSON.stringify(imageSelection))}}):args?.[0]?.endsWith('/lavish/files.cjs')&&args[1]==='save-open'?Promise.resolve({code:0,stdout:${JSON.stringify(JSON.stringify(exportSelection))}}):nativeExec(cmd,args,options);`);
const conversation=path.join(home,'mods/custom-lavish');fs.renameSync(path.join(conversation,'main.js'),path.join(conversation,'production.js'));
put('mods/custom-lavish/main.js',`import Conversation from './production.js';import {chooseMenu,openSessionDialog,copyReview} from './menu.js';import {setShared,nextCommand} from './host.js';export default class Proof extends Conversation{init(p,cx){super.init(p,cx);cx.timer.every(250,()=>setShared('fixture.conversation',{pane:this.record?.pane,busy:this.busy,controlBusy:this.controlBusy,draft:this.input.value(),dirty:this.dirty,error:this.error,snapshot:this.snapshot,menuNotice:this.menuNotice,dialogKind:this.dialog?.kind,publishOutcome:this.publishResult?.outcome,at:Date.now()}));cx.spawn(async cx=>{for(;;){const c=(await nextCommand()).split('.').pop();if(c==='proof-compose'){this.input.set_value('Native first deliverable feedback');this.dirty=true;this.tick(cx);}if(c==='proof-menu'){this.options={key:this.record.token,token:this.record.token,file:this.snapshot.file};cx.notify();}if(c==='proof-copy')copyReview(this,this.snapshot.file,cx);if(c==='proof-snapshot')chooseMenu(this,'snapshot',cx);if(c==='proof-reload')chooseMenu(this,'reload',cx);if(c==='proof-export')chooseMenu(this,'export',cx);if(c==='proof-publish')openSessionDialog(this,'publish',cx);if(c==='proof-confirm')this.dialog?.confirm?.();if(c==='proof-dialog-close')this.dialog?.close?.();if(c==='proof-end-menu')openSessionDialog(this,'end',cx);if(c==='proof-annotate')this.action('annotation',{enabled:true},cx);if(c==='proof-attach')this.attachImages(cx);if(c==='proof-send')this.send(false,cx);if(c==='proof-compose-end'){this.input.set_value('Native final feedback');this.dirty=true;this.tick(cx);}if(c==='proof-send-end')this.send(true,cx);}});}}`);
const browser=path.join(home,'mods/custom-browser');fs.renameSync(path.join(browser,'main.js'),path.join(browser,'production.js'));
put('mods/custom-browser/main.js',`import Browser from './production.js';import {setShared,shared} from './host.js';export default class Proof extends Browser{init(p,cx){super.init(p,cx);cx.timer.every(500,()=>setShared('fixture.browser.'+this.pane,{state:this.state,url:this.url,error:this.error,reviewError:this.reviewError,reviewActive:this.reviewActive,binding:this.reviewBinding?{pane:this.reviewBinding.pane,generation:this.reviewBinding.generation,port:this.reviewBinding.port,tokenLength:this.reviewBinding.token?.length}:null,records:(()=>{try{return Object.values(shared('custom.lavish.tabs')??{}).map(r=>({pane:r.pane,ready:r.ready,generation:r.generation,expires:r.expires,now:Date.now()}));}catch(e){return String(e);}})(),frames:this.fps.total,at:Date.now()}));}}`);
put('mods/custom-confirm/main.js',`import {View,div} from 'gpui-kit';export default class Blank extends View{render(){return div().child('Ordinary contextual fallback fixture');}}`);
const nativeInput=(action,text='')=>{assert.equal(state()['fixture.panel'].active,'conversation');const command=action==='compose'?(text.includes('final')?'proof-compose-end':'proof-compose'):action==='end'?'proof-send-end':'proof-send';app(['do',`custom-lavish.${command}`]);(receipt.nativeInputs??=[]).push({action,mechanism:'shown-mod command to native view; not OS keyboard injection'});};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const wait=async(fn,ms=30000)=>{for(let n=0;n<ms/250;n++){try{const result=fn();if(result)return result;}catch{}await sleep(250);}throw Error('Native Lavish proof timed out');};
const app=args=>execFileSync(appBin,args,{env,encoding:'utf8',timeout:20000});
const state=()=>JSON.parse(fs.readFileSync(path.join(home,'shared.json'),'utf8'));
const cli=path.join(pkg,'dist/cli.mjs'),file=path.join(root,'artifact.html');fs.writeFileSync(file,'<!doctype html><html style="background:#f8fafc"><meta charset="utf-8"><title>Lavish native first slice</title><body style="font:20px sans-serif;padding:32px;color:#172634"><h1>Artifact only</h1><p>This is a disposable Lavish review inside Herdr.</p><p>The Conversation at right uses the same session API as the web editor.</p></body></html>');
const lavishEnv={...process.env,LAVISH_AXI_HOST:'127.0.0.1',LAVISH_AXI_LINK_HOST:'127.0.0.1',LAVISH_AXI_PORT:'4387',LAVISH_AXI_STATE_DIR:path.join(root,'lavish-state'),LAVISH_AXI_NO_OPEN:'1',LAVISH_AXI_TELEMETRY:'0',DO_NOT_TRACK:'1'};
const request=(route,body)=>fetch('http://127.0.0.1:4387'+route,{method:body?'POST':'GET',headers:{'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(3000)});
// Never attach to or replace a person's running Lavish server.
const reserve=net.createServer();await new Promise((resolve,reject)=>{reserve.once('error',reject);reserve.listen(4387,'127.0.0.1',resolve);});await new Promise(r=>reserve.close(r));
const lavishLog=fs.openSync(path.join(root,'lavish.log'),'w'),lavish=spawn(process.execPath,[cli,'server','--port','4387'],{env:lavishEnv,windowsHide:true,stdio:['ignore',lavishLog,lavishLog]});
const receipt={root,appBin,appSha256:sha(fs.readFileSync(appBin)),lavishPid:lavish.pid,sourceHashes:Object.fromEntries(['src/plugins/lavish/mod/main.js','src/plugins/lavish/mod/menu.js','src/services/lavish/files.cjs','src/plugins/lavish/plugin.js','src/services/lavish/adapter.cjs','src/services/browser/service.cjs'].map(p=>[p,sha(fs.readFileSync(path.join(project,p)))]))};
let child,log,topology,info,owner,ownsHealth=false;
const shot=name=>{app(['shot',path.join(root,name+'.png')]);};
try{
 for(let n=0;n<100;n++){try{if((await request('/health')).ok)break;}catch{}await sleep(100);}
 const health=await(await request('/health')).json();assert.equal(health.version,'0.1.96');assert.equal(path.resolve(health.state_dir).toLowerCase(),path.join(root,'lavish-state').toLowerCase());assert.equal(lavish.exitCode,null);ownsHealth=true;
 const created=await(await request('/api/sessions',{file})).json();receipt.session=created.key;
 execFileSync(core,['server','start'],{env,encoding:'utf8',timeout:15000});
 log=fs.openSync(path.join(root,'app.log'),'w');child=spawn(appBin,[],{env,stdio:['ignore',log,log]});receipt.appPid=child.pid;
 await wait(()=>{try{app(['status']);return true;}catch{return false;}});
 execFileSync(core,['ls','--json'],{env,encoding:'utf8',timeout:10000});await sleep(1000);
 app(['do','space.new',JSON.stringify({name:'Lavish proof',argv:[process.execPath,'-e','setTimeout(()=>{},300000)']})]);topology=JSON.parse(app(['ls']));receipt.seedTopology=topology;
 const terminal=topology.spaces[0].tabs.flatMap(t=>t.terminals??[])[0].terminal;
 execFileSync(core,['label',terminal,`custom.preview.url=${created.url}`,'custom.preview.label=Lavish',`custom.preview.open=${Date.now()}`],{env,encoding:'utf8',timeout:10000});
 await wait(()=>state()['fixture.conversation']?.snapshot?.key===created.key,15000);
 await wait(()=>state()['fixture.conversation']?.busy===false&&Object.values(state()).some(v=>v?.reviewActive&&v?.frames>5));
 await sleep(2500);assert.equal(state()['fixture.panel'].active,'conversation');assert.ok(state()['fixture.panel'].roles.some(p=>p.role==='Lavish'));shot('first-deliverable');receipt.nativeRoute=true;receipt.nativeChip=true;receipt.initial=state()['fixture.conversation'];const reviewPane=receipt.initial.pane;
 info=JSON.parse(fs.readFileSync(path.join(home,'data/browser/service.json'),'utf8'));owner=JSON.parse(fs.readFileSync(path.join(home,'data/browser/owner.json'),'utf8'));receipt.servicePid=info.pid;receipt.browserPid=owner.browserPid;receipt.browser=info.browserVersion;
 // A second source-label request focuses the same native Browser pane rather than making another reviewer.
 const before=JSON.parse(app(['ls']));execFileSync(core,['label',terminal,`custom.preview.open=${Date.now()}`],{env,encoding:'utf8',timeout:10000});await sleep(3000);assert.equal(JSON.parse(app(['ls'])).spaces[0].tabs.length,before.spaces[0].tabs.length);receipt.reusedTab=true;
 app(['do','custom-lavish.proof-annotate']);await wait(()=>state()['fixture.conversation']?.snapshot?.annotation===true);receipt.nativeAnnotate=true;
 app(['do','custom-lavish.proof-attach']);await wait(()=>state()['fixture.conversation']?.snapshot?.attachments.some(r=>r.status==='ready'));receipt.nativeImageReady=true;shot('annotate-and-image');
 app(['do','custom-lavish.proof-menu']);await sleep(600);shot('conversation-menu');
 app(['do','custom-lavish.proof-copy']);await wait(()=>state()['fixture.conversation']?.menuNotice==='Copied');receipt.pathCopy=true;
 app(['do','custom-lavish.proof-snapshot']);await sleep(1000);assert.equal(state()['fixture.conversation'].error,null);receipt.snapshotCopy=true;
 app(['do','custom-lavish.proof-reload']);await sleep(1200);assert.equal(state()['fixture.conversation'].snapshot.attachments[0].status,'ready');receipt.nativeReload=true;
 app(['do','custom-lavish.proof-export']);await wait(()=>fs.existsSync(exportPath));assert.match(fs.readFileSync(exportPath,'utf8'),/Artifact only/);await wait(()=>!state()['fixture.conversation']?.controlBusy);receipt.nativeExport=true;
 app(['do','custom-lavish.proof-publish']);await wait(()=>state()['fixture.conversation']?.dialogKind==='publish');await sleep(500);shot('publish-disclosure');app(['do','custom-lavish.proof-confirm']);await wait(()=>state()['fixture.conversation']?.publishOutcome==='published');shot('publish-stub-result');assert.ok(!fs.readFileSync(path.join(home,'shared.json'),'utf8').includes('fixture-one-time-key'));assert.ok(!fs.readFileSync(path.join(home,'shared.json'),'utf8').includes('fixture-password'));receipt.nativePublishStub=true;app(['do','custom-lavish.proof-dialog-close']);
 nativeInput('compose','Native first deliverable feedback');await wait(()=>state()['fixture.conversation']?.snapshot?.draft==='Native first deliverable feedback'&&!state()['fixture.conversation'].busy);
 nativeInput('send');await wait(()=>state()['fixture.conversation']?.snapshot?.chat.some(r=>r.text==='Native first deliverable feedback'));
 const poll=execFileSync(process.execPath,[cli,'poll',file,'--timeout-ms','3000'],{env:lavishEnv,encoding:'utf8',timeout:10000});assert.match(poll,/Native first deliverable feedback/);assert.match(poll,/native-proof.png/);receipt.nativeImageDelivered=true;receipt.firstPoll=true;
 execFileSync(process.execPath,[cli,'reply',file,'--agent-reply','Agent reply in native Conversation'],{env:lavishEnv,encoding:'utf8',timeout:10000});
 await wait(()=>state()['fixture.conversation']?.snapshot?.chat.some(r=>r.role==='agent'&&r.text==='Agent reply in native Conversation'));shot('send-and-receive');receipt.reply=true;
 const secondFile=path.join(root,'second.html');fs.writeFileSync(secondFile,'<!doctype html><html style="background:white"><title>Independent review</title><p>Second disposable artifact</p></html>');
 const second=await(await request('/api/sessions',{file:secondFile})).json();await request('/api/'+second.key+'/agent-reply',{text:'Second session only'});
 execFileSync(core,['label',terminal,`custom.preview.url=${second.url}`,`custom.preview.open=${Date.now()}`],{env,encoding:'utf8',timeout:10000});
 await wait(()=>state()['fixture.conversation']?.snapshot?.key===second.key);assert.ok(!state()['fixture.conversation'].snapshot.chat.some(r=>r.text==='Native first deliverable feedback'));shot('second-session');receipt.sessionIsolation=true;
 app(['do','custom-lavish.proof-end-menu']);await sleep(500);shot('end-confirmation');app(['do','custom-lavish.proof-confirm']);await wait(()=>state()['fixture.conversation']?.snapshot?.ended===true);receipt.nativeEndWithoutSend=true;
 // An ordinary Browser tab projects Bookmarks, returning to the review restores Conversation.
 app(['do','tab.new',JSON.stringify({mod:'custom-browser'})]);await sleep(2500);shot('ordinary-browser');
 assert.equal(state()['fixture.panel'].active,'bookmarks');assert.equal(state()['fixture.panel'].roles.filter(p=>p.role==='Lavish').length,2);receipt.ordinaryBrowser=true;
 const seedPane=topology.spaces[0].tabs[0].terminals[0].pane;
 app(['do','custom-workspace-chrome.proof-default-git']);await sleep(300);app(['do','pane.focus',JSON.stringify({pane:seedPane})]);await wait(()=>state()['fixture.panel'].active==='changes'&&state()['fixture.panel'].hidden===true);
 app(['do','custom-workspace-chrome.proof-default-files']);await wait(()=>state()['fixture.panel'].active==='files'&&state()['fixture.panel'].hidden===true);receipt.nativeFilesGitDefaultRestoration=true;
 app(['do','pane.focus',JSON.stringify({pane:reviewPane})]);await wait(()=>state()['fixture.conversation']?.pane===reviewPane&&!state()['fixture.conversation'].busy);assert.equal(state()['fixture.conversation'].snapshot.key,created.key);
 nativeInput('compose','Native final feedback');await wait(()=>state()['fixture.conversation']?.snapshot?.draft==='Native final feedback'&&!state()['fixture.conversation'].busy);
 nativeInput('end');await wait(()=>state()['fixture.conversation']?.snapshot?.ended===true);const final=execFileSync(process.execPath,[cli,'poll',file,'--timeout-ms','3000'],{env:lavishEnv,encoding:'utf8',timeout:10000});assert.match(final,/Native final feedback/);assert.match(final,/ended_by: user/);receipt.finalPoll=true;shot('send-and-end');
 app(['do','custom-workspace-chrome.proof-lavish-off']);await wait(()=>state()['fixture.panel'].active==='bookmarks'&&!state()['fixture.panel'].roles.some(p=>p.role==='Lavish'));await sleep(1000);shot('lavish-disabled');receipt.disableNoReopen=true;
 receipt.status=JSON.parse(app(['status']));receipt.nativeErrors=fs.readFileSync(path.join(root,'app.log'),'utf8').split('\n').filter(line=>/render failed|previous render did not complete|child\(value\) expects|TypeError|SyntaxError|unhandled rejection|unknown option/.test(line));
 assert.equal(receipt.nativeErrors.length,0);assert.ok(!receipt.status.errors?.length);receipt.passed=true;
}catch(e){try{receipt.diagnostic=Object.fromEntries(Object.entries(state()).filter(([k])=>k.startsWith('fixture.')));}catch{}receipt.error=String(e.stack??e);receipt.commandOutput=String(e.stdout??'')+String(e.stderr??'');try{shot('failure');}catch{}process.exitCode=1;}
finally{
 try{info??=JSON.parse(fs.readFileSync(path.join(home,'data/browser/service.json'),'utf8'));owner??=JSON.parse(fs.readFileSync(path.join(home,'data/browser/owner.json'),'utf8'));}catch{}
 try{app(['do','custom-workspace-chrome.proof-disable']);await wait(()=>!fs.existsSync(path.join(home,'data/browser/service.json')),15000);}catch{}
 try{app(['do','app.quit']);}catch{}await sleep(500);if(child?.exitCode===null){child.kill();await sleep(500);}receipt.appStopped=!child||child.exitCode!==null;
 const alive=pid=>{try{process.kill(pid,0);return true;}catch{return false;}};
 if(info&&owner&&info.owner===owner.owner&&alive(info.pid)){
   let socket;try{socket=new WebSocket(`ws://127.0.0.1:${info.port}`);socket.on('error',()=>{});const timeout=setTimeout(()=>socket.terminate(),3000);try{await once(socket,'open');const auth=once(socket,'message');socket.send(JSON.stringify({auth:info.capability}));await auth;socket.send(JSON.stringify({id:1,op:'sync',args:{enabled:false,panes:[]}}));await once(socket,'close');}finally{clearTimeout(timeout);}}catch{}finally{socket?.terminate();}
   await sleep(2500);if(alive(info.pid))await sleep(46000);
 }
 receipt.serviceStopped=!info||!alive(info.pid);receipt.browserStopped=!owner?.browserPid||!alive(owner.browserPid);
 try{for(const space of topology?.spaces??[])for(const tab of space.tabs??[])for(const terminal of tab.terminals??[])execFileSync(core,['kill',terminal.terminal],{env,encoding:'utf8',timeout:10000});receipt.seedStopped=true;}catch{}
 try{execFileSync(core,['server','stop'],{env,encoding:'utf8',timeout:10000});receipt.coreStopped=true;}catch{}
 if(lavish.exitCode===null){try{if(ownsHealth)await request('/shutdown',{});}catch{}await sleep(700);if(lavish.exitCode===null)lavish.kill();}await sleep(300);receipt.lavishStopped=lavish.exitCode!==null;
 if(log!==undefined)fs.closeSync(log);fs.closeSync(lavishLog);fs.writeFileSync(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));
}
console.log(JSON.stringify(receipt,null,2));if(!receipt.passed||!receipt.appStopped||!receipt.serviceStopped||!receipt.browserStopped||!receipt.lavishStopped)process.exitCode=1;
