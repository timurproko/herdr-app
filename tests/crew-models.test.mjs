import assert from 'node:assert/strict';
import { element, formsHarness, words } from './support/plugin-forms.mjs';
import { find } from './support/choice-menu.mjs';

const worker = (model,accountRef=null) => ({harness:'claude',model,accountRef,effort:'auto',floor:null,quotaFamily:null});
const list = (...profiles) => ({effort:'medium',profiles});
const global = {default:list({...worker('unlisted','ref2'),floor:37,effort:'high'},worker('opus','ref1')),roles:{},projects:{},
  rules:[{number:1,when:'Design: visuals',why:'[private]',use:list(worker('sonnet'))}],
  levels:{hard:{roles:{},projects:{demo:{roles:{ship:list(worker('special'))}}}}}};
const policy = {global,coordinators:[],coordinatorLaunch:{preferred:{harness:'claude',model:'opus',accountRef:'auto'},backups:[],effort:'high'}};
const calls = [];
const replies = {
  '--capabilities':{capability:'dispatch',explicitHome:true,actions:['read','catalog','preview','apply','restore'],coordinator:['inspect','plan','launch']},
  read:{policy,policyVersion:1,projects:['demo']},
  catalog:{accounts:['one','two'].map((suffix,i)=>({accountRef:`ref${i+1}`,availability:'saved',label:`sample@${suffix}.invalid`})),
    quota:[],models:[{harness:'claude',provider:'anthropic',model:'opus',coordinator:'supported'}],harnesses:[]},
  inspect:{running:{state:'live',harness:'claude',accountRef:'ref1'}},
  plan:{mode:'managed',candidates:[],next:null,blocked:{code:'claude-account-required'}},
};
let during, offline = false, absent = false;
const h = await formsHarness({exec:async (name,args,options)=>{
  const command = args.slice(args.indexOf('--')+1), verb = command[0]==='coordinator'?command[1]:command[2];
  calls.push({verb,command,machine:options.on});
  during?.(verb);
  if (offline) throw Error('private transport error');
  if (absent) return {code:67};
  return {code:0,stdout:JSON.stringify({root:'/fake/home',reply:{version:1,ok:true,revision:'r1',...replies[verb]}})};
}},null,{'ui.js':'src/ui/ui.js'});
const {ui,registry,view,cx,flush}=h, plugin=registry.pluginById('crew');
registry.setPluginEnabled(plugin,true);
view.section='plugins';ui.initPlugins(view,cx,'crew');
const render=()=>ui.pluginTextPage(view,{},cx), show=()=>words(render()), open=()=>h.click('st-plugin-crew-models');
const entry=find(h.render(),'st-plugin-crew-models');
registry.setPluginEnabled(plugin,false);
assert.ok(!find(h.render(),'st-plugin-crew-models'));entry.attrs.on_click[0]({},cx);
registry.setPluginEnabled(plugin,true);
view.pluginChecks.crew={items:[{unavailable:{detail:'Unavailable'}}]};
assert.ok(!find(h.render(),'st-plugin-crew-models'));entry.attrs.on_click[0]({},cx);
assert.equal(view.modelPage,null);delete view.pluginChecks.crew;
const writes=h.writes.length;
assert.equal(calls.length,0);
open();await flush();
assert.deepEqual(calls.map(c=>c.verb),['--capabilities','read','catalog','inspect','plan']);
assert.ok(calls.slice(1).every(c=>c.command.includes('/fake/home')&&!c.command.includes('--refresh')));
assert.ok(show().includes('Pick a Claude account for the coordinator'));
assert.doesNotMatch(show().join(' '),/Running:|Model unknown|Next start:/);
assert.match(show().join(' '),/unlisted.*sample \(2\).*opus.*sample \(1\).*Design/);
const session=view.modelPage.session;
assert.equal(session.content.next,'Pick a Claude account for the coordinator');
assert.doesNotMatch(show().join(' '),/@|ref1|ref2/);
assert.deepEqual(Array.from(session.content.groups,g=>g.label),['On demand','Hard','Normal','Design','Simple']);
assert.equal(session.changes.length,0);
assert.deepEqual(session.content.groups[2].rows.map(r=>r[1]).join(','),'unlisted,opus');
assert.deepEqual([...session.content.columns],['#','Model','Account','Floor','Effort']);
assert.deepEqual([...session.content.groups[2].rows[0]],['1','unlisted','sample (2)','37%','High']);
function checkAccount(cell,label){
  assert.deepEqual(words(cell),[label]);
  assert.ok(cell.attrs.justify_start);assert.equal(cell.attrs.px[0],0);
}
function checkHeading(tree){
  const inset=find(h.render(),'st-plugins-page').attrs.pr[0];
  assert.equal(tree.attrs.pl[0],inset);
  assert.equal(tree.attrs.pr[0],inset+16,'Plugins inset plus shared scrollbar gutter');
  for(const child of tree.kids.slice(1,4))assert.ok(child.attrs.w_full);
  for(const gi of [0,1,4]){
    const empty=find(tree,`model-group-${gi}`);
    assert.equal(empty.kids.length,1);
    assert.ok(find(empty,`group-${gi}-add`)&&find(empty,`group-${gi}-effort`));
    assert.ok(empty.attrs.on_mouse_up&&empty.attrs.on_mouse_move);
  }
  assert.doesNotMatch(words(tree).join(' '),/Uses inherited choices|No saved picks/);
  const row=find(tree,'model-2-0');
  assert.doesNotMatch(words(row).join(' '),/claude|Next ·|Unknown/);
  assert.ok(!words(tree).includes('Quota left'));
  if(view.modelPage.narrow)assert.equal(row.kids[0].kids.length,3);
  else {
    assert.equal(row.kids.length,6); // grip plus five columns
    const header=find(tree,'model-group-2').kids[1];
    assert.deepEqual(words(header),[...session.content.columns]);
    assert.deepEqual(header.kids.map(cell=>cell.attrs.w?.[0]),row.kids.slice(1).map(cell=>cell.attrs.w?.[0]));
  }
  checkAccount(find(row,'model-2-0-login'),'sample (2)');
  assert.deepEqual(words(find(row,'model-2-0-floor')),['37%']);
  assert.deepEqual(words(find(row,'model-2-0-effort')),['High']);
  assert.ok(words(tree).includes('Coordinator'));
  const fields=tree.kids[1].kids.slice(1,view.modelPage.narrow?3:2).flatMap(line=>line.kids);
  const reference=find(row,'model-2-0-effort');
  for(const [i,id] of ['model-primary','model-login','model-reason'].entries()){
    const label=['Model','Account','Effort'][i], trigger=find(fields[i].kids[1],id);
    assert.deepEqual(words(fields[i].kids[0]),[label]);
    assert.equal(trigger.attrs.accessibility_label[0],label);
    for(const attr of ['h','px','gap','text_size'])assert.deepEqual(trigger.attrs[attr],reference.attrs[attr]);
    assert.deepEqual(trigger.kids.at(-1).attrs.size,reference.kids.at(-1).attrs.size);
  }
  assert.deepEqual(words(tree.kids[2]),['Workers']);
  assert.equal(tree.kids[2].kids[0].attrs.accessibility_label[0],'Workers');
  for(const [i,g] of session.content.groups.entries())assert.ok(words(tree.kids[3+i]).includes(g.label));
  assert.ok(find(tree.kids[3+session.content.groups.length],'model-unused'));
  assert.doesNotMatch(words(tree).join(' '),/New workers only|How Crew picks/);
  // Help was removed from Intelligence; it has no dialog entry point.
  assert.ok(!find(tree,'model-next')&&!find(tree,'model-help'));
  assert.ok(!words(tree).some(v=>v==='Next start'||v.startsWith('How it works')));
}
checkHeading(render());
render().attrs.on_size_change[0]({width:410},cx);assert.equal(view.modelPage.narrow,true);
checkHeading(render());
assert.ok(show().includes('unlisted'));
const page=view.modelPage, s=page.session;
const click=(tree,id)=>find(tree,id).attrs.on_click[0]({},cx);
for(const id of ['model-accounts','model-scope','model-jump','model-remove-scope'])assert.ok(!find(render(),id));
assert.ok(!show().includes('special'));
const menu=(tree,id)=>find(tree,id+'-popup').attrs.on_open_change[0](true,cx);
const options=(tree,id)=>find(tree,id+'-popup').attrs.content[0];
const overlay=()=>page.overlay({});
// Mount the page and its modal together through the ownership-checking fake,
// with the production controls (including native trigger/content slots).
const renderFrame=()=>element().child(render())
  .when(ui.pluginTextChanged(view),el=>el.child(ui.pluginTextActions(view,{})))
  .when(Boolean(view.modelPage.dialog),el=>el.child(view.modelPage.overlay({})));
