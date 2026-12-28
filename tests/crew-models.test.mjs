import assert from 'node:assert/strict';
import { formsHarness, find, words } from './support/plugin-forms.mjs';

const worker = (model,accountRef=null) => ({harness:'claude',model,accountRef,effort:'auto',floor:null,quotaFamily:null});
const list = (...profiles) => ({effort:'medium',profiles});
const global = {default:list(worker('unlisted','ref2'),worker('opus','ref1')),roles:{},projects:{},
  rules:[{number:1,when:'Design: visuals',why:'[private]',use:list(worker('sonnet'))}],
  levels:{hard:{roles:{},projects:{demo:{roles:{ship:list(worker('special'))}}}}}};
const policy = {global,coordinators:[],coordinatorLaunch:{preferred:{harness:'claude',model:'opus',accountRef:'auto'},backups:[],effort:'high'}};
const calls = [];
const replies = {
  '--capabilities':{capability:'dispatch',explicitHome:true,actions:['read','catalog','preview','apply','restore'],coordinator:['inspect','plan','launch']},
  read:{policy,policyVersion:1,projects:['demo']},
  catalog:{accounts:['one','two'].map((suffix,i)=>({accountRef:`ref${i+1}`,availability:'saved',label:`sample@${suffix}.invalid`})),
    quota:[],models:[],harnesses:[]},
  inspect:{running:{state:'live',harness:'claude',accountRef:'ref1'}},
  plan:{mode:'managed',candidates:[],next:null,blocked:{code:'claude-account-required'}},
};
let during, offline = false;
const h = await formsHarness({exec:async (name,args,options)=>{
  const command = args.slice(args.indexOf('--')+1), verb = command[0]==='coordinator'?command[1]:command[2];
  calls.push({verb,command,machine:options.on});
  during?.(verb);
  if (offline) throw Error('private transport error');
  return {code:0,stdout:JSON.stringify({root:'/fake/home',reply:{version:1,ok:true,revision:'r1',...replies[verb]}})};
}});
const {ui,registry,view,cx,flush}=h, plugin=registry.pluginById('crew');
registry.setPluginEnabled(plugin,true);
view.section='plugins';ui.initPlugins(view,cx,'crew');
const render=()=>ui.pluginTextPage(view,{}), show=()=>words(render()), open=()=>h.click('st-plugin-crew-models');
const writes=h.writes.length;
assert.equal(calls.length,0);
open();await flush();
assert.deepEqual(calls.map(c=>c.verb),['--capabilities','read','catalog','inspect','plan']);
assert.ok(calls.slice(1).every(c=>c.command.includes('/fake/home')&&!c.command.includes('--refresh')));
assert.ok(show().includes('Pick a Claude account for the coordinator'));
assert.match(show().join(' '),/sample \(1\).*Model unknown.*unlisted.*sample \(2\).*opus.*sample \(1\).*Design/);
assert.doesNotMatch(show().join(' '),/@|ref1|ref2/);
assert.deepEqual(view.modelPage.session.content.groups[0].rows.map(r=>r[1]).join(','),'unlisted,opus');
render().attrs.on_size_change[0]({width:410},cx);assert.equal(view.modelPage.narrow,true);
assert.ok(show().includes('unlisted'));
find(render(),'scope-1').attrs.on_click[0]({},cx);assert.ok(show().includes('special'));
assert.equal(h.writes.length,writes);
view.settingsMachine='other';view.modelPage.switchMachine(cx);await flush();
assert.equal(calls.at(-1).machine,'other');
const close=()=>ui.closePluginTextPage(view);
close();assert.equal(ui.pluginTextOpen(view),false);
for (const retire of [close,()=>registry.setPluginEnabled(plugin,false),()=>{view.settingsMachine='third';view.modelPage.switchMachine(cx);}]) {
  registry.setPluginEnabled(plugin,true);
  const before=calls.length;
  during=verb=>{if(verb==='read'){during=null;retire();}};
  open();await flush();
  assert.deepEqual(calls.slice(before,before+3).map(c=>c.verb),retire===close || !registry.pluginEnabled(plugin)?['--capabilities','read']:['--capabilities','read','--capabilities']);
  close();
}
const cap=replies['--capabilities'];replies['--capabilities']={version:2};open();await flush();
assert.deepEqual(show(),['Crew needs an update.']);close();replies['--capabilities']=cap;
offline=true;open();await flush();assert.deepEqual(show(),['This machine is unavailable.']);close();offline=false;
const saved=replies.read;
replies.read={ok:false,error:{code:'invalid-home',message:'raw private message'}};open();await flush();assert.match(show().join(''),/^Check the Crew home/);close();
for(const version of ['missing','legacy']) {
  replies.read={policyVersion:version,revision:version==='missing'?null:'r1',policy:{global:{...global,default:null,rules:[],levels:{}},coordinators:[],coordinatorLaunch:null}};
  for(const key of ['catalog','inspect','plan'])replies[key].revision=replies.read.revision;
  replies.plan.mode='legacy';open();await flush();assert.ok(show().includes('Profile settings'));assert.ok(!show().includes('opus'));close();
}
replies.read=saved;
global.default.profiles=Array.from({length:128},(_,i)=>worker(`test-${i}`));
replies.catalog.models=Array.from({length:500},(_,i)=>({harness:'claude',provider:'anthropic',model:`m-${i}`}));
open();await flush();const before=calls.length;
const start=performance.now();const tree=render();const elapsed=performance.now()-start;
assert.ok(elapsed<50);assert.equal(words(tree).filter(x=>x.startsWith('test-')).length,16);
assert.equal(calls.length,before);close();await flush();assert.equal(calls.length,before);
console.log(`PASS: passive, machine-scoped models; private labels, retirement and bounded VM render (${elapsed.toFixed(1)} ms)`);
