import assert from 'node:assert/strict';
import { element, formsHarness, find, words } from './support/plugin-forms.mjs';

// Model the host handoff in memory. All identities, machines and receipts here
// are synthetic. No real process, home or account is touched.
const requests=[], handoffs=new Map(), codes=[], backups=['prior-receipt'], previewErrors=[];
let changed=true, revision=null, version='missing', during, lastPreview, refusePreview=false, failRead=false;
const routes=[{harness:'a1',provider:'openai-codex',model:'first',coordinator:'supported'}];
const policy={global:{default:null,roles:{},projects:{},rules:[],levels:{}},coordinators:[],coordinatorLaunch:null};
const h=await formsHarness({appHome:()=>'/fake',writeTextFile:async(path,text,expected)=>{
  assert.equal(handoffs.get(path)??null,expected);handoffs.set(path,text);
},exec:async(_name,args,options)=>{
  const file=handoffs.get(args[3]);let command=args.slice(3),body;
  if(file){
    const request=JSON.parse(file);handoffs.delete(args[3]);command=request.args;body=request.input&&JSON.parse(request.input);
    assert.ok(!args.join(' ').includes('secret-model'));assert.ok(!args.join(' ').includes('receipt-'));
    assert.equal(args[4],view.settingsMachine??'');assert.ok(!options.read);
  }
  const verb=command[0]==='coordinator'?command[1]:command[2];
  requests.push({verb,body,command});
  if(during) during(verb);
  if(body)assert.deepEqual(command.slice(-2),['--input','-']);
  const reply={version:1,ok:true,revision};
  if(verb==='--capabilities')Object.assign(reply,{capability:'dispatch',explicitHome:true,actions:['read','catalog','preview','apply'],coordinator:['inspect','plan','launch']});
  if(verb==='read' && failRead)throw Error('interrupted reread');
  if(verb==='read')Object.assign(reply,{policy,projects:[],policyVersion:version});
  if(verb==='catalog')Object.assign(reply,{accounts:[{accountRef:'saved',availability:'saved',label:'demo'}],models:routes,harnesses:[],quota:[]});
  if(verb==='inspect')reply.running={state:'inactive'};
  if(verb==='plan')Object.assign(reply,{mode:'legacy',candidates:[]});
  if(verb==='preview'){lastPreview=body;Object.assign(reply,{policy,changed:true});}
  if(verb==='preview'&&previewErrors.length)Object.assign(reply,{ok:false,error:{code:previewErrors.shift(),reason:'Sign in on this machine.'}});
  if(verb==='preview'&&refusePreview)return {code:0,stdout:JSON.stringify({root:'/fake/home',reply:{version:1,ok:false,error:{code:'invalid-change'}}})};
  assert.notEqual(verb,'restore');assert.ok(!command.includes('--backup'));
  if(verb==='apply'){
    const code=codes.shift();
    if(code==='unknown')throw Error('transport failed after submission');
    if(code)Object.assign(reply,{ok:false,error:{code,...(code==='verify-storage'?{backup:'receipt-unverified'}:{})}});
    else {
      assert.equal(body.expect,revision);
      assert.deepEqual(body,{expect:revision,changes:lastPreview.changes});
      if(changed){
        backups.push(`receipt-r${requests.length}`);
        revision=`r${requests.length}`;version=1;Object.assign(reply,{revision,backup:`receipt-${revision}`});
      }
      reply.changed=changed;
    }
  }
  return {code:0,stdout:JSON.stringify({root:'/fake/home',reply})};
}},null,{'ui.js':'src/ui/ui.js'});
const {view,ui,cx,registry,flush}=h, plugin=registry.pluginById('crew');
ui.provideProfiles({installed:async()=>({entries:[['a1','a1'],['codex','Codex'],['pi','Pi']],icons:new Map()})});
registry.setPluginEnabled(plugin,true);view.section='intelligence';ui.initPlugins(view,cx);
async function open(){ui.openModelSection(view,cx,{plugin:'crew',id:view.section});await flush();return view.modelPage;}
let p=await open();
const change=()=>p.session.edit(p.session.content.normal,-1,{harness:'pi',model:'provider/secret-model',effort:'auto'});
const footer=()=>ui.pluginTextActions(view,{});
const click=(node,id)=>find(node,id).attrs.on_click[0]({},cx);
const verbs=()=>requests.map(r=>r.verb);
change();click(footer(),'models-discard');assert.equal(p.session.changes.length,0);assert.equal(requests.length,5);
change();let left=0;p.leave(cx,()=>{left++;});assert.ok(words(p.overlay({})).includes('Discard changes?'));
p.escape(cx);assert.equal(left,0);assert.ok(ui.pluginTextChanged(view));
const f=footer();click(f,'models-apply');click(f,'models-apply');await flush();
assert.equal(verbs().filter(x=>x==='apply').length,1);assert.equal(requests.find(r=>r.verb==='apply').body.expect,null);
assert.ok(!p.session.changes.length);assert.equal(handoffs.size,0);
assert.deepEqual(backups,['prior-receipt',`receipt-${revision}`],'Apply keeps normal Crew backup behavior');
const frame=()=>element().child(ui.pluginTextPage(view,{},cx)).when(ui.pluginTextChanged(view),e=>e.child(footer()));
function clean(){
  const tree=frame();assert.ok(!p.notice);assert.equal(p.session.changes.length,0);
  assert.ok(!find(tree,'models-apply')&&!find(tree,'models-discard')&&!find(tree,'model-original'));
  assert.doesNotMatch(words(tree).join(' '),/Saved for future work|Running sessions are unchanged/);
}
clean();changed=false;change();const noOp=requests.length;
click(frame(),'models-apply');await flush();
assert.deepEqual(verbs().slice(noOp),['preview','apply','read','catalog','inspect','plan']);
assert.equal(p.session.facts.saved.revision,revision);clean();changed=true;
change();const base=p.session.facts.saved.revision;revision='changed';p.refresh(cx);await flush();
assert.equal(p.session.facts.saved.revision,base);assert.ok(p.session.changes.length);
const before=requests.length;click(footer(),'models-apply');await flush();
assert.deepEqual(verbs().slice(before),['preview','read','catalog','inspect','plan']);assert.match(p.notice,/changed elsewhere/);
assert.equal(p.session.facts.saved.revision,revision);
for(const code of ['stale-revision','unknown']){
  codes.push(code);const start=requests.length;change();click(footer(),'models-apply');await flush();
  assert.deepEqual(verbs().slice(start),['preview','apply','read','catalog','inspect','plan']);assert.match(p.notice,/changed elsewhere|unknown/);assert.ok(words(frame()).includes(p.notice));
}
codes.push('unknown-account-ref');change();
assert.equal(await p.session.publish(),'Refresh models and choose a saved account again.');
p.session.discard();
refusePreview=true;change();let from=requests.length;
assert.match(await p.session.publish(),/could not accept/);assert.deepEqual(verbs().slice(from),['preview','read']);assert.ok(p.session.changes.length);
revision='elsewhere';from=requests.length;
assert.match(await p.session.publish(),/changed elsewhere/);assert.deepEqual(verbs().slice(from),['preview','read','catalog','inspect','plan']);
assert.equal(p.session.facts.saved.revision,revision);assert.equal(p.session.changes.length,0);refusePreview=false;
change();codes.push('verify-storage');from=requests.length;
assert.match(await p.session.publish(),/unknown/);assert.deepEqual(verbs().slice(from),['preview','apply','read','catalog','inspect','plan']);
assert.equal(p.session.changes.length,0);
change();codes.push('verify-storage');failRead=true;await assert.rejects(p.session.publish(),/Refresh/);
assert.ok(p.session.reconcile);from=requests.length;
await p.session.publish();assert.equal(requests.length,from);failRead=false;await p.session.refresh();assert.ok(!p.session.reconcile);
const savedBackups=['first','second'].map(model=>({harness:'a1',provider:'openai-codex',model}));
for(const preferred of ['auto',savedBackups[0]]){
  policy.coordinatorLaunch={preferred,backups:savedBackups,effort:'auto'};
  await p.session.refresh();
  change();click(footer(),'models-apply');await flush();
  assert.deepEqual(lastPreview.changes.map(c=>c.op),['set-list']);
  p.session.setLaunch({effort:'high'});click(footer(),'models-apply');await flush();
  assert.deepEqual(lastPreview.changes,[{op:'set-coordinator-launch',value:{preferred,backups:savedBackups,effort:'high'}}]);
}
// An installed CLI is selectable even before Crew advertises the route.
p.session.setProfile('codex');
from=requests.length;assert.match(await p.session.publish(),/Codex cannot run Codex First/);
assert.equal(requests.length,from);assert.equal(p.session.launch.preferred.harness,'codex');
routes.push({...routes[0],harness:'codex'});await p.session.refresh();
for(const stage of ['preview','apply','success']){
  if(stage==='preview')previewErrors.push('unsupported-coordinator');
  if(stage==='apply')codes.push('unsupported-coordinator');
  const start=requests.length, message=await p.session.publish();
  assert.equal(requests[start].body.changes[0].value.preferred.harness,'codex');
  assert.deepEqual(requests[start].body.changes[0].value.backups,savedBackups);
  assert.equal(verbs().slice(start).filter(v=>v==='apply').length,stage==='preview'?0:1);
  if(stage==='preview')assert.match(message,/Sign in on this machine/);
  if(stage!=='success'){assert.match(message,/Codex cannot run/);assert.equal(p.session.launch.preferred.harness,'codex');}
  else assert.equal(message,undefined);
}
const claude=accountRef=>({harness:'claude',model:'opus',accountRef});
const mixed=[savedBackups[0],claude('auto'),claude('saved'),claude('gone'),savedBackups[1]];
policy.coordinatorLaunch={preferred:savedBackups[0],backups:mixed,effort:'auto'};
await p.session.refresh();
for(const errors of [[],['claude-account-required'],['claude-account-required','unknown-account-ref'],['invalid-change']]){
  p.session.setLaunch({effort:'high'});
  assert.equal(find(footer(),'models-apply').attrs.disabled[0],false);
  const start=requests.length;previewErrors.push(...errors);
  click(footer(),'models-apply');await flush();
  const sent=requests.slice(start), writes=sent.filter(r=>r.verb==='apply');
  assert.deepEqual(sent[0].body.changes[0].value.backups,mixed);
  if(errors[0]==='invalid-change'){
    assert.equal(writes.length,0);assert.deepEqual(verbs().slice(start),['preview','read']);p.session.discard();
  }else{
    assert.equal(writes.length,1);
    const withoutAuto=[mixed[0],mixed[2],mixed[3],mixed[4]];
    if(errors.length)assert.deepEqual(sent.filter(r=>r.verb==='preview')[1].body.changes[0].value.backups,withoutAuto);
    assert.deepEqual(writes[0].body.changes[0].value.backups,[mixed,withoutAuto,[mixed[0],mixed[2],mixed[4]]][errors.length]);
  }
}
policy.coordinatorLaunch={preferred:'auto',backups:[claude('auto')],effort:'auto'};
await p.session.refresh();p.session.setLaunch({effort:'high'});
previewErrors.push('claude-account-required');from=requests.length;
click(footer(),'models-apply');await flush();
assert.ok(words(frame()).includes('Choose a coordinator model.'));
assert.ok(!verbs().slice(from).includes('apply'));assert.equal(p.session.launch.backups.length,1);
for(const code of ['invalid-change','unknown-account-ref']){
  change();previewErrors.push(code);if(code==='unknown-account-ref')previewErrors.push(code);
  from=requests.length;click(footer(),'models-apply');await flush();
  assert.match(p.notice,code==='invalid-change'?/could not accept/:/choose a saved account/);
  assert.ok(!verbs().slice(from).includes('apply'));assert.equal(p.session.launch.backups.length,1);
  p.session.discard();p.session.setLaunch({effort:'high'});
}
policy.coordinatorLaunch={preferred:'auto',backups:[],effort:'auto'};
p.session.discard();await p.session.refresh();
for(const workerRefused of [true,false]){
  change();p.session.setLaunch({effort:'high'});
  previewErrors.push('invalid-change');if(workerRefused)previewErrors.push('invalid-change');
  from=requests.length;click(footer(),'models-apply');await flush();
  assert.match(p.notice,workerRefused?/could not accept/:/^Choose a coordinator model\.$/);
  assert.deepEqual(verbs().slice(from),['preview','preview','read']);p.session.discard();
}
policy.coordinatorLaunch=null;
const orderKey='custom.crew.local.modelCardOrder';
const rules=Array.from({length:3},(_,i)=>({number:i+1,when:`Rule ${i+1}`,use:null}));
const withThree=['on-demand','hard','normal','rule-1','rule-2','rule-3','simple','unused'];
const dragLast=['on-demand','hard','normal','rule-1','simple','unused','rule-2'];
for(const removal of ['apply','external','persisted']){
  ui.closePluginTextPage(view);
  policy.global.rules=rules.slice(0,removal==='persisted'?2:3);
  h.shared[orderKey]=[...withThree];const writes=h.writes.length;
  p=await open();const session=p.session;
  if(removal==='apply'){
    session.rule(3,null);assert.ok(session.changes.some(c=>c.op==='set-rule'&&c.number===3));
    during=verb=>{if(verb==='apply')policy.global.rules=rules.slice(0,2);};
    click(footer(),'models-apply');await flush();during=null;assert.equal(session.changes.length,0);
  }else if(removal==='external'){
    policy.global.rules=rules.slice(0,2);revision+='-other';await session.refresh();
  }
  assert.equal(h.writes.length,writes,'Reads do not rewrite preferences');
  assert.ok(!session.cardOrder.includes('rule-3'));
  assert.ok(session.canDropCards(dragLast),`${removal}: rule 2 can move below Not in use`);
  session.reorderCards(dragLast);assert.deepEqual([...h.shared[orderKey]],dragLast);
  policy.global.rules=rules;await session.refresh();
  assert.deepEqual([...session.cardOrder],[...dragLast,'rule-3'],'A new rule joins in numeric order');
}
policy.global.rules=[];
version='legacy';view.settingsMachine='other';p.switchMachine(cx);await flush();p=view.modelPage;
assert.ok(!words(ui.pluginTextPage(view,{},cx)).includes('Original setup'));
assert.equal(p.session.changes.length,0);
change();p.session.reset();assert.equal(p.session.changes.length,0);
for(const retire of [()=>ui.closePluginTextPage(view),()=>registry.setPluginEnabled(plugin,false),()=>{view.settingsMachine='third';p.switchMachine(cx);}]){
  change();const start=requests.length;
  during=verb=>{if(verb==='preview'){during=null;retire();}};
  click(footer(),'models-apply');await flush();assert.equal(verbs().slice(start).includes('apply'),false);
  ui.closePluginTextPage(view);registry.setPluginEnabled(plugin,true);p=await open();
}
assert.equal(handoffs.size,0);
console.log('PASS: discard, double Apply, stale preview and apply, uncertain result, scoped recovery and interrupted requests');