const dialog=()=>find(renderFrame(),'model-dialog');
const expectDialog=(title,...ids)=>{
  const tree=dialog();
  assert.deepEqual(words(find(tree,'dialog-title')),[title]);
  assert.ok(find(tree,'model-editor-body').attrs.overflow_y_scroll);
  for(const id of ids)assert.ok(find(tree,id),`${title} renders ${id}`);
  return tree;
};
for(const width of [900,410]){
  render().attrs.on_size_change[0]({width},cx);
  click(renderFrame(),'rule-3');
  const first=expectDialog('Edit rule','model-input','model-save','model-remove');
  assert.equal(page.dialog.input.value(),'Design: visuals');
  page.dialog.input.set_value('A draft rule');
  const second=expectDialog('Edit rule','model-input','model-save','model-remove');
  assert.notEqual(find(first,'model-input'),find(second,'model-input'));
  click(second,'model-remove');
  click(expectDialog('Remove rule?','model-save'),'model-cancel');
  assert.equal(page.dialog,null);
  assert.equal(s.content.scope.rules[0].when,'Design: visuals');
  assert.equal(s.changes.length,0);
}
for(const width of [900,410]){
  render().attrs.on_size_change[0]({width},cx);
  const rowFrame=renderFrame(), model=find(rowFrame,'model-2-1-edit');
  const pointer={position:{x:1,y:1}};
  assert.match(words(model).join(' '),/Opus/i);
  model.mouse.left(pointer,cx);
  find(rowFrame,'model-2-1').attrs.on_mouse_up[1](pointer,cx);
  model.attrs.on_click[0](pointer,cx);
  const first=dialog(), second=dialog();
  for(const tree of [first,second]){
    assert.deepEqual(words(find(tree,'dialog-title')),['Edit model']);
    const viewport=find(tree,'model-editor-body');
    assert.ok(viewport.attrs.overflow_y_scroll);
    assert.ok(find(viewport,'model-account')&&find(viewport,'model-effort')&&find(viewport,'model-input'));
    assert.ok(find(tree,'model-save'));
  }
  assert.notEqual(find(first,'model-editor-body'),find(second,'model-editor-body'));
  for(const id of ['model-account','model-effort']){
    menu(dialog(),id);assert.ok(words(options(dialog(),id)).includes('Auto'));
  }
  click(dialog(),'model-cancel');assert.equal(page.dialog,null);
  assert.equal(s.changes.length,0);
}
for(const id of ['model-reason','group-2-effort','model-2-1-effort']){
  menu(renderFrame(),id);
  assert.ok(find(options(renderFrame(),id),`${id}-0`),`${id} opens its option rows`);
}
menu(renderFrame(),'model-login');
const loginWords=words(options(renderFrame(),'model-login'));
assert.ok(!loginWords.includes('Auto'));assert.ok(loginWords.includes('sample (1)'));
click(render(),'model-login-0');assert.equal(s.launch.preferred.accountRef,'ref1');
assert.ok(show().includes('Apply to update the next start.'));
assert.equal(page.leave(cx,()=>assert.fail('Cancel must not leave the page')),true);
click(expectDialog('Discard changes?','model-save'),'model-cancel');
assert.equal(s.launch.preferred.accountRef,'ref1');
click(renderFrame(),'model-order');
const firstOrder=dialog(), nextOrder=dialog();
for(const tree of [firstOrder,nextOrder]){
  assert.ok(words(tree).includes('Coordinator fallback order'));
  const viewport=find(tree,'model-editor-body');
  assert.ok(viewport.attrs.overflow_y_scroll&&find(viewport,'model-backup')&&find(viewport,'backup-add'));
  assert.ok(find(tree,'model-save'));
}
assert.notEqual(find(firstOrder,'model-backup'),find(nextOrder,'model-backup'));
menu(overlay(),'model-backup');click(overlay(),'model-backup-0');
assert.equal(find(overlay(),'backup-add').attrs.disabled[0],true);
menu(overlay(),'model-backup-account');click(overlay(),'model-backup-account-1');
click(overlay(),'backup-add');click(overlay(),'model-save');
assert.deepEqual({...s.launch.backups[0]},{harness:'claude',model:'opus',accountRef:'ref2'});
click(renderFrame(),'model-order');
menu(expectDialog('Coordinator fallback order','backup-login-0'),'backup-login-0');
assert.ok(words(options(dialog(),'backup-login-0')).includes('sample (2)'));
click(dialog(),'model-cancel');
assert.equal(s.backups([...s.launch.backups,...s.launch.backups]),'That choice is already in the list.');
s.setLaunch({preferred:'auto'});assert.match(s.backups([]),/Auto/);
click(render(),'model-2-0-login');assert.equal(page.dialog.kind,'edit');page.escape(cx);
click(render(),'model-2-0-edit');menu(overlay(),'model-account');assert.ok(words(options(overlay(),'model-account')).includes('Auto'));
click(overlay(),'model-account-0');page.dialog.input.set_value('0');click(overlay(),'model-save');
assert.equal(s.content.groups[2].list.profiles[0].floor,0);assert.equal(s.content.groups[2].list.profiles[0].accountRef,null);
const grip=find(render(),'model-2-0-move');grip.attrs.on_key_down[0]({key:'down',modifiers:{alt:true}},cx);
assert.equal(s.content.groups[2].rows[1][1],'unlisted');
const press=find(render(),'model-2-1-move').attrs.on_mouse_down[1];press({position:{x:1,y:1}},cx);
const target=find(render(),'model-group-1'), over={position:{x:1,y:20},modifiers:{alt:true}};
target.attrs.on_mouse_move[0](over,cx);target.attrs.on_mouse_up[1](over,cx);
assert.equal(s.content.groups[2].rows.length,2);assert.equal(s.content.groups[1].rows[0][1],'unlisted');
assert.match(s.move(2,1,1,1),/already/);assert.equal(s.content.groups[2].rows.length,2);
s.effort(1,'low');assert.equal(s.content.groups[2].effort,'Medium');
s.move(1,0,4,0);assert.equal(s.content.groups[1].list,undefined);assert.equal(s.content.groups[4].rows.length,1);
click(render(),'group-0-add');assert.ok(words(overlay()).includes('Add model'));page.dialog.input.set_value('no result');assert.match(words(overlay()).join(' '),/No matching/);
click(overlay(),'model-custom');
menu(expectDialog('Enter model ID','model-agent','model-input','model-save'),'model-agent');
assert.ok(find(options(dialog(),'model-agent'),'model-agent-0'));
page.dialog.input.set_value('provider/custom');click(dialog(),'model-save');click(expectDialog('Add model','model-input'),'model-save');
assert.equal(s.content.groups[0].rows[0][1],'provider/custom');
assert.equal(s.content.groups[0].list.profiles[0].harness,'a1');
assert.equal(s.changes.find(c=>c.scope?.level==='on-demand').list.profiles[0].model,'provider/custom');
checkAccount(find(render(),'model-0-0-login'),'Provider login');
assert.equal(s.content.groups[2].list.profiles[1].harness,'claude');
assert.ok(!find(render(),'model-new-rule'));assert.ok(!show().includes('+ Add rule'));
click(render(),'rule-3');assert.ok(words(overlay()).includes('Edit rule'));
page.dialog.input.set_value('Changed');click(overlay(),'model-save');
assert.deepEqual(Object.keys(s.changes.find(c=>c.op==='set-rule').rule),['when']);
assert.ok(s.changes.every(c=>!c.coordinatorRef && !c.scope?.project && !c.scope?.role));
assert.equal(s.facts.saved.policy.global.levels.hard.projects.demo.roles.ship.profiles[0].model,'special');
assert.equal(calls.length,5,'No edit or search requests');
const observation=(model,accountRef,status,remaining)=>({harness:'claude',model,accountRef,provider:'anthropic',observedAt:new Date().toISOString(),status,remaining});
replies.catalog.quota=[observation('opus','ref1','ok',15),observation('unlisted','ref2','exhausted',0)];
s.edit(2,0,{...s.content.groups[2].list.profiles[0],floor:20});
await s.refresh();assert.ok(calls.every(c=>!c.command.includes('--refresh')));
assert.equal(s.content.groups[2].effective.sequence.join(','),'1,0','Auto does not borrow a pinned account quota');
for(const state of ['exhausted','unavailable','signed-out']){
  replies.catalog.quota=[observation('opus','ref1',state,null)];await s.refresh();assert.equal(s.content.groups[2].effective.sequence.join(','),'1');
}
replies.catalog.quota=[{...observation('opus','ref1','exhausted',0),observedAt:new Date(Date.now()-121000).toISOString()}];
await s.refresh();assert.equal(s.content.groups[2].effective.sequence.join(','),'0,1','Expired evidence is ignored');
click(renderFrame(),'model-reset');
click(expectDialog('Reset to starting levels?','model-save'),'model-save');
assert.equal(s.facts.saved.policy.global.levels.hard.projects.demo.roles.ship.profiles[0].model,'special');
assert.ok(!s.changes.some(c=>c.op==='set-list'||c.op==='set-rule'));
assert.equal(h.writes.length,writes);
view.settingsMachine='other';view.modelPage.switchMachine(cx);await flush();
assert.equal(calls.at(-1).machine,'other');
assert.ok(show().includes('sample (1)'));assert.doesNotMatch(show().join(' '),/@|ref1|ref2/);
const close=()=>ui.closePluginTextPage(view);
close();assert.equal(ui.pluginTextOpen(view),false);
global.levels.hard.default=list(worker('hard-only'));
open();await flush();
const moving=view.modelPage;
find(render(),'model-1-0-move').attrs.on_key_down[0]({key:'enter'},cx);
assert.deepEqual(words(find(expectDialog('Move or copy','model-copy','model-save'),'model-target')),['Normal']);
menu(dialog(),'model-target');assert.ok(find(options(dialog(),'model-target'),'model-target-0'));
click(dialog(),'model-save');
const moves=moving.session.changes.filter(c=>c.op==='set-list');
assert.equal(moves.length,2);
assert.equal(moves.find(c=>c.scope.level==='hard').list,null);
assert.equal(moves.find(c=>!c.scope.level).list.profiles.at(-1).model,'hard-only');
assert.ok(!moves.some(c=>c.scope.level==='on-demand'));
close();delete global.levels.hard.default;
const blockedPlan=replies.plan, storedLaunch=policy.coordinatorLaunch;
replies.plan={...blockedPlan,blocked:null};open();await flush();
assert.ok(show().includes('No usable choice. Review the coordinator choices.'));close();
const preferred={harness:'claude',model:'opus',accountRef:'ref1'}, backup={...preferred,accountRef:'ref2'};
policy.coordinatorLaunch={preferred,backups:[backup],effort:'auto'};
replies.catalog.models.push(
  {harness:'a1',provider:'openai-codex',model:'gpt-6.2-sol',coordinator:'supported'},
  {harness:'claude',provider:'anthropic',model:'claude-opus-4-7',coordinator:'supported'});
