// Opt-in native footer sizing proof. Synthetic text only; no agents or network.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {build,project} from '../../tools/build.mjs';
import {deploy} from '../../tools/deploy.mjs';
if(process.argv.includes('--enrollment')){await import('./git-enrollment-native.mjs');process.exit(0);}
assert.ok(process.platform==='win32'&&process.argv.includes('--run'));
const arg=(key,fallback)=>process.argv.includes(key)?process.argv[process.argv.indexOf(key)+1]:fallback;
const output=path.resolve(arg('--output')),zoom=Number(arg('--zoom','1')),baseline=arg('--baseline',null);
assert.ok(path.relative(project,output).startsWith('..'));assert.ok([1,1.3].includes(zoom));
const appBin=path.resolve(process.env.HERDR_APP_BIN),core=path.join(process.env.LOCALAPPDATA,'Programs/herdr-core/herdr-core.exe');
const sha=x=>createHash('sha256').update(x).digest('hex'),archive=path.resolve(appBin,'../../app.tar.gz');
assert.equal(sha(fs.readFileSync(archive)),'e6e78e1bec1f47bd0d94dbc872a5670f4ac9c8f6740210b62365ab8b28f897c1');
assert.equal(sha(execFileSync(path.join(process.env.SystemRoot,'System32/tar.exe'),['-xOf',archive,'herdr-app/herdr-app.exe'],{maxBuffer:100*1024*1024})),sha(fs.readFileSync(appBin)));
fs.mkdirSync(output,{recursive:true});const root=fs.mkdtempSync(path.join(output,`notice-${baseline?'before':'after'}-${zoom}-`)),home=path.join(root,'home'),control=path.join(root,'control');
const env={...process.env,HERDR_APP_HOME:home,USERPROFILE:home,LOCALAPPDATA:path.join(root,'local'),APPDATA:path.join(root,'roam'),XDG_STATE_HOME:path.join(root,'state'),XDG_CONFIG_HOME:path.join(root,'config'),HC_SESSION:`notice-proof-${Date.now()}`,HERDR_APP_ID:'herdr-disposable-notice-proof',HERDR_RELEASES_URL:'http://127.0.0.1:1'};
for(const key of ['HC_TERMINAL_ID','HC_PARENT','HC_ADDRESS','HC_TERMINAL_SOCKET','HC_SCOPE','GH_TOKEN','GITHUB_TOKEN'])delete env[key];
fs.mkdirSync(env.LOCALAPPDATA,{recursive:true});
const put=(name,value)=>{const file=path.join(home,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,typeof value==='string'?value:JSON.stringify(value));};
deploy(build().output,home,{repair:false});
put('settings.json',{core,telemetry:false,zoom});put('update-notes.json',{last_run:'0.1.18',presented:['0.1.18']});
put('shared.json',{layout:'NoticeProof','frame.welcomed':'skipped','custom.plugins':{git:{enabled:true},files:{enabled:false},usage:{enabled:false},crew:{enabled:false}}});
put('layouts/NoticeProof.json',{id:'root',type:'row',theme:'Custom',titlebar:'system',children:[{id:'proof',type:'block',content:{mod:'custom-changes'}}]});
let source=baseline?execFileSync('git',['show',`${baseline}:src/plugins/git/mod/main.js`],{encoding:'utf8'}):fs.readFileSync(path.join(home,'mods/custom-changes/main.js'),'utf8');
// Only the Settings message text is substituted, so its original wrapping and
// card/container layout can also be measured with two and three lines.
source=source.replace("const text=kind==='repository'?'Add this repo in':'Set up Git in';","const text=this.proofText??'Set up Git in';")
  .replace("const text='Set up Git in';","const text=this.proofText??'Set up Git in';");
put('mods/custom-changes/changes-view.js',source);
fs.renameSync(path.join(home,'mods/custom-changes/host.js'),path.join(home,'mods/custom-changes/native-host.js'));
put('mods/custom-changes/host.js',`export * from './native-host.js';export const exec=()=>{throw Error('No IO');};export const hc=exec;export const run=exec;`);
put('mods/custom-changes/main.js',`import Changes from './changes-view.js';import {div} from 'gpui-kit';import {theme,readTextFile,setShared} from './host.js';
export default class Fixture extends Changes{
 init(p,cx){this.resetRepository();this.repo={name:'fixture/repo'};this.context='proof';this.phase=null;cx.timer.every(80,cx=>cx.spawn(async view=>{const phase=await readTextFile(${JSON.stringify(control)});if(phase!==this.phase){this.phase=phase;this.proof=JSON.parse(phase);view.notify();}for(const [key,size]of Object.entries(this.boxes??{}))setShared('fixture.notice.'+key,{phase:this.proof.name,...size});}));}
 record(key,size){this.boxes??={};this.boxes[key]=size;console.log('NOTICE_BOX '+JSON.stringify({phase:this.proof.name,key,...size}));setShared('fixture.notice.'+key,{phase:this.proof.name,...size});}
 render(cx){const t=theme();if(!this.proof)return div();this.proofText=this.proof.settings??'Add this repo in';const column=(id,footer)=>div().id(id+this.phase).w(390).h(500).flex_none().flex().flex_col().border_1().border_color(t.border).on_size_change(size=>this.measureNoticePanel(size,cx)).child(div().h(72).flex_none().p(8).child(id+' · '+this.proof.name)).child(div().flex_1().min_h(0).overflow_y_scrollbar().on_size_change(size=>this.record(id+'-list',size)).child(div().h(74).px(8).child('Synthetic pull request 1')).child(div().h(74).px(8).child('Synthetic pull request 2'))).child(footer.on_size_change(size=>this.record(id+'-footer',size)));
 const read=this.readNoticeFooter(t,(this.proof.notices??[{text:this.proof.text}]).map((n,i)=>({...n,id:'proof-message-'+i})));return div().size_full().bg(t.background).text_color(t.foreground).text_size(13).flex().gap(12).items_start().child(column('Read notice',read)).child(column('Settings notice',this.liveCIInfo(t,'setup')));}}
`);
const cases=[
 {name:'one',text:'GitHub is not responding. Retrying.'},
 {name:'two',text:'GitHub is not responding. Retrying. '.repeat(2).trim(),settings:'Add this repo in Settings to receive repository updates'},
 {name:'three',text:'GitHub is not responding. Retrying. '.repeat(4).trim(),settings:'Add this repo in Settings to receive live pull request updates'},
 ...['Could not read pull requests: GitHub rate limit exceeded','Sign in first: gh auth login','GitHub is unreachable','GitHub CLI (gh) is not installed','Repository or pull request is not accessible with the GitHub account','Pull request read interrupted; refresh to retry','owner/repo: Sign in first: gh auth login'].map((text,i)=>({name:'transient-'+i,text})),
 ...['Repository or pull request not found','No GitHub repository','Repository read interrupted; refresh to retry','owner/repo: Task PR history: Sign in first: gh auth login · PR #1','owner/repo: Could not read some pull requests (GitHub CLI unavailable; repository unavailable); refresh to retry'].map((text,i)=>({name:'scoped-'+i,text})),
 {name:'coordinator-mixed',notices:[{repository:'owner/one',text:'Sign in first: gh auth login · PR #1'},{repository:'owner/two',text:'Task PR history: GitHub CLI (gh) is not installed'},{repository:'owner/three',text:'Pull request read interrupted; refresh to retry'}]},
 {name:'capped',text:'owner/repo: Repository access denied. '.repeat(40)}];
fs.writeFileSync(control,JSON.stringify(cases[0]));const logfile=path.join(root,'app.log'),fd=fs.openSync(logfile,'w'),child=spawn(appBin,[],{env,stdio:['ignore',fd,fd]});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),app=args=>execFileSync(appBin,args,{env,encoding:'utf8',timeout:20000});
const receipt={zoom,baseline,home,pid:child.pid,mainSha256:sha(source),footerSha256:sha(fs.readFileSync(path.join(home,'mods/custom-changes/notice-footer.js'))),cases:[],synthetic:true};
try{
 for(const c of cases){fs.writeFileSync(control,JSON.stringify(c));let data;
  for(let n=0;n<150;n++){await sleep(100);assert.equal(child.exitCode,null);try{data=JSON.parse(fs.readFileSync(path.join(home,'shared.json')));if(data['fixture.notice.Read notice-footer']?.phase===c.name&&data['fixture.notice.Settings notice-footer']?.phase===c.name)break;}catch{}}
  await sleep(350);data=JSON.parse(fs.readFileSync(path.join(home,'shared.json')));const boxes=Object.fromEntries(Object.entries(data).filter(([key])=>key.startsWith('fixture.notice.')));assert.equal(boxes['fixture.notice.Read notice-footer']?.phase,c.name);
  receipt.cases.push({...c,boxes});if(['one','two','three','coordinator-mixed','capped'].includes(c.name))app(['shot',path.join(root,c.name+'.png')]);
 }
 if(!baseline){
  const h=(name,key='Read notice-footer')=>receipt.cases.find(c=>c.name===name).boxes['fixture.notice.'+key].height;
  assert.equal(h('one'),h('one','Settings notice-footer'),'One-line read and Settings cards have exactly the same native height');
  assert.ok(h('two')>h('one')&&h('three')>h('two'),'Wrapped two/three-line cards grow by their actual text');
  for(const name of ['two','three'])assert.equal(h(name),h(name,'Settings notice-footer'),'Equal line counts share equal native content height');
  assert.ok(h('three')<120*zoom&&h('capped')<=120*zoom,'Only genuinely long content reaches the cap');
 }
 receipt.status=JSON.parse(app(['status']));assert.deepEqual(receipt.status.errors,[]);
 assert.doesNotMatch(fs.readFileSync(logfile,'utf8'),/render failed|previous render did not complete|no scroll area|scroll area not found/i);
}finally{
 try{app(['do','app.quit']);}catch{}await sleep(700);if(child.exitCode===null){child.kill();await sleep(400);}receipt.stopped=child.exitCode!==null||child.signalCode!==null;
 try{receipt.coreStop=JSON.parse(execFileSync(core,['server','stop'],{env,encoding:'utf8',timeout:10000}));}catch(e){receipt.coreStop={code:e.status};}
 fs.closeSync(fd);fs.writeFileSync(path.join(root,'receipt.json'),JSON.stringify(receipt,null,2));assert.ok(receipt.stopped);assert.equal(receipt.coreStop.stopped,true);
}
console.log(JSON.stringify({root,stopped:receipt.stopped,coreStop:receipt.coreStop,cases:receipt.cases.map(c=>({name:c.name,read:c.boxes['fixture.notice.Read notice-footer'].height,settings:c.boxes['fixture.notice.Settings notice-footer'].height}))},null,2));