replies.plan={mode:'managed',blocked:null,next:1,candidates:[{...preferred,status:'skipped',reason:'signed-out'},{...backup,status:'next'}]};
open();await flush();
for(const width of [900,410]){
  render().attrs.on_size_change[0]({width},cx);
  const card=render().kids[1];
  assert.ok(find(card.kids[1],'model-primary'),'Fields immediately follow the heading, without a running row');
  const nodes=n=>n?.kids?[n,...n.kids.flatMap(nodes)]:[];
  assert.ok(!nodes(card).some(n=>n.attrs.rounded_full&&n.attrs.size?.[0]===7),'No live dot');
  assert.match(words(card.kids.at(-1)).join(' '),/signed out/,'No summary or spacer follows skipped reasons');
  assert.doesNotMatch(words(card).join(' '),/Running:|Next start:/);
}
const picker=dialog, draft=view.modelPage.session;
const pickModel=()=>click(render(),'model-primary');
pickModel();assert.ok(words(picker()).includes('Add model'));
assert.ok(find(picker(),'model-search')&&find(picker(),'model-editor-body').attrs.overflow_y_scroll);
assert.ok(words(picker()).includes('Enter model ID'));
click(picker(),'model-cancel');assert.equal(draft.changes.length,0);
const key=(root,id,key)=>find(root,id).attrs.on_key_down[0]({key},cx);
let focused;
const previousFocus=cx.focus_handle;
cx.focus_handle=()=>({focus(){focused=this;}});
key(render(),'model-primary','enter');
for(const id of ['model-profile','model-auto','model-pick-0']){
  const row=find(picker(),id);assert.equal(row.attrs.tab_index[0],0);assert.ok(row.attrs.focus);
}
key(picker(),'model-search','down');assert.equal(focused,find(picker(),'model-profile').attrs.track_focus[0]);
key(picker(),'model-profile','down');assert.equal(focused,find(picker(),'model-auto').attrs.track_focus[0]);
key(picker(),'model-auto','down');assert.equal(focused,find(picker(),'model-pick-0').attrs.track_focus[0]);
key(picker(),'model-pick-0','enter');assert.equal(view.modelPage.dialog,null);
cx.focus_handle=previousFocus;
assert.equal(draft.launch.preferred.model,'opus');assert.equal(draft.launch.preferred.accountRef,null);
assert.ok(draft.invalid);assert.equal(draft.launch.backups.length,1);
for(const width of [900,410]){
  render().attrs.on_size_change[0]({width},cx);
  for(const trigger of ['model-primary','group-4-add']){
    click(renderFrame(),trigger);
    const viewport=find(picker(),'model-editor-body');
    assert.deepEqual(words(find(picker(),'dialog-title')),['Add model']);
    assert.ok(viewport.kids.includes(find(viewport,'model-search')));
    assert.ok(viewport.kids.includes(find(viewport,'model-pick-0')));
    view.modelPage.dialog.input.set_value('anthropic/claude-opus-4-7');
    assert.ok(words(find(picker(),'model-pick-0')).some(v=>v.includes('Opus 4.7')),`${trigger} at ${width}px`);
    assert.ok(!find(picker(),'model-pick-1'));
    key(picker(),'model-pick-0','enter');
    if(trigger==='model-primary'){
      assert.deepEqual({...draft.launch.preferred},{harness:'claude',model:'claude-opus-4-7',accountRef:null});
    }else{
      assert.equal(view.modelPage.dialog.row.model,'claude-opus-4-7');
      assert.ok(find(dialog(),'model-input'),'Selecting a tier result renders its row editor');
      click(dialog(),'model-cancel');
    }
  }
}
key(render(),'model-primary','enter');
view.modelPage.dialog.input.set_value('openai-codex/gpt-6.2-sol');
assert.ok(words(find(picker(),'model-pick-0')).some(v=>v.includes('GPT-6.2 Sol')));
key(picker(),'model-search','down');key(picker(),'model-pick-0','enter');
assert.deepEqual({...draft.launch.preferred},{harness:'a1',provider:'openai-codex',model:'gpt-6.2-sol'});
pickModel();click(picker(),'model-custom');view.modelPage.dialog.input.set_value('provider/custom/v1');click(picker(),'model-save');
assert.deepEqual({...draft.launch.preferred},{harness:'a1',provider:'provider',model:'custom/v1'});
assert.deepEqual(Array.from(draft.changes,c=>c.op),['set-coordinator-launch']);
pickModel();click(picker(),'model-auto');assert.equal(draft.launch.preferred,'auto');
pickModel();click(picker(),'model-profile');assert.equal(draft.launch,null);
key(render(),'group-1-add','enter');key(picker(),'model-search','down');
key(picker(),'model-pick-1','enter');key(picker(),'model-save','enter');
assert.equal(draft.changes.find(c=>c.scope?.level==='hard').list.profiles[0].model,'openai-codex/gpt-6.2-sol');
close();replies.plan=blockedPlan;policy.coordinatorLaunch=storedLaunch;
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
const fresh=calls.length;
absent=true;open();await flush();assert.deepEqual(show(),['Set up the Crew home first.']);close();absent=false;
assert.deepEqual(calls.slice(fresh).map(c=>c.verb),['--capabilities']);
const saved=replies.read;
replies.read={ok:false,error:{code:'invalid-home',message:'raw private message'}};open();await flush();assert.match(show().join(''),/^Check the Crew home/);close();
for(const version of ['missing','legacy']) {
  replies.read={policyVersion:version,revision:version==='missing'?null:'r1',policy:{global:{...global,default:null,rules:[],levels:{}},coordinators:[],coordinatorLaunch:null}};
  for(const key of ['catalog','inspect','plan'])replies[key].revision=replies.read.revision;
  replies.plan.mode='legacy';open();await flush();assert.ok(show().includes('Profile settings'));assert.ok(!show().includes('opus'));assert.doesNotMatch(show().join(' '),/Next start:/);close();
}
replies.read=saved;
// Incomplete stored rules and empty lists do not invalidate unrelated edits.
global.rules=[{number:1,when:'Design',why:'',use:null},{number:2,when:'',why:'Hint',use:list()}];
global.levels.hard.default={effort:'high',profiles:[]};
global.default=list();
open();await flush();const sparse=view.modelPage.session;
assert.ok(show().includes('Design'));assert.ok(show().includes('Rule 2'));
assert.equal(find(render(),'model-group-2').kids.length,1);
assert.ok(show().includes('Add a model to keep this rule.'));
assert.ok(!find(render(),'model-original'));assert.ok(find(render(),'model-reset'));
assert.equal(sparse.changes.length,0);assert.equal(sparse.invalid,null);
sparse.effort(1,'low');assert.equal(sparse.changes.length,1);assert.equal(sparse.invalid,null);
assert.equal(sparse.changes[0].list.effort,'low');assert.equal(sparse.changes[0].list.profiles.length,0);
assert.match(sparse.rule(1,null),/last/);
sparse.rule(2,null);sparse.edit(3,-1,worker('opus'));assert.equal(sparse.invalid,null);
assert.equal(sparse.changes.find(c=>c.number===1).rule.use.profiles[0].model,'opus');
sparse.rule(1,null);assert.equal(sparse.changes.find(c=>c.number===1).rule,null);close();
global.rules=Array.from({length:100},(_,i)=>({number:i+1,when:`Design ${i}`,use:list(...Array.from({length:16},(_,j)=>worker(`row-${i}-${j}`)))}));
global.default.profiles=Array.from({length:128},(_,i)=>worker(`test-${i}`));
replies.catalog.models=Array.from({length:500},(_,i)=>({harness:'claude',provider:'anthropic',model:`m-${i}`}));
open();await flush();const before=calls.length;
const start=performance.now();const tree=render();const elapsed=performance.now()-start;
assert.ok(elapsed<50);assert.equal(words(tree).filter(x=>x.startsWith('test-')).length,16);
assert.equal(words(tree).filter(x=>x.startsWith('row-')).length,32);
const longPage=view.modelPage;
const unused=find(tree,'model-unused'),tier=find(tree,'model-group-0');
for(const key of ['p','gap','rounded','border_1','border_color','bg'])assert.deepEqual(unused.attrs[key],tier.attrs[key]);
assert.deepEqual(unused.kids[0].attrs,tier.kids[0].attrs);
assert.ok(words(unused).includes('Not in use · 500'));
click(unused,'model-more-unused');click(render(),'unused-0');
assert.equal(longPage.dialog.gi,2);assert.equal(longPage.dialog.row.model,'m-16');
assert.deepEqual(words(find(expectDialog('Add model','model-target','model-input'),'model-target')),['Normal']);
longPage.escape(cx);
longPage.scroll={offset:185};
click(tree,'group-0-add');
const modal=longPage.overlay({}), viewport=find(modal,'model-editor-body');
const frame=find(modal,'model-dialog').kids.find(child=>child.kids.includes(viewport));
assert.ok(viewport.attrs.overflow_y_scroll&&viewport.attrs.max_h&&viewport.kids[0].attrs.flex_none);
assert.ok(find(viewport,'model-pick-23'));
assert.equal(find(viewport,'model-more').attrs.tab_index[0],0);
key(modal,'model-more','enter');assert.ok(find(longPage.overlay({}),'model-pick-24'));
const rail=frame.kids.find(child=>child.attrs.target?.[0]==='model-editor-body');
assert.equal(rail.attrs.mode[0],'always');
assert.equal(viewport.attrs.on_scroll_wheel,undefined,'The native list handles the wheel first');
// Windowless host: wheel bubbles from the hit row. Native overflow consumes
// movement within its limits; an unhandled edge event reaches the page.
const listScroll={offset:0,max:600};
function wheel(target,delta){
  function path(node){
    if(node===target)return [node];
    for(const child of node.kids??[]){const hit=path(child);if(hit)return [...hit,node];}
  }
  for(const node of path(modal)){
    if(node.attrs.overflow_y_scroll){
      const next=Math.max(0,Math.min(listScroll.max,listScroll.offset+delta));
      if(next!==listScroll.offset){listScroll.offset=next;return;}
    }
    let stopped=false;
    node.attrs.on_scroll_wheel?.[0]({delta},{stop_propagation(){stopped=true;}});
    if(stopped)return;
  }
  longPage.scroll.offset+=delta;
}
const hit=find(viewport,'model-pick-0');
for(const [target,delta,expected] of [[hit,-40,0],[hit,40,40],[modal,40,40],[hit,600,600],[hit,40,600],[hit,-40,560],[modal,-40,560]]){
  wheel(target,delta);
  assert.equal(listScroll.offset,expected);
  assert.equal(longPage.scroll.offset,185,'Modal wheel must never reach the page');
}
click(modal,'model-cancel');assert.equal(longPage.dialog,null);assert.equal(longPage.scroll.offset,185);
click(tree,'rule-show-102');assert.ok(show().includes('row-99-15'));
click(render(),'rule-show-5');assert.equal(show().filter(x=>x.startsWith('row-')).length,48);assert.ok(!show().includes('row-99-15'));
assert.equal(calls.length,before);close();await flush();assert.equal(calls.length,before);
console.log(`PASS: passive, machine-scoped models; private labels, retirement and bounded VM render (${elapsed.toFixed(1)} ms)`);
