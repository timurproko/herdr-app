// Real summary/store/model with synthetic GPUI and collector. No credentials,
// terminals, network, modal windows or real commands are accessed by this test.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const root=new URL('../',import.meta.url);
function element(kind='div'){
  const node={kind,kids:[],style:{},events:{},hoverStyle:null};let el;
  el=new Proxy(node,{get(o,k){
    if(k in o)return o[k];if(k==='then')return undefined;
    if(k==='when')return(yes,fn)=>yes?fn(el):el;
    if(k==='child'||k==='trigger'||k==='content')return child=>{if(child!=null)o.kids.push(child);return el;};
    if(k==='children')return children=>{o.kids.push(...children);return el;};
    if(k==='hover')return fn=>{o.hoverStyle=element('hover');fn(o.hoverStyle);return el;};
    if(String(k).startsWith('on_'))return(...args)=>{o.events[k]=args.at(-1);return el;};
    return(...args)=>{o.style[k]=args;return el;};
  }});return el;
}
const nodes=(n,out=[])=>{if(n&&typeof n==='object'){out.push(n);for(const child of n.kids??[])nodes(child,out);}return out;};
const byId=(view,id)=>nodes(view).find(n=>n.style.id?.[0]===id);
const text=view=>nodes(view).flatMap(n=>n.style.invisible?[]:n.kids.filter(k=>typeof k==='string')).join('\n');
const hasRefresh=view=>nodes(view).some(n=>n.style.asset?.[0]?.endsWith('/refresh.svg'));
let appPlatform,machine=null,width=248,replyReports=[],fail=false,stops=0,summaryMode=true,uiZoom=1,appActive=true,focusSnapshot={terminal:'t1'},terminalSnapshot=[];
const storage=new Map(),jobs=[],executions=[],overlays=[],timers=[];
const context=vm.createContext({
  pluginIsEnabled:()=>true,checking:()=>false,
  View:class{},div:()=>element(),svg:asset=>element('svg').asset(asset),h_flex:()=>element('hflex'),v_flex:()=>element('vflex'),
  settings:()=>({zoom:uiZoom}),spaces:()=>[{active:true,machine}],layout:()=>({id:'sidebar',size:{px:width}}),props:()=>({summary:summaryMode}),
  machinePicker:()=>element('machine-picker'),Toggle:{new:()=>element('toggle')},Scrollbar:{vertical:()=>element('scrollbar')},Popup:{new:id=>element('popup').id(id)},ScrollHandle:{new:()=>({offset:()=>({x:0,y:0}),viewport_size:()=>({width:0,height:0}),content_size:()=>({width:0,height:0}),scroll_to_item(){}})},Popover:{new:id=>element('popover').id(id)},HoverCard:{new:id=>element('hovercard').id(id)},
  focused:()=>focusSnapshot,terminals:()=>terminalSnapshot,
  theme:()=>({foreground:'#fff',muted:'#aaa',dim:'#888',hover:'#333',done:'#0f0',border:'#444',accent:'#4af',ansi3:'#fc3'}),
  shared:k=>storage.get(k),setShared:(k,v)=>storage.set(k,v),appWindow:()=>({active:appActive,platform:appPlatform}),appHome:()=>'/fixture',machines:()=>[{name:null},{name:'pc2'}],
  readTextFile:async file=>/\/tokens(-[a-z]+)?\.cjs$/.test(String(file))?null:'synthetic collector: never executed',
  pluginFile:(id,name)=>`/fixture/plugins/${id}/${name}`,
  exec:async(command,args,options)=>{if(args[0]?.endsWith('reset-journal.cjs'))return {code:0,stdout:JSON.stringify({requestId:'herdr-fixture',observed:true,finished:true})};executions.push({command,args,options});return fail?{code:1}:{code:0,stdout:JSON.stringify({reports:replyReports})};},
  openOverlay:spec=>overlays.push(spec),closeOverlay(){},
});
function loadUsage(context){
  for(const file of ['lib/ui.js','mods/custom-usage/model.js','mods/custom-usage/plugins/usage/store.js','mods/custom-usage/claude-context.js','mods/custom-usage/accounts.js','mods/custom-usage/panel-kit.js','mods/custom-usage/reorder.js','mods/custom-usage/modal-layout.js','mods/custom-usage/settings-kit.js','mods/custom-usage/main.js']){
    const source=fs.readFileSync(new URL(file,root),'utf8').replace(/^import .*;\r?\n/gm,'').replace('export default class Usage','class Usage').replace(/^export \{[^\n]+\r?\n/gm,'').replace(/export /g,'');
    vm.runInContext(source,context);
  }
  vm.runInContext('const uiButton=button;globalThis.UsageView=Usage;',context);
}
loadUsage(context);
// Token reads are their own job; with no token worker here it is a no-op.
const cx={stop_propagation:()=>stops++,notify(){},sleep:async()=>{},spawn:fn=>fn.name==='usageTokenReads'?undefined:jobs.push(fn),timer:{after:(ms,fn)=>timers.push({ms,fn})}};
const finishFeedback=()=>{while(timers.length){const timer=timers.shift();assert.equal(timer.ms,600);timer.fn(cx);}};
const available={id:'report',sourceLabel:'Codex',checkedAt:Date.now(),fetchedAt:new Date().toISOString(),report:{status:'available',windows:[{id:'weekly',label:'Weekly',usedPct:18}]}};
const quota=JSON.stringify(['report','weekly']),missing=JSON.stringify(['missing','session']);
const key=(host,part)=>`custom.usage.${host==null?'local':'remote:'+host}.${part}`;
let viewInstance;
function setup({host=null,sidebar=248,prefs={},reports=[],error=null}={}){
  machine=host;width=sidebar;summaryMode=true;storage.clear();jobs.length=executions.length=overlays.length=timers.length=0;fail=false;stops=0;replyReports=[available];
  storage.set(key(host,'preferences'),{pins:[quota],...prefs});
  // The fresh cache would suppress a normal refresh: button clicks must force it.
  storage.set(key(host,'cache'),{version:5,reports,error,at:Date.now(),loading:false});
  viewInstance=new context.UsageView();viewInstance.machine='not-the-summary-machine';return viewInstance.render();
}
const drain=async({feedback=true}={})=>{while(jobs.length)await jobs.shift()(cx);if(feedback)finishFeedback();};
const unavailable={...available,report:{status:'unavailable',problem:{kind:'expired'}},lastSuccessful:{fetchedAt:available.fetchedAt,report:available.report}};
for(const sidebar of [248,44])for(const host of [null,'pc2']){
  let view=setup({host,sidebar,reports:[unavailable]});const trigger=byId(view,'usage-summary-open');
  assert.equal(hasRefresh(view),false);assert.doesNotMatch(text(view),/---|Refresh|--%/);assert.match(trigger.style.accessibility_label[0],/Codex.*82%/);
  trigger.events.on_click({},cx);assert.equal(jobs.length,0,'Widget click never starts collection');assert.equal(overlays.at(-1).mod,'custom-usage');assert.equal(overlays.at(-1).props.usageMachine,host);
  summaryMode=false;viewInstance.machine=host;view=viewInstance.render();const retry=byId(view,'usage-refresh-required-report');assert.equal(text(retry),'Refresh required');
  retry.events.on_click({},cx);retry.events.on_click({},cx);assert.equal(jobs.length,1,'Dialog retry is single-flight');view=viewInstance.render();assert.equal(text(byId(view,'usage-refresh-required-report')),'Refreshing…');assert.equal(byId(view,'usage-refresh-required-report').style.disabled[0],true);
  await drain();assert.equal(executions.length,1);assert.equal(executions[0].options.on,host);assert.equal(executions[0].options.timeout,120000);
  const request=JSON.parse(executions[0].args.at(-1));assert.equal(request.refresh,true,'Dialog retry bypasses cache');assert.equal(request.reportId,undefined,'Refresh required asks for the global refresh');assert.equal(request.sourceId,undefined);
  view=viewInstance.render();assert.equal(byId(view,'usage-refresh-required-report'),undefined,'A successful provider fetch clears the stale state');
  summaryMode=true;view=viewInstance.render();assert.equal(hasRefresh(view),false);if(sidebar===248)assert.match(text(view),/82%/);assert.equal(JSON.stringify(storage.get(key(host,'preferences')).pins),JSON.stringify([quota]));
}
// Production Usage consumes the shared footer row unchanged at both UI zooms.
for(const zoom of [1,1.3]) {
 uiZoom=zoom;const tree=setup({reports:[available]}),row=byId(tree,'usage-summary-open'),surface=byId(tree,'usage-summary-footer');
 assert.equal(surface.style.px[0]*zoom,8*zoom);assert.equal(row.style.h[0]*zoom,28*zoom);
 assert.equal(row.style.pl[0],6);assert.equal(row.style.pr[0],7);assert.equal(row.style.gap[0],6);assert.equal(row.style.rounded[0],6);
 assert.equal(row.style.bg,undefined);assert.equal(row.hoverStyle.style.bg[0],'#333');
 assert.equal(row.style.focus,undefined,'Usage shares the no-focus-fill footer so retained focus cannot mimic hover after pointer leave');
}
uiZoom=1;
// Mixed pins retain known numbers; never-known leaves are placeholders, not actions.
let view=setup({reports:[available],prefs:{pins:[quota,missing]}});
assert.match(text(view),/82%/);assert.equal(text(byId(view,`usage-summary-value-${missing}`)),'---');assert.equal(byId(view,`usage-summary-value-${missing}`).events.on_click,undefined);assert.equal(hasRefresh(view),false);
byId(view,'usage-summary-open').events.on_click({},cx);assert.equal(jobs.length,0);assert.equal(overlays.at(-1).mod,'custom-usage');
// Natural compact quota widths are measured once and retained only for placeholders.
const codexPin=JSON.stringify(['codex:layout','weekly']),claudeSession=JSON.stringify(['claude:layout','session']),claudeWeek=JSON.stringify(['claude:layout','weekly']);
const layoutReports=[{...available,id:'codex:layout',report:{status:'available',windows:[{id:'weekly',label:'Weekly',shortLabel:'wk',usedPct:1}]}},{...available,id:'claude:layout',sourceLabel:'Claude',report:{status:'available',windows:[{id:'session',label:'Session',shortLabel:'5h',usedPct:0},{id:'weekly',label:'Weekly',shortLabel:'wk',usedPct:99}]}}];
const geometry=v=>({boxes:nodes(v).filter(n=>/^usage-summary-(?:item-|value-|caption$)/.test(n.style.id?.[0]??'')).map(n=>[n.style.id[0],n.style.w?.[0],n.style.min_w?.[0],n.style.max_w?.[0],Boolean(n.style.flex_none)]),icons:nodes(v).map(n=>n.style.asset?.[0]).filter(Boolean),children:byId(v,'usage-summary-open').kids.length});
for(const scale of [1,1.3,1.75])for(const pins of [[codexPin],[codexPin,claudeSession,claudeWeek]]){
 uiZoom=scale;
 view=setup({reports:layoutReports,prefs:{pins}});const caption=byId(view,'usage-summary-caption');
 const measured=new Map(pins.map((pin,i)=>[pin,22+i]));
 if(pins.length>1)for(const pin of pins){const pair=byId(view,`usage-summary-item-${pin}`);assert.ok(pair);assert.equal(nodes(pair).filter(n=>n.kind==='svg').length,1,'Each percentage has its own provider icon');}
 for(const pin of pins){const cell=byId(view,`usage-summary-value-${pin}`);assert.equal(cell.style.w,undefined,'Healthy values retain their original natural widths');assert.equal(cell.style.text_right,undefined,'Do not add padded right alignment');cell.events.on_size_change({width:measured.get(pin)*scale,height:16*scale},cx);}
 assert.equal(caption?.style.w,undefined,'Caption keeps its original intrinsic alignment');
 for(const reports of [layoutReports.map(e=>({...e,report:{...e.report,windows:e.report.windows.map(w=>({...w,usedPct:100}))}})),layoutReports.map(e=>({...e,report:{status:'unavailable'}})),[],layoutReports]){
  storage.set(key(null,'cache'),{version:5,reports,at:Date.now(),summaryHistory:vm.runInContext('cache(null).summaryHistory',context)});view=viewInstance.render();
  for(const pin of pins){const cell=byId(view,`usage-summary-value-${pin}`);if(text(cell)==='---'){assert.ok(Math.abs(cell.style.w[0]-measured.get(pin))<1e-6,'Placeholder retains the native-measured logical width, not an oversized column');assert.equal(cell.kids[1].style.absolute.length,0);}else{assert.equal(cell.style.w,undefined);cell.events.on_size_change({width:measured.get(pin)*scale,height:16*scale},cx);}}
  if(caption)assert.equal(text(byId(view,'usage-summary-caption')),text(caption),'Keep last-known caption when reports disappear');
 }
 view=setup({reports:[],prefs:{pins}});const cold=geometry(view);storage.set(key(null,'cache'),{version:5,reports:layoutReports,at:Date.now()});assert.deepEqual(geometry(viewInstance.render()),cold,'Cold reports keep pin-derived providers/groups and the caption element without forced-width columns');
}
uiZoom=1;
// Only never-known windows are placeholders; age/failure cannot erase a number.
for(const reports of [[],[unavailable],[{...available,checkedAt:Date.now()-660001}],[{...available,checkedAt:undefined,fetchedAt:undefined}],[{...available,report:{status:'available',windows:[{id:'weekly',label:'Weekly'}]}}]])for(const sidebar of [248,44]){
  const known=reports.length>0&&reports[0].report?.windows?.[0]?.usedPct===18||reports[0]?.lastSuccessful;
  view=setup({sidebar,reports});assert.match(byId(view,'usage-summary-open').style.accessibility_label[0],known?/82%/:/---/);assert.doesNotMatch(text(view),/Refresh/);assert.equal(hasRefresh(view),false);byId(view,'usage-summary-open').events.on_click({},cx);assert.equal(jobs.length,0);assert.equal(overlays.at(-1).mod,'custom-usage');
}
view=setup({reports:[available],error:'Synthetic network failure'});assert.match(text(view),/82%/);byId(view,'usage-summary-open').events.on_click({},cx);assert.equal(jobs.length,0);summaryMode=false;viewInstance.machine=machine;view=viewInstance.render();byId(view,'usage-refresh-required').events.on_click({},cx);assert.equal(jobs.length,1);fail=true;await drain();view=viewInstance.render();assert.equal(text(byId(view,'usage-refresh-required')),'Refresh required','Failed refresh stays actionable in the dialog');
// Automatic refresh holds current numbers across TTL, then swaps them directly.
// Fake time makes the timer boundary and timeout checks deterministic.
const RealDate=Date;let clock=available.checkedAt;
context.Date=class extends RealDate{static now(){return clock;}};
for(const host of [null,'pc2'])for(const sidebar of [248,44]){
  clock=available.checkedAt;setup({host,sidebar,reports:[available]});storage.get(key(host,'cache')).at=clock;
  clock+=600001;view=viewInstance.render();
  assert.doesNotMatch(text(view),/---/,'Waiting for the next minute tick stays quiet');
  assert.match(byId(view,'usage-summary-open').style.accessibility_label[0],/82%/);
  context.testCx=cx;vm.runInContext('refresh(spaces()[0].machine,testCx)',context);
  assert.equal(jobs.length,1);assert.equal(storage.get(key(host,'cache')).loading,true);
  clock+=120000;view=viewInstance.render();
  assert.match(byId(view,'usage-summary-open').style.accessibility_label[0],/82%/,'Slow automatic collection retains values');
  assert.doesNotMatch(text(view),/---/);
  summaryMode=false;viewInstance.machine=host;view=viewInstance.render();
  assert.equal(byId(view,'usage-refresh-required-report'),undefined,'Automatic collection does not demand a manual refresh');
  const button=byId(view,'usage-refresh');
  assert.equal(button.style.opacity,undefined);assert.equal(button.kids[0].style.spin,undefined);
  button.events.on_click({},cx);assert.equal(jobs.length,1,'Quiet collection still blocks duplicate requests');
  replyReports=[{...available,report:{...available.report,windows:[{id:'weekly',label:'Weekly',usedPct:25}]}}];
  await drain();summaryMode=true;view=viewInstance.render();
  assert.match(byId(view,'usage-summary-open').style.accessibility_label[0],/75%/,'Completion swaps directly to the new quota');
  assert.doesNotMatch(text(view),/---/);
}
for(const failure of [false,true]){
  clock=available.checkedAt;setup({reports:[available]});storage.get(key(null,'cache')).at=clock;clock+=600001;
  vm.runInContext('refresh(null,testCx)',context);clock+=135000;
  view=viewInstance.render();assert.match(text(view),/82%/,'A hung collector retains its last-known sidebar number');
  summaryMode=false;viewInstance.machine=null;view=viewInstance.render();
  assert.equal(byId(view,'usage-refresh').style.disabled[0],false,'Timeout releases manual recovery controls');
  // Starting recovery must not temporarily claim that the failed cache is healthy.
  byId(view,'usage-refresh').events.on_click({},cx);summaryMode=true;
  assert.match(text(viewInstance.render()),/82%/);fail=failure;await drain();
  view=viewInstance.render();assert.match(text(view),/82%/,'Success or failure keeps a known number visible');
  assert.equal(Boolean(storage.get(key(null,'cache')).error),failure,'Failed recovery remains a failure, not fresh authority');
}
clock=available.checkedAt;setup({reports:[available]});clock+=660001;
assert.match(text(viewInstance.render()),/82%/,'A missed timer does not erase the last-known number');
// A mounted widget recovers on activation/context changes and keeps collecting
// on its minute timer, without a click or a Usage dialog ever being opened.
clock=available.checkedAt;setup({reports:[]});storage.get(key(null,'cache')).at=0;
appActive=false;const periodic=[];
viewInstance.init({}, {...cx,focus_handle:()=>({focus(){throw Error('Summary must not take focus');}}),timer:{...cx.timer,every:(ms,fn)=>periodic.push({ms,fn})}});
viewInstance.render(cx);await drain();assert.equal(executions.length,0,'Inactive windows do not start collectors');
appActive=true;viewInstance.render(cx);assert.equal(executions.length,0,'Activation yields before cache writes');
await drain();assert.equal(executions.length,1,'Returning to the window automatically collects');
assert.equal(periodic[0].ms,60000);clock+=600001;periodic[0].fn(cx);await drain();
assert.equal(executions.length,2,'The widget timer refreshes without opening a dialog');
machine='pc2';viewInstance.render(cx);await drain();assert.equal(executions.at(-1).options.on,'pc2','Switching machines checks immediately, without waiting for a tick');
assert.equal(overlays.length,0);assert.equal(stops,0);
context.Date=RealDate;delete context.testCx;
// A queued widget click opens the machine it represented, without refreshing it.
view=setup({host:'pc2'});machine=null;byId(view,'usage-summary-open').events.on_click({},cx);assert.equal(overlays.at(-1).props.usageMachine,'pc2');assert.equal(executions.length,0);
// Paused collection retains its widget; hidden summaries and no pins have no widget.
for(const sidebar of [248,44])for(const prefs of [{enabled:false},{summary:false}]){
  view=setup({sidebar,prefs});assert.equal(hasRefresh(view),false);
  if(prefs.summary===false){assert.equal(byId(view,'usage-summary-open'),undefined);assert.equal(jobs.length,0);continue;}
  byId(view,'usage-summary-open').events.on_click({},cx);assert.equal(jobs.length,0);assert.equal(overlays.at(-1).mod,'custom-usage');
}
for(const sidebar of [248,44]){view=setup({sidebar,prefs:{pins:[]}});assert.equal(byId(view,'usage-summary-open'),undefined);assert.equal(jobs.length,0);}
// Codex consumable resets use the existing usage cache, never a redemption API.
const cardEntry={id:'resets-fixture',sourceLabel:'Codex',checkedAt:Date.now(),account:{label:'fixture-account'},report:{status:'available',windows:[],resetCredits:{available:1,applicable:0}}};
const card=entry=>viewInstance.card(context.theme(),entry,{remaining:true,pins:[]},{});
// Provider failures stay compact; collector/auth diagnostics never become UI copy.
const technical='Authenticate GitHub CLI or provide COPILOT_GITHUB_TOKEN. HTTP 401: fixture failure';
for(const report of [
  {status:'unavailable',problem:{kind:'unavailable',detail:technical}},
  {status:'error',error:technical},
  {status:'unavailable',problem:{kind:'expired',refreshedBy:'fixture-cli auth refresh'}},
  {status:'unavailable',problem:{kind:'refresh_failed',reason:'unsupported'}},
  {},
])for(const cached of [false,true]) {
  view=card({...cardEntry,sourceLabel:'Copilot',report,...(cached?{lastSuccessful:{fetchedAt:'2030-01-01',report:cardEntry.report}}:{})});
  assert.equal((text(view).match(/Refresh required/g)??[]).length,1,'One quiet status replaces the warning and Unavailable label');
  assert.doesNotMatch(text(view),/Unavailable|Authenticate|TOKEN|HTTP|fixture-cli|renew|login/i);
  assert.equal(text(view).includes('Last known usage'),cached);
  assert.equal(text(view).includes('1 available'),false,'Copilot has no Codex reset-credit row');
  assert.equal(byId(view,'usage-refresh-resets-fixture'),undefined,'Cards have no per-provider refresh');
}
assert.doesNotMatch(text(card(cardEntry)),/Refresh required|Try again after/,'Healthy reports have no warning');
// A refused Claude refresh token asks for a browser sign-in, not Refresh.
for(const problem of [{kind:'refresh_failed',reason:'rejected'},{kind:'refresh_failed',reason:'missing'},{kind:'rejected',status:401,refreshAttempted:true}]){
  view=card({...cardEntry,id:'login-fixture',sourceId:'claude',sourceLabel:'Claude',account:{email:'one@example.test'},report:{status:'unavailable',problem},lastSuccessful:{fetchedAt:'2030-01-01',report:cardEntry.report}});
  assert.doesNotMatch(text(view),/Refresh required/);assert.match(text(view),/Login required/);
  assert.ok(byId(view,'usage-login-login-fixture'),'Sign-in button replaces Refresh');assert.equal(byId(view,'usage-refresh-login-fixture'),undefined);
}
for(const problem of [{kind:'refresh_failed',reason:'network'},{kind:'refresh_failed',reason:'busy'}]){
  view=card({...cardEntry,id:'login-fixture',sourceId:'claude',sourceLabel:'Claude',report:{status:'unavailable',problem}});
  assert.match(text(view),/Refresh required/,'A transient failure still offers Refresh');assert.doesNotMatch(text(view),/Login required/);
}
// A provider block says why and does not offer Refresh as the fix.
for(const cached of [false,true]){
  view=card({...cardEntry,sourceLabel:'Claude',report:{status:'unavailable',problem:{kind:'rejected',status:403,code:'oauth_not_allowed_for_organization'}},...(cached?{lastSuccessful:{fetchedAt:'2030-01-01',report:cardEntry.report}}:{})});
  assert.doesNotMatch(text(view),/Refresh required/,'Refresh cannot fix a provider block');assert.match(text(view),/Not allowed/);assert.match(text(view),/does not allow OAuth sign-in for this account’s organization/);
  assert.equal(text(view).includes('Last known usage'),cached);assert.equal(byId(view,'usage-refresh-resets-fixture'),undefined,'Cards have no per-provider refresh');
}
view=card({...cardEntry,report:{status:'unavailable',problem:{kind:'rejected',status:403,code:'some_other_code'}}});assert.match(text(view),/Refresh required/,'Unknown codes keep the quiet default');
view=card({...cardEntry,report:{status:'error',error:technical,retryAt:Date.now()+900000}});
assert.match(text(view),/Try again after \d+:\d\d[AP]M\./,'Rate-limit timing remains useful without technical details');
assert.doesNotMatch(text(view),/TOKEN|HTTP|Authenticate/);
for(const retryAt of [1,'invalid'])assert.doesNotMatch(text(card({...cardEntry,report:{status:'error',error:technical,retryAt}})),/Try again after|TOKEN|HTTP/);
setup({reports:[available],error:technical});summaryMode=false;viewInstance.machine=machine;view=viewInstance.render();
assert.ok(text(view).includes('Refresh required'));assert.doesNotMatch(text(view),/TOKEN|HTTP|Authenticate/,'Collector transport errors are also compact');
for(const value of ['Enabled','Disabled',null]) {
  const report={status:'available',windows:[],details:value?[{id:'extra',label:'Extra usage',value}]:[]};
  for(const cached of [false,true]) {
    const entry={...cardEntry,sourceLabel:'Claude',report:cached?{status:'error',error:'Fixture unavailable'}:report,...(cached?{lastSuccessful:{fetchedAt:'2030-01-01',report}}:{})};
    const extraView=card(entry),badge=byId(extraView,'usage-extra-resets-fixture');
    if(value==='Enabled')assert.equal(text(badge),'Extra usage');
    else {assert.equal(badge,undefined);assert.doesNotMatch(text(extraView),/Extra usage/,'Off or missing extra usage has no badge or detail text, including cached quotas');}
  }
}
view=card(cardEntry);
assert.equal(text(byId(view,'usage-resets-count-resets-fixture')),'1 available');
assert.equal(byId(view,'usage-resets-count-resets-fixture').style.text_color,undefined,'Reset counts inherit the same foreground style as credit balances');
assert.ok(!text(view).includes('applicable'),'Applicability is not displayed');
assert.equal(view.kids[1].style.id[0],'usage-accounts-codex','One account is a single tab directly under the header');assert.equal(text(byId(view,'usage-accounts-codex-resets-fixture')),'fixture-account');
const resetLink=byId(view,'usage-resets-link-resets-fixture');assert.equal(resetLink.style.role[0],'link');assert.equal(text(resetLink),'1 available');
const resetCount=byId(view,'usage-resets-count-resets-fixture');
const dashed=byId(view,'usage-resets-dashed-resets-fixture'),solid=byId(view,'usage-resets-solid-resets-fixture');
assert.ok(resetCount.style.relative);assert.ok(dashed.style.border_dashed,'Positive counts have a dashed underline');
for(const stroke of [dashed,solid]){assert.ok(stroke.style.absolute);assert.ok(stroke.style.inset_0);assert.ok(stroke.style.border_b_1);}
assert.equal(solid.style.border_dashed,undefined,'The hover stroke is solid');
assert.equal(solid.style.border_color[0],'#00000000');
assert.deepEqual(Object.keys(solid.hoverStyle.style),['border_color'],'Hover changes only paint, not geometry or font decoration');
assert.equal(solid.hoverStyle.style.border_color[0],dashed.style.border_color[0],'Both strokes occupy the same box with the same color');
assert.ok(nodes(resetCount).every(n=>n.style.underline===undefined),'Never switch to the font underline baseline');
const resetRow=byId(view,'usage-resets-resets-fixture');
assert.equal(text(resetRow.kids[0]),'Resets');assert.equal(resetRow.kids[0].events.on_click,undefined,'The left label is plain text');
assert.ok(nodes(resetRow).every(n=>n.style.tooltip===undefined),'The reset row has no tooltips');
assert.ok(!text(resetRow).includes('↗'),'The arrow is replaced by the underlined count');
assert.equal(resetLink.style.flex_1,undefined,'The click target does not fill the row');
const urls=[],spawned=[],clickCx={stop_propagation:()=>stops++,open_url:url=>urls.push(url),spawn:fn=>spawned.push(fn(clickCx))};
const beforeExec=executions.length,beforeOverlays=overlays.length,beforeStops=stops;
resetLink.events.on_mouse_down({},clickCx);resetLink.events.on_click({},clickCx);await Promise.all(spawned);
// Opened in a private window (several accounts sign in there); only that launcher runs.
assert.deepEqual(urls,[]);assert.equal(stops,beforeStops+2);
const launched=executions.slice(beforeExec);assert.equal(launched.length,1);assert.equal(launched[0].command,'powershell.exe');
assert.ok(launched[0].args.at(-1).includes("Start-Process chrome -ArgumentList '--incognito','https://chatgpt.com/settings/usage?tab=overview'"));
assert.equal(overlays.length,beforeOverlays,'Resets opens only the browser, with no collector or redemption request');
for(const [resetCredits,label] of [[undefined,'Not reported'],[{available:0,applicable:0},'0 available'],[{available:2},'2 available'],[{applicable:1},'Not reported']]) {
  view=card({...cardEntry,report:{...cardEntry.report,resetCredits}});
  const count=byId(view,'usage-resets-count-resets-fixture');assert.equal(text(count),label);
  if(resetCredits?.available>0){assert.ok(byId(view,'usage-resets-dashed-resets-fixture'));assert.ok(byId(view,'usage-resets-solid-resets-fixture').hoverStyle);}
  else {assert.equal(count.kids.length,1,'Zero and missing counts have no underline strokes');assert.equal(count.style.underline,undefined);assert.equal(count.hoverStyle,null,'Zero and missing counts stay plain, including on hover');}
  assert.ok(byId(view,'usage-resets-link-resets-fixture'),'Older servers and zero counts retain the browser fallback');
}
view=card({...cardEntry,report:{status:'error',error:'Fixture unavailable'},lastSuccessful:{fetchedAt:'2030-01-01',report:cardEntry.report}});
assert.ok(text(view).includes('Last known usage'));assert.ok(text(view).includes('1 available'),'Cached counts are identified as last known usage');
for(const sourceLabel of ['Claude','Copilot'])assert.equal(byId(card({...cardEntry,sourceLabel}),'usage-resets-resets-fixture'),undefined,'The reset-credit row is Codex-only');
// The dialog's one Refresh usage disables/dims and rotates; cards have no refresh of their own.
const claude={id:'claude-report',sourceLabel:'Claude',checkedAt:Date.now(),report:{status:'available',windows:[]}};
const all=['usage-refresh',`usage-refresh-${available.id}`,`usage-refresh-${claude.id}`];
for(const failure of [false,true]) {
  setup({host:'pc2',reports:[available,claude]});replyReports=[available,claude];summaryMode=false;viewInstance.machine=machine;
  view=viewInstance.render();
  const id='usage-refresh',action=byId(view,id);
  assert.deepEqual(all.filter(buttonId=>byId(view,buttonId)),[id],'Only the global refresh exists');
  assert.equal(nodes(view).filter(n=>n.style.asset?.[0]?.endsWith('/refresh.svg')).length,1,'No card carries a refresh icon');
  assert.equal(action.style.disabled[0],false);
  action.events.on_click({},cx);action.events.on_click({},cx);
  assert.equal(timers.length,1,'Repeated pre-paint clicks start feedback once');
  assert.equal(jobs.length,1,'Clicks share the collector single-flight guard');
  assert.equal(storage.get(key(machine,'cache')).reportId,null,'The manual refresh is never scoped to one report');
  view=viewInstance.render();
  const button=byId(view,id);
  assert.equal(button.style.disabled[0],true);assert.equal(button.style.opacity[0],0.4);assert.equal(button.style.tooltip,undefined);
  assert.ok(button.style.accessibility_label[0]);
  assert.equal(button.style.cursor_pointer,undefined);assert.equal(button.hoverStyle,null);
  assert.equal(button.kids[0].style.spin?.[0],900,'The refresh icon rotates');
  button.events.on_click({},cx);assert.equal(jobs.length,1,'Disabled callbacks do not refresh');
  assert.equal(byId(view,'usage-options'),undefined,'The dialog has no settings gear');
  assert.equal(byId(view,'usage-header-progress'),undefined,'No moving header line');
  for(const entry of [available,claude])assert.equal(byId(view,`usage-provider-${entry.id}-progress`),undefined);
  fail=failure;await drain({feedback:false});view=viewInstance.render();
  const request=JSON.parse(executions[0].args.at(-1));
  assert.equal(request.refresh,true);assert.equal(request.reportId,undefined);assert.equal(request.sourceId,undefined,'Refresh usage asks every provider and account');
  assert.equal(storage.get(key(machine,'cache')).loading,false);assert.equal(byId(view,id).style.disabled[0],true,'Fast refresh feedback lasts 600ms');
  assert.equal(byId(view,id).kids[0].style.spin?.[0],900,'Completed fast requests still animate through the floor');
  finishFeedback();view=viewInstance.render();
  assert.equal(byId(view,id).style.disabled[0],false);assert.equal(byId(view,id).kids[0].style.spin,undefined,'Success or failure stops rotation');
  assert.equal(executions[0].options.on,'pc2','Refresh stays bound to the selected machine');
}
// A long request outlives minimum feedback; loading still owns one spinner.
{
  setup({reports:[available,claude]});replyReports=[available,claude];summaryMode=false;viewInstance.machine=machine;view=viewInstance.render();byId(view,'usage-refresh').events.on_click({},cx);finishFeedback();view=viewInstance.render();
  assert.equal(byId(view,'usage-refresh').style.disabled[0],true);assert.equal(byId(view,'usage-refresh').kids[0].style.spin?.[0],900);
  await drain();view=viewInstance.render();assert.equal(byId(view,'usage-refresh').style.disabled[0],false);assert.equal(byId(view,'usage-refresh').kids[0].style.spin,undefined);
}
// Pre-account-integration caches/errors must not suppress a fresh collection.
setup({reports:[available]});storage.set(key(null,'cache'),{version:4,reports:[available],at:Date.now(),error:'old transport failure'});
view=viewInstance.render();assert.match(byId(view,'usage-summary-open').style.accessibility_label[0],/---/);
assert.equal(vm.runInContext('cache(null).error',context),undefined,'The old transport error is invalidated, not carried into the new dialog');
// Organization-aware Claude IDs retain old pins only when the match is unique.
for(const ambiguous of [false,true]) {
  setup({reports:[available]});
  replyReports=[{...available,id:'new',previousId:'report'},...(ambiguous?[{...available,id:'other',previousId:'report'}]:[])];
  context.testCx=cx;vm.runInContext('refresh(null,testCx,{force:true})',context);await drain();
  assert.equal(storage.get(key(null,'preferences')).pins[0],ambiguous?quota:JSON.stringify(['new','weekly']));
}
// Saved tab order follows the same unambiguous migration.
for(const ambiguous of [false,true]) {
  setup({reports:[available],prefs:{accountOrder:{codex:['kept','report']}}});
  replyReports=[{...available,id:'new',previousId:'report'},...(ambiguous?[{...available,id:'other',previousId:'report'}]:[])];
  vm.runInContext('refresh(null,testCx,{force:true})',context);await drain();
  assert.equal(JSON.stringify(storage.get(key(null,'preferences')).accountOrder.codex),JSON.stringify(ambiguous?['kept','report']:['kept','new']),'Tab order keeps its slot across an ID migration');
}
// A rate-limited account keeps its last numbers and its Retry-After is passed back
// to the collector, including on manual refreshes.
setup({reports:[available]});
const limited={id:'report',sourceLabel:'Codex',report:{status:'error',error:'Usage requests are rate limited. Try again later.',retryAt:Date.now()+900000}};
replyReports=[limited];vm.runInContext('refresh(null,testCx,{force:true})',context);await drain();
let kept=storage.get(key(null,'cache')).reports[0];
assert.equal(kept.report.status,'error');assert.deepEqual(kept.lastSuccessful.report,available.report,'A failed refresh keeps the last known usage');
assert.match(vm.runInContext('problem(cache(null).reports[0].report)',context),/Next check after \d+:\d\d[AP]M\.$/);
vm.runInContext('refresh(null,testCx,{force:true})',context);await drain();
assert.equal(JSON.parse(executions.at(-1).args.at(-1)).hold.report,limited.report.retryAt,'Refreshes carry the provider back-off to the collector');
assert.deepEqual(storage.get(key(null,'cache')).reports[0].lastSuccessful.report,available.report,'Repeated failures do not discard the last known usage');
// An account another machine fetched within the TTL is not requested again.
setup({host:'pc2',reports:[]});storage.set(key('pc2','cache'),{version:5,reports:[],at:0});
const elsewhere={...available,account:{id:'account',label:'local@example.test'},fetchedAt:'2030-01-01T00:00:00.000Z',checkedAt:Date.now()};
storage.set(key(null,'cache'),{version:5,reports:[elsewhere,{...elsewhere,id:'stale',checkedAt:Date.now()-601000},{...elsewhere,id:'anonymous',account:{}}],at:Date.now()});
replyReports=[{id:'report',sourceLabel:'Codex',account:{id:'account'},fetchedAt:'now',report:{status:'reused'}}];
vm.runInContext("refresh('pc2',testCx)",context);await drain();
assert.deepEqual(JSON.parse(executions.at(-1).args.at(-1)).reuse,['report'],'Only fresh, account-identified reports are reused');
kept=storage.get(key('pc2','cache')).reports[0];
assert.deepEqual(kept.report,available.report);assert.equal(kept.checkedAt,elsewhere.checkedAt,'Reused reports keep their original fetch time');assert.equal(kept.account.label,'local@example.test');
vm.runInContext("refresh('pc2',testCx,{force:true})",context);await drain();
assert.deepEqual(JSON.parse(executions.at(-1).args.at(-1)).reuse,[],'A manual refresh asks the provider itself');
// A recent collection must not extend the age of an older reused quota.
clock=Date.now();context.Date=class extends RealDate{static now(){return clock;}};
const older={...elsewhere,checkedAt:clock-590000},sibling={...elsewhere,id:'sibling',checkedAt:clock};
storage.clear();storage.set(key('pc2','preferences'),{pins:[quota]});
storage.set(key('pc2','cache'),{version:5,reports:[older,sibling],at:clock});
replyReports=[{...older,report:available.report},{...sibling,report:{status:'reused'}}];
clock+=10001;const countBefore=executions.length;
vm.runInContext("refresh('pc2',testCx)",context);await drain();
assert.equal(executions.length,countBefore+1,'Reused quota refreshes at its own expiry, not ten minutes after local reuse');
assert.deepEqual(JSON.parse(executions.at(-1).args.at(-1)).reuse,['sibling'],'The newer sibling is reused rather than queried early');
assert.equal(storage.get(key('pc2','cache')).reports[0].checkedAt,clock);
assert.equal(storage.get(key('pc2','cache')).reports[1].checkedAt,sibling.checkedAt);
vm.runInContext("refresh('pc2',testCx)",context);await drain();assert.equal(executions.length,countBefore+1,'Fresh cache remains single-flight/TTL guarded');
context.Date=RealDate;delete context.testCx;
// Account dropdown defaults to the opening Claude session and only filters UI.
const firstClaude={...claude,id:'claude-one',sourceId:'claude',account:{id:'one',organizationId:'org',email:'one@example.test'}};
const secondClaude={...claude,id:'claude-two',sourceId:'claude',account:{id:'two',organizationId:'org',email:'two@example.test'}};
setup({reports:[available,firstClaude,secondClaude]});summaryMode=false;
focusSnapshot={terminal:'t1'};terminalSnapshot=[{address:'t1',program:{key:'claude'},labels:{'custom.claude.email':'two@example.test','custom.claude.account':'two','custom.claude.organization':'org','custom.claude.at':String(Date.now()),'custom.claude.state':'ok'}}];
viewInstance=new context.UsageView();viewInstance.init({}, {...cx,focus_handle:()=>({focus:()=>{focusSnapshot=null;}}),timer:{...cx.timer,every(){}}});
view=viewInstance.render();assert.ok(byId(view,'usage-report-claude-two'));assert.equal(byId(view,'usage-report-claude-one'),undefined);
const tabs=byId(view,'usage-accounts-claude'),claudeCard=byId(view,'usage-report-claude-two');
assert.equal(claudeCard.kids[1],tabs,'Account tabs sit directly under the card header, above the quotas');
assert.ok(tabs.style.border_b_1,'A hairline runs under the tab strip');assert.ok(byId(view,'usage-accounts-claude-strip').style.overflow_x_scrollbar,'Many or long accounts scroll sideways instead of wrapping');
const tabOne=byId(view,'usage-accounts-claude-claude-one'),tabTwo=byId(view,'usage-accounts-claude-claude-two');
assert.equal(text(tabTwo),'two@example.test');assert.equal(text(tabOne),'one@example.test');
assert.equal(tabTwo.style.border_color[0],context.theme().accent,'The shown account is underlined');assert.equal(tabOne.style.border_color[0],'#00000000');
for(const tab of [tabOne,tabTwo]){assert.equal(tab.style.tab_index[0],0,'Every tab is a keyboard stop');assert.equal(tab.style.role[0],'button');assert.ok(tab.style.max_w,'Long labels truncate at a maximum width');}
assert.equal(tabOne.style.tooltip,undefined,'A draggable tab has no tooltip that only repeats its label');assert.match(tabTwo.style.accessibility_label[0],/two@example\.test, shown/);
assert.ok(byId(view,'usage-accounts-claude-claude-one-label').style.truncate);
assert.equal(byId(view,'usage-claude-account'),undefined,'No bottom account dropdown');
assert.equal(focusSnapshot,null,'The dialog took focus after capturing the terminal');
assert.doesNotMatch(text(view),/Automatic|This session|Viewing usage|Showing all|not reported/,'No extra account annotations in Usage');
assert.equal(byId(view,'usage-accounts-claude-auto'),undefined);assert.equal(byId(view,'usage-accounts-claude-all'),undefined,'The tabs contain accounts only');
const beforeSelectionExec=executions.length,beforeSelectionJobs=jobs.length;
tabOne.events.on_click({},cx);view=viewInstance.render();
assert.ok(byId(view,'usage-report-claude-one'));assert.equal(byId(view,'usage-report-claude-two'),undefined);assert.ok(byId(view,'usage-report-report'),'Codex is unaffected');
assert.equal(executions.length,beforeSelectionExec);assert.equal(jobs.length,beforeSelectionJobs,'Choosing an account never launches a helper or switches a login');
assert.equal(vm.runInContext('preferences(null).claudeAutomatic',context),true,'Manual inspection does not disable the Automatic setting');
viewInstance.accountOverride=null;view=viewInstance.render();assert.ok(byId(view,'usage-report-claude-two'),'Opening again in Automatic mode prefers the session over the last inspection');
storage.set(key(null,'preferences'),{pins:[quota],claudeAutomatic:false});view=viewInstance.render();
assert.ok(byId(view,'usage-report-claude-one'));assert.equal(byId(view,'usage-report-claude-two'),undefined,'Automatic off remembers the inspected account');
storage.set('custom.usage.local.claudeSelection','auto');view=viewInstance.render();assert.ok(byId(view,'usage-report-claude-one'));assert.equal(byId(view,'usage-report-claude-two'),undefined,'Automatic off cannot follow a legacy auto selection');
storage.set('custom.usage.local.claudeSelection','claude-one');
storage.set(key(null,'preferences'),{pins:[quota],claudeAutomatic:true});terminalSnapshot[0].labels['custom.claude.at']='1';view=viewInstance.render();
assert.ok(byId(view,'usage-report-claude-one'));assert.equal(byId(view,'usage-report-claude-two'),undefined);assert.doesNotMatch(text(view),/Showing|not reported yet|Viewing|Automatic/,'Unknown context silently retains the remembered email, with no session claim');
storage.set(key(null,'cache'),{version:5,reports:[available,secondClaude],at:Date.now()});view=viewInstance.render();
{
  // One account: the same strip slot and hairline, a bright label, no underline and nothing to press.
  const strip=byId(view,'usage-accounts-claude'),only=byId(view,'usage-accounts-claude-claude-two');
  assert.ok(strip.style.border_b_1,'The hairline runs across the card as with several accounts');assert.equal(byId(view,'usage-report-claude-two').kids[1],strip);
  assert.deepEqual(nodes(strip).filter(n=>/^usage-accounts-claude-claude-[a-z]+$/.test(n.style.id?.[0]??'')).map(n=>n.style.id[0]),['usage-accounts-claude-claude-two'],'Exactly one tab');
  assert.equal(text(only),'two@example.test');assert.equal(only.style.border_color[0],'#00000000','No accent underline with nothing to choose');assert.equal(only.style.text_color[0],'#fff','Bright like an active tab');
  assert.equal(only.events.on_click,undefined);assert.equal(only.hoverStyle,null);assert.equal(only.style.tab_index,undefined,'Not a keyboard stop');assert.equal(only.style.role,undefined,'Not a control');
  assert.equal(byId(view,'usage-account-claude-two'),undefined,'No quiet single-account label');
  assert.ok(!nodes(strip).some(n=>n.style.asset?.[0]?.endsWith('/chevron-down.svg')),'No chevron');
}
// The global refresh updates every saved account, including those behind other tabs.
for(const host of [null,'pc2'])for(const accountFailure of [false,true]){
  const initial=[available,{...firstClaude,report:available.report},{...secondClaude,report:available.report}];
  setup({host,reports:initial,prefs:{pins:[quota,JSON.stringify(['claude-two','weekly'])]}});summaryMode=false;viewInstance.machine=host;viewInstance.accountOverride='claude-one';
  const beforePins=JSON.stringify(storage.get(key(host,'preferences')).pins);
  replyReports=[{...available,report:{status:'available',windows:[]}},
    {...firstClaude,report:{status:'available',windows:[{id:'weekly',usedPct:45}]}},
    {...secondClaude,report:accountFailure?{status:'error',error:'Fixture failure'}:{status:'available',windows:[{id:'weekly',usedPct:70}]}},
    {...firstClaude,id:'claude-new',account:{id:'new',email:'new@example.test'}}];
  const shownBefore=viewInstance.render();assert.equal(byId(shownBefore,'usage-refresh-claude-one'),undefined,'No per-provider refresh');
  byId(shownBefore,'usage-refresh').events.on_click({},cx);assert.equal(storage.get(key(host,'cache')).reportId,null);await drain();
  const request=JSON.parse(executions.at(-1).args.at(-1));assert.equal(request.sourceId,undefined);assert.equal(request.reportId,undefined,'Hidden tabs are collected too');assert.equal(executions.at(-1).options.on,host);
  const reports=storage.get(key(host,'cache')).reports;assert.equal(reports.find(e=>e.id==='report').report.windows.length,0,'Every provider is refreshed');assert.equal(reports.find(e=>e.id==='claude-one').report.windows[0].usedPct,45);assert.ok(reports.some(e=>e.id==='claude-new'),'Provider discovery can add an account absent from the old cache');
  const second=reports.find(e=>e.id==='claude-two');if(accountFailure)assert.deepEqual(second.lastSuccessful.report,available.report);else assert.equal(second.report.windows[0].usedPct,70);
  assert.equal(JSON.stringify(storage.get(key(host,'preferences')).pins),beforePins);assert.equal(viewInstance.accountOverride,'claude-one');assert.ok(byId(viewInstance.render(),'usage-report-claude-one'),'Refresh does not change the inspected account');
}
// Pinned quotas of several Claude accounts are told apart by the email's local part.
view=setup({reports:[available,{...firstClaude,report:available.report},{...secondClaude,report:available.report}],prefs:{pins:[quota,JSON.stringify(['claude-one','weekly']),JSON.stringify(['claude-two','weekly'])]}});
assert.equal(byId(view,'usage-summary-open').style.accessibility_label[0],'Codex · Weekly · 82% left\nClaude · Weekly · 82% left (one)\nClaude · Weekly · 82% left (two)');
assert.equal(byId(view,'usage-summary-open').style.tooltip,undefined,'The hover card replaces the one-line native tooltip');
{
  // One left-aligned column per field, so the separators line up across rows.
  const columns=byId(view,'usage-summary-hint').kids[1].kids,cells=i=>columns[i].kids.map(row=>row.kids[0]);
  assert.equal(columns.length,6);
  assert.deepEqual(cells(0),['Codex','Claude','Claude']);assert.deepEqual(cells(3),['·','·','·']);assert.deepEqual(cells(5),['','(one)','(two)']);
}
// One Settings choice must not remove a manual target or borrow its expiry.
{
  const {claudeReport}=createRequire(import.meta.url)('../mods/custom-usage/bridge.cjs');
  const grant=(id,day,extra=[])=>({id,ends_at:new Date(2035,0,day,12).toISOString(),usable_now:true,resets_left:1,
    clears:['five_hour','seven_day','seven_day_overage_included',...extra]});
  const report=claudeReport({cedar_ember:{eligible:true,grants:[grant('narrow',10),grant('wide',20,['seven_day_cowork','seven_day_oauth_apps'])]}});
  const groups=report.claudeResets.groups;
  const cached=[{...groups[0],left:2,grants:[...groups.flatMap(g=>g.grants),...groups[0].grants]}];
  for(const rows of [groups,cached]) {
    const entry={...cardEntry,sourceId:'claude',sourceLabel:'Claude',report:{...report,claudeResets:{available:2,groups:rows}}};
    setup({reports:[entry]});summaryMode=false;viewInstance.machine=null;viewInstance.resetsOpen=new Set([entry.id]);
    assert.equal(byId(card(entry),`usage-claude-resets-rows-${entry.id}`).kids.length,2);
    for(const [id,day] of [['narrow',10],['wide',20]]) {
      const target=`${entry.id}:${id}`,line=byId(card(entry),`usage-claude-reset-line-${target}`);
      assert.equal(text(line.kids[0]),'Full reset');
      assert.equal(text(line.kids[1]),`Expires Jan ${day}${new Date().getFullYear()===2035?'':', 2035'}`);
      line.events.on_hover(true,cx);
      assert.equal(text(byId(card(entry),`usage-claude-reset-${target}`)),'Reset');
    }
    assert.equal(executions.length,0);
  }
}
// Compare the value's right inset from the card content edge, including the
// disclosure's bleed. The pin itself is the reference, not a copied pixel offset.
function valueInset(row,bleed=0) {
  const slot=row.kids.at(-1);
  assert.ok(row.style.items_center && slot.style.flex_none);
  return bleed+(row.style.pr??row.style.px??[0])[0]+row.style.gap[0]+slot.style.size[0];
}
for(const zoom of [1,1.3]) {
  uiZoom=zoom;
  const copilot=card({...cardEntry,sourceId:'copilot',sourceLabel:'Copilot',account:{id:'octo-sample'},
    report:{status:'available',windows:[],balances:[{id:'ai_credits_used',label:'AI credits',used:56900}],
      premiumUsage:{used:2,byModel:[{model:'Sample',used:2,discounted:1,billed:1}]}}});
  const tokens=byId(copilot,`usage-tokens-${cardEntry.id}`),period=tokens.kids.at(-1);
  const group=nodes(copilot).find(n=>n.kids.includes(tokens)),credits=group.kids.at(-1);
  assert.equal(text(credits.kids[0]),'AI credits');assert.equal(credits.kids[1],'56900 used');
  assert.equal(group.style.gap[0],tokens.style.gap[0],'Credits follow the token row rhythm');
  const codex=card({...cardEntry,report:{...available.report,resetCredits:{available:0}}});
  const weekly=nodes(codex).find(n=>n.kids.at(-1)?.kind==='toggle');
  const resets=byId(codex,`usage-resets-${cardEntry.id}`);
  const premium=byId(copilot,`usage-premium-${cardEntry.id}`);
  for(const row of [weekly,credits,resets,...premium.kids]) {
    assert.equal(valueInset(row)*zoom,valueInset(period)*zoom);
    assert.equal(row.kids.at(-1).style.size[0],period.kids.at(-1).style.size[0]);
    if(row!==weekly)assert.equal(nodes(row).some(n=>n.kind==='toggle'),false,'No extra pin');
  }
}
uiZoom=1;
// Both providers/count widths keep the button right-aligned under the count,
// with a stable slot even when the button is hidden.
for(const sourceLabel of ['Claude','Codex'])for(const available of [2,12]) {
  const field=sourceLabel==='Claude'?'claudeResets':'codexResets';
  const group={name:'Full reset',left:1,grantId:'centre',usable:true};
  const entry={...cardEntry,sourceId:sourceLabel.toLowerCase(),sourceLabel,
    report:{status:'available',windows:[],[field]:{available,groups:[group]}}};
  setup({reports:[entry]});summaryMode=false;viewInstance.machine=null;viewInstance.resetsOpen=new Set([entry.id]);
  const render=()=>card(entry),rid=`usage-claude-reset-line-${entry.id}:centre`,bid=`usage-claude-reset-${entry.id}:centre`;
  const hidden=render();assert.equal(byId(hidden,bid),undefined,'Button remains hidden off hover');
  byId(hidden,rid).events.on_hover(true,cx);
  const tree=render(),slot=byId(tree,`${rid}-slot`),button=byId(tree,bid);
  const block=byId(tree,`usage-claude-resets-${entry.id}`),header=byId(block,`usage-claude-resets-${entry.id}-toggle`);
  const line=byId(tree,rid),bleed=block.style.mx[0],plain=byId(card(cardEntry),`usage-resets-${cardEntry.id}`);
  assert.equal(text(byId(tree,`usage-claude-resets-count-${entry.id}`)),`${available} available`);
  assert.equal(valueInset(header,bleed),valueInset(plain));assert.equal(valueInset(line,bleed),valueInset(plain));
  assert.equal(header.style.h[0],line.style.h[0]);assert.ok(slot.style.justify_end);
  assert.equal(slot.kids[0],button);assert.equal(byId(hidden,`${rid}-slot`).style.w[0],slot.style.w[0]);
  assert.equal(slot.style.w[0],80);assert.equal(slot.style.h[0],28);
  assert.equal(byId(tree,rid).kids.at(-1).style.size[0],28,'Same trailing chevron box and gap as the header');
  for(const property of ['w','min_w','max_w'])assert.equal(button.style[property][0],80);
  for(const property of ['h','min_h','max_h'])assert.equal(button.style[property][0],24);
  assert.equal(nodes(slot).some(n=>n.events.on_size_change),false,'Alignment has no measurement callbacks');
  byId(tree,rid).events.on_hover(false,cx);assert.equal(byId(render(),bid),undefined);
}
// Dialog and Settings share names even for cached raw provider names. Formatting
// changes neither native row geometry nor provider facts or consent identities.
for(const host of [null,'pc2'])for(const sourceLabel of ['Claude','Codex'])for(const left of [1,3])for(const [name,expected] of [
  ['Overage_included reset','Fable reset'],['Included overage reset','Fable reset'],
  ['Fable reset','Fable reset'],['Full reset','Full reset'],['FUTURE_MODEL_reset','Future model reset'],
]){
  const field=sourceLabel==='Claude'?'claudeResets':'codexResets';
  const group={name,typeId:'["model:overage_included","session"]',covers:['model:overage_included','session'],left,grantId:'naming',usable:true};
  const entry={...cardEntry,sourceId:sourceLabel.toLowerCase(),sourceLabel,account:{id:'naming-account',organizationId:'naming-org'},
    report:{status:'available',windows:[],[field]:{available:left,groups:[group]}}};
  const before=structuredClone(entry);
  setup({host,reports:[entry]});summaryMode=false;viewInstance.machine=host;viewInstance.resetsOpen=new Set([entry.id]);
  context.resetLabelEntry=entry;
  const option=vm.runInContext('resetChoiceGroups([resetLabelEntry]).find(group=>group.id===resetLabelEntry.sourceId).groups[0].options[0]',context);
  assert.equal(option.label,expected);
  assert.equal(option.key,JSON.stringify([entry.sourceId,entry.account.id,entry.account.organizationId,group.typeId]));
  const render=()=>card(entry),rid=`usage-claude-reset-line-${entry.id}:naming`,bid=`usage-claude-reset-${entry.id}:naming`;
  const line=byId(render(),rid);
  assert.equal(text(line.kids[0]),left>1?`${option.label} · ${left}`:option.label);
  assert.doesNotMatch(text(line.kids[0]),/_/);
  assert.equal(line.kids[0].style.w[0],132,'Naming does not resize the reset name column');
  byId(render(),rid).events.on_hover(true,cx);
  assert.equal(byId(render(),bid).style.accessibility_label[0],`${option.label}: reset for free`);
  byId(render(),bid).events.on_click({},cx);
  assert.equal(byId(render(),bid).style.accessibility_label[0],`${option.label}: confirm reset`);
  viewInstance.claiming=`${entry.id}:naming`;
  assert.equal(byId(render(),bid).style.accessibility_label[0],`${option.label}: resetting`);
  assert.deepEqual(entry,before,'Names never rewrite provider facts');
}
// Reset success is silent for every kind/provider. Exercise the actual card,
// claim controller, store refresh and shared collapsible; only transport is fake.
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
const originalExec=context.exec;
for(const host of [null,'pc2'])for(const sourceLabel of ['Claude','Codex'])for(const name of ['Full reset','Fable reset','Future reset']){
  const resetField=sourceLabel==='Claude'?'claudeResets':'codexResets';
  const group={name,left:2,endsAt:'2030-01-02T00:00:00Z',grantId:'grant-one',usable:true};
  const entry={...cardEntry,sourceId:sourceLabel.toLowerCase(),sourceLabel,account:{id:'fixture-account',organizationId:'fixture-org'},
    report:{status:'available',windows:[{id:'weekly',label:'Weekly',usedPct:100}],
      [resetField]:{available:2,groups:[group]}}};
  setup({host,reports:[entry]});summaryMode=false;viewInstance.machine=host;viewInstance.resetsOpen=new Set([entry.id]);
  const current=()=>storage.get(key(host,'cache')).reports[0];
  const render=()=>viewInstance.card(context.theme(),current(),{remaining:true,pins:[]},storage.get(key(host,'cache')));
  const prefix=`usage-claude-resets-${entry.id}`,outcome=`usage-claude-reset-outcome-${entry.id}`;
  const clipHeight=tree=>byId(tree,`${prefix}-clip`).style.h[0];
  const before=render(),height=clipHeight(before);
  const quotaKey=JSON.stringify([entry.id,'weekly']);
  byId(before,`usage-track-${quotaKey}`).events.on_size_change({width:200,height:4},cx);
  assert.equal(byId(render(),`usage-fill-${quotaKey}`).style.w[0],0);
  const claimed=deferred(),collected=deferred(),claimStarted=deferred(),collectionStarted=deferred();
  context.exec=async(command,args,options)=>{
    if(args[0]?.endsWith('reset-journal.cjs'))return originalExec(command,args,options);
    const request=JSON.parse(args.at(-1));
    if(request.action){
      executions.push({command,args,options});claimStarted.resolve();await claimed.promise;
      assert.equal(request.action,sourceLabel==='Claude'?'claude-reset':'codex-reset');
      assert.equal(request.grantId,group.grantId);assert.equal(options.on,host);
      return {code:0,stdout:JSON.stringify({result:'reset'})};
    }
    collectionStarted.resolve();await collected.promise;return originalExec(command,args,options);
  };
  const rid=`usage-claude-reset-line-${entry.id}:${group.grantId}`,bid=`usage-claude-reset-${entry.id}:${group.grantId}`;
  byId(render(),rid).events.on_hover(true,cx);
  byId(render(),bid).events.on_click({},cx);assert.equal(text(byId(render(),bid)),'Confirm');
  byId(render(),bid).events.on_click({},cx);
  const claimJob=jobs.pop();jobs.length=0; // discard only the confirmation-expiry job
  const claimCx={...cx,sleep:async()=>{if(jobs.length)await jobs.shift()(claimCx);}};
  const running=claimJob(claimCx);await claimStarted.promise;
  const busy=()=>{const tree=render();assert.equal(text(byId(tree,bid)),'Resetting…');assert.equal(byId(tree,bid).style.disabled[0],true);assert.equal(byId(tree,outcome),undefined);assert.equal(clipHeight(tree),height);};
  busy();claimed.resolve();await collectionStarted.promise;busy();
  replyReports=[{...entry,report:{...entry.report,windows:[{id:'weekly',label:'Weekly',usedPct:0}],
    [resetField]:{available:1,groups:[{...group,left:1,endsAt:'2030-01-12T00:00:00Z',grantId:'grant-two'}]}}}];
  collected.resolve();await running;
  const after=render();assert.equal(viewInstance.claiming,null);assert.equal(viewInstance.resetOutcome,null);
  assert.equal(byId(after,outcome),undefined,'Success adds no description node');
  assert.doesNotMatch(text(after),/used\. Limits refilled|did not finish/);
  assert.equal(clipHeight(after),height,'Completing a reset adds no section height');
  assert.equal(byId(after,`${prefix}-body`).style.pt[0],byId(before,`${prefix}-body`).style.pt[0]);
  assert.equal(text(byId(after,`usage-claude-resets-count-${entry.id}`)),'1 available');
  assert.match(text(after),/Expires Jan 12/);assert.doesNotMatch(text(after),/All expire/);
  const fill=byId(after,`usage-fill-${quotaKey}`);assert.equal(fill.style.w[0],200);
  assert.equal(fill.style.transition[0],'width');assert.equal(fill.style.transition[1].duration,700);
  assert.equal(fill.style.transition[1].easing,'ease-out');
  const collectRequest=JSON.parse(executions.at(-1).args.at(-1));
  assert.equal(collectRequest.refresh,true);assert.equal(collectRequest.reportId,entry.id);assert.equal(collectRequest.sourceId,undefined,'Reset follow-up is account-scoped for both providers');
}
// Transport failures and every provider refusal retain the existing message slot.
for(const sourceLabel of ['Claude','Codex'])for(const [reply,message] of [
  [{error:'Fixture reset failed.'},'Fixture reset failed.'],
  [{result:'already_used'},'That reset was already used.'],
  [{result:'not_limited'},'Nothing to reset yet: use it once you hit a limit.'],
  [{result:'cooldown'},'Resets are cooling down. Try again later.'],
  [{result:'ineligible'},'This account can’t use that reset.'],
  [{result:'unavailable'},'That reset isn’t available right now.'],
  [{result:'rate_limited'},'Too many requests. Try again shortly.'],
  [{result:'unknown'},'The reset did not finish.'],
]){
  const group={name:'Full reset',left:1,grantId:'grant-one',usable:true};
  const entry={...cardEntry,sourceId:sourceLabel.toLowerCase(),sourceLabel,report:{status:'available',windows:[],
    [sourceLabel==='Claude'?'claudeResets':'codexResets']:{available:1,groups:[group]}}};
  setup({reports:[entry]});replyReports=[entry];viewInstance.machine=null;viewInstance.resetsOpen=new Set([entry.id]);
  const render=()=>card(storage.get(key(null,'cache')).reports[0]);
  const before=render(),prefix=`usage-claude-resets-${entry.id}`;
  context.exec=async(command,args,options)=>args[0]?.endsWith('reset-journal.cjs')?originalExec(command,args,options):JSON.parse(args.at(-1)).action?{code:0,stdout:JSON.stringify(reply)}:originalExec(command,args,options);
  viewInstance.startClaim(entry,group,`${entry.id}:${group.grantId}`,cx);
  await jobs.shift()({...cx,sleep:async()=>{if(jobs.length)await jobs.shift()(cx);}});
  const after=render(),outcome=byId(after,`usage-claude-reset-outcome-${entry.id}`);
  assert.equal(text(outcome),message);assert.equal(outcome.style.h[0],18);
  assert.equal(byId(after,`${prefix}-clip`).style.h[0],byId(before,`${prefix}-clip`).style.h[0]+20,'Failures retain their original feedback space');
  assert.equal(viewInstance.claiming,null);
  const other=card({...entry,id:'other-account'});assert.equal(byId(other,'usage-claude-reset-outcome-other-account'),undefined,'Failure stays on the initiating card');
}
context.exec=originalExec;
// Separate mounted dialog and sidebar copies consume the same publication. A reset
// must still collect after a slow pre-reset request, not silently exhaust its wait.
for(const host of [null,'pc2'])for(const sourceLabel of ['Claude','Codex'])for(const slow of [false,true,'timeout'])for(const failure of [false,true]){
  let clock=Date.now();context.Date=class extends Date{static now(){return clock;}};
  const entry={...available,id:'reset-target',sourceId:sourceLabel.toLowerCase(),sourceLabel,
    account:{id:'target',organizationId:'org'},report:{status:'available',windows:[{id:'weekly',label:'Weekly',usedPct:100}]}};
  const sibling={...entry,id:'other-account',account:{id:'other',organizationId:'org'},report:available.report};
  const targetPin=JSON.stringify([entry.id,'weekly']),siblingPin=JSON.stringify([sibling.id,'weekly']);
  setup({host,reports:[entry,sibling],prefs:{pins:[targetPin,siblingPin]}});
  const sidebarContext=vm.createContext({...context,props:()=>({summary:true}),spaces:()=>[{active:true,machine:host}]});loadUsage(sidebarContext);
  const sidebar=new sidebarContext.UsageView(),dialog=new context.UsageView();dialog.machine=host;dialog.accountOverride=entry.id;
  const otherHost=host===null?'pc2':null,otherCache={version:5,reports:[entry,sibling],at:Date.now()};
  storage.set(key(otherHost,'cache'),otherCache);
  const beforePins=JSON.stringify(storage.get(key(host,'preferences')).pins);
  let sidebarTree,dialogTree,collects=0,sleeps=0;
  const paint=()=>{
    sidebarTree=sidebar.render();
    const mode=summaryMode;summaryMode=false;dialogTree=dialog.render();summaryMode=mode;
  };
  const set=context.setShared;
  context.setShared=(k,v)=>{set(k,v);paint();};paint();
  assert.match(byId(sidebarTree,'usage-summary-open').style.accessibility_label[0],/0% left/);
  if(slow)storage.set(key(host,'cache'),{...storage.get(key(host,'cache')),loading:true,request:'pre-reset',started:clock});
  context.exec=async(command,args,options)=>{
    if(args[0]?.endsWith('reset-journal.cjs'))return originalExec(command,args,options);
    const request=JSON.parse(args.at(-1));assert.equal(options.on,host);
    if(request.action){
      if(slow){dialog.machine=otherHost;dialog.accountOverride=sibling.id;paint();}
      return {code:0,stdout:JSON.stringify({result:'reset'})};
    }
    assert.equal(request.reportId,entry.id);assert.equal(request.sourceId,undefined);assert.deepEqual(request.reuse,[]);
    collects++;return {code:0,stdout:JSON.stringify({reports:[{...entry,report:failure?{status:'error',error:'Fixture read failed.'}:{...entry.report,windows:[{id:'weekly',label:'Weekly',usedPct:7}]}},
      {...sibling,report:{...sibling.report,windows:[{id:'weekly',label:'Weekly',usedPct:99}]}}]})};
  };
  const claimCx={...cx,sleep:async()=>{
    sleeps++;clock+=500;
    if(slow===true&&sleeps===130)context.setShared(key(host,'cache'),{...storage.get(key(host,'cache')),loading:false,request:null});
    if(jobs.length)await jobs.shift()(claimCx);
  }};
  dialog.startClaim(entry,{grantId:'one'},'reset-target:one',claimCx);
  await jobs.shift()(claimCx);
  assert.equal(collects,1,'A successful reset must not lose its fresh collection behind a slow pre-reset read');
  if(failure){
    assert.match(byId(sidebarTree,'usage-summary-open').style.accessibility_label[0],/0% left/,'A failed follow-up retains the depleted quota, never a fabricated refill');
    assert.doesNotMatch(text(byId(dialogTree,'usage-report-reset-target')),/93% left/);
  }else{
    assert.match(byId(sidebarTree,'usage-summary-open').style.accessibility_label[0],/93% left/,'Shared completion repaints the mounted sidebar without a tick or Refresh all');
    if(!slow)assert.match(text(byId(dialogTree,'usage-report-reset-target')),/93% left/,'Dialog and sidebar use the same authoritative values');
  }
  assert.equal(JSON.stringify(storage.get(key(host,'preferences')).pins),beforePins);
  assert.equal(dialog.machine,slow?otherHost:host);assert.equal(dialog.accountOverride,slow?sibling.id:entry.id);
  if(slow&&sourceLabel==='Claude')assert.doesNotMatch(text(dialogTree),/93% left/,'Completion cannot retarget the newly inspected Claude account');
  if(slow&&sourceLabel==='Codex'&&!failure) {
    assert.match(text(byId(dialogTree,'usage-report-reset-target')),/93% left/,'The same Codex account on a peer shows the shared fresh facts without retargeting');
    assert.equal(byId(dialogTree,'usage-report-other-account'),undefined,'The peer account sits behind its tab on the same Codex card');assert.ok(byId(dialogTree,'usage-accounts-codex-other-account'));
    assert.equal(storage.get(key(otherHost,'cache')).reports.find(e=>e.id==='other-account')?.report.windows[0].usedPct??18,18,'Unrelated peer account stays unchanged');
  }
  assert.equal(storage.get(key(otherHost,'cache')),otherCache);
  const retainedSibling=storage.get(key(host,'cache')).reports.find(e=>e.id===sibling.id);
  if(slow==='timeout') {
    assert.equal(retainedSibling.report.status,'error','A scoped follow-up cannot revive a sibling invalidated by the full-machine timeout');
    assert.deepEqual(retainedSibling.lastSuccessful.report,sibling.report,'Last-good sibling facts stay available as history only');
    assert.equal(retainedSibling.actionRead,null);
    assert.equal(text(byId(sidebarTree,`usage-summary-value-${siblingPin}`)),'82%','Unrefreshed sibling retains display-only history in the footer');
  }else assert.deepEqual(retainedSibling,sibling);
  context.setShared=set;context.exec=originalExec;context.Date=Date;
}
// Codex and Copilot logins share one card per provider; tabs choose the shown account.
{
  const weekly=usedPct=>[{id:'weekly',label:'Weekly',usedPct}];
  const codexOne={...available,id:'codex-one',sourceId:'codex',account:{id:'c1',label:'alpha@example.test'},report:{status:'available',windows:weekly(10),balances:[{id:'credits',label:'Credits',remaining:0,unit:'credits'}]}};
  const codexTwo={...available,id:'codex-two',sourceId:'codex',account:{id:'c2',label:'a.really.long.codex.address.for.narrow.panels@example.test'},report:{status:'error',error:'Fixture failure'},
    lastSuccessful:{fetchedAt:available.fetchedAt,report:{status:'available',windows:weekly(40),balances:[{id:'credits',label:'Credits',remaining:0,unit:'credits'}]}}};
  const copilotOne={id:'copilot-one',sourceId:'copilot',sourceLabel:'Copilot',checkedAt:Date.now(),fetchedAt:available.fetchedAt,account:{login:'octo-one',label:'octo-one'},
    report:{status:'available',windows:[],balances:[{id:'ai_credits_used',label:'AI credits',used:5,unit:'credits'}]}};
  const copilotTwo={...copilotOne,id:'copilot-two',account:{login:'octo-two',label:'octo-two'}};
  // Pins and the order were saved while each login had its own card.
  const pins=[JSON.stringify(['codex-one','weekly']),JSON.stringify(['codex-two','weekly'])];
  let summary=setup({reports:[codexOne,copilotOne,codexTwo,copilotTwo],prefs:{pins,order:['copilot','codex']}});
  assert.equal((byId(summary,'usage-summary-open').style.accessibility_label[0].match(/Codex · Weekly/g)??[]).length,2,'Pins of every account keep showing in the sidebar');
  summaryMode=false;viewInstance.machine=null;view=viewInstance.render();
  const cards=()=>nodes(view).map(n=>n.style.id?.[0]).filter(id=>/^usage-report-[a-z-]+$/.test(id)&&!id.startsWith('usage-report-header'));
  assert.deepEqual(cards(),['usage-report-copilot-one','usage-report-codex-one'],'One card per provider, in the order saved for separate cards');
  for(const provider of ['codex','copilot'])assert.ok(byId(view,`usage-accounts-${provider}`),`${provider} accounts are tabs`);
  assert.equal(byId(view,'usage-report-codex-one').kids[1],byId(view,'usage-accounts-codex'),'Tabs sit under the header');
  assert.equal(text(byId(view,'usage-accounts-copilot-copilot-two')),'octo-two','Copilot tabs name the login');
  const hidden=byId(view,'usage-accounts-codex-codex-two');
  assert.ok(byId(view,'usage-accounts-codex-codex-two-note'),'A hidden account that needs attention keeps a dot on its tab');
  assert.match(hidden.style.tooltip[0],/: Refresh required$/);assert.equal(byId(view,'usage-accounts-codex-codex-one-note'),undefined);
  assert.doesNotMatch(text(view),/Credits/,'Codex shows no credits balance');assert.match(text(view),/AI credits/,'Copilot keeps its AI credits');
  assert.equal(JSON.stringify(storage.get(key(null,'preferences')).pins),JSON.stringify(pins));
  // The grip: the Settings asset, quiet at rest, stronger on card hover, inside the drag source.
  const grip=byId(view,'usage-grip-codex-one'),card=byId(view,'usage-report-codex-one');
  assert.ok(grip.style.cursor_grab);assert.equal(grip.style.cursor_pointer,undefined);assert.equal(grip.style.tooltip[0],'Drag to reorder');
  { // On Windows GPUI shows the arrow for the grab hand: the grip and the held surface show the pointing hand.
    appPlatform='windows';delete viewInstance.reorderDrag;let w=viewInstance.render(),g=byId(w,'usage-grip-codex-one');
    assert.ok(g.style.cursor_pointer,'Windows: the pointing hand on the grip');assert.equal(g.style.cursor_grab,undefined);
    assert.equal(g.style.size[0],28,'The hover target stays the 28px box around the 14px dots');
    assert.equal(byId(w,'usage-scroll-frame').style.cursor_pointer,undefined,'No hand on the frame at rest');
    viewInstance.drag.begin('codex',{position:{x:0,y:0}},cx);viewInstance.drag.over({pressed_button:'left',position:{x:0,y:40}},'copilot',cx);w=viewInstance.render();
    assert.ok(byId(w,'usage-scroll-frame').style.cursor_pointer,'The hand stays while dragging, off the grip too');assert.ok(byId(w,'usage-grip-codex-one').style.cursor_pointer);
    assert.equal(byId(w,'usage-drag-surface').style.cursor_pointer,undefined,'The hover-tracking surface is never restyled');
    viewInstance.drag.reset();appPlatform=undefined;delete viewInstance.reorderDrag;
  }assert.ok(nodes(grip).some(n=>n.style.asset?.[0]?.endsWith('/grip.svg')));
  assert.equal(grip.style.text_color[0],'#888');assert.equal(byId(view,'usage-report-header-codex-one').kids.at(-1),grip,'The grip ends the header, in the pin column');
  assert.equal(grip.style.size[0],28,'Same box as a pin');assert.ok(nodes(card).includes(grip));
  const [shownGrip,shownCard]=(w=>[byId(w,'usage-grip-codex-one'),byId(w,'usage-report-codex-one')])(viewInstance.render());
  shownCard.events.on_mouse_down({position:{x:0,y:0}},cx);assert.equal(viewInstance.drag.current,null,'The card body is not a drag source');
  shownGrip.events.on_mouse_down({position:{x:0,y:0}},cx);shownCard.events.on_mouse_down({position:{x:0,y:0}},cx);
  assert.ok(viewInstance.drag.current,'A press on the grip drags the card');viewInstance.drag.reset();
  card.events.on_hover(true,cx);view=viewInstance.render();assert.equal(byId(view,'usage-grip-codex-one').style.text_color[0],'#aaa','Card hover strengthens the grip');
  assert.equal(byId(view,'usage-grip-copilot-one').style.text_color[0],'#888','Only the hovered card');
  // Choosing a tab shows that account only; nothing is collected or switched.
  const beforeExec=executions.length,beforeJobs=jobs.length;
  byId(view,'usage-accounts-codex-codex-two').events.on_click({},cx);view=viewInstance.render();
  assert.ok(byId(view,'usage-report-codex-two'));assert.equal(byId(view,'usage-report-codex-one'),undefined);assert.ok(byId(view,'usage-report-copilot-one'),'Other providers are unaffected');
  assert.equal(byId(view,'usage-accounts-codex-codex-two-note'),undefined,'The shown account never carries the dot; its card says it');
  assert.ok(byId(view,'usage-accounts-codex').events.on_mouse_down,'A press in the strip, its scrollbar included, does not start a card drag');
  assert.equal(executions.length,beforeExec);assert.equal(jobs.length,beforeJobs,'Choosing a tab never collects or switches a login');
  assert.equal(storage.get('custom.usage.local.codexSelection'),'codex-two','The choice is remembered for this machine');
  assert.doesNotMatch(text(view),/Credits/,'A saved last-known Codex report shows no credits either');assert.match(text(view),/Last known usage/);
  viewInstance=new context.UsageView();viewInstance.machine=null;view=viewInstance.render();assert.ok(byId(view,'usage-report-codex-two'),'Reopening shows the remembered Codex account');
  storage.set('custom.usage.local.codexSelection','removed');view=viewInstance.render();assert.ok(byId(view,'usage-report-codex-one'),'A removed account falls back to the first');
  assert.equal(storage.get('custom.usage.pc2.codexSelection'),undefined);
  // One card: nothing to reorder, no grip; one account: one tab, no dot even when it needs attention.
  setup({reports:[codexOne]});summaryMode=false;viewInstance.machine=null;view=viewInstance.render();
  assert.equal(byId(view,'usage-grip-codex-one'),undefined,'No grip with one card');assert.ok(byId(view,'usage-accounts-codex'),'One account keeps the strip');
  assert.equal(text(byId(view,'usage-accounts-codex-codex-one')),'alpha@example.test');assert.equal(byId(view,'usage-accounts-codex-codex-one').style.tooltip[0],'alpha@example.test');
  setup({reports:[codexTwo]});summaryMode=false;viewInstance.machine=null;view=viewInstance.render();
  assert.match(text(view),/Refresh required/);assert.equal(byId(view,'usage-accounts-codex-codex-two-note'),undefined,'The card already says it: no dot on the only tab');
  const nameless={...codexOne,id:'codex-anon',account:{id:'anon'}};setup({reports:[nameless]});summaryMode=false;viewInstance.machine=null;view=viewInstance.render();
  assert.equal(byId(view,'usage-accounts-codex'),undefined,'No known account name: no strip, as before');
}
// Account tabs drag to reorder; the saved order drives the tabs and the widget, never the shown account.
{
  const weekly=usedPct=>[{id:'session',label:'Session',shortLabel:'5h',usedPct},{id:'weekly',label:'Weekly',shortLabel:'wk',usedPct}];
  const account=(sourceId,id,label,usedPct)=>({...available,id,sourceId,sourceLabel:sourceId==='claude'?'Claude':'Codex',account:{id,label,email:sourceId==='claude'?label:undefined},report:{status:'available',windows:weekly(usedPct)}});
  const codexA=account('codex','codex-a','a@example.test',10),codexB=account('codex','codex-b','b@example.test',20),codexC=account('codex','codex-c','c@example.test',30);
  const claudeX=account('claude','claude-x','x@example.test',40),claudeY=account('claude','claude-y','y@example.test',50);
  const pin=(id,w)=>JSON.stringify([id,w]);
  const pins=[pin('codex-b','weekly'),pin('claude-y','weekly'),pin('codex-a','weekly'),pin('codex-b','session'),pin('claude-x','session')];
  const reports=[claudeX,claudeY,codexA,codexB,codexC];
  setup({reports,prefs:{pins,order:['codex','claude']}});
  // Native GPUI refuses ScrollHandle.new() during render: the strips' handles come from init().
  const handles=context.ScrollHandle;let made=0;context.ScrollHandle={new:()=>{made++;return handles.new();}};
  viewInstance.tabScroll=undefined;viewInstance.init({}, {...cx,focus_handle:()=>({focus(){}}),timer:{...cx.timer,every(){}}});
  assert.equal(made,3,'One handle per provider strip, made in init');jobs.length=0;
  context.ScrollHandle={new:()=>{throw Error('ScrollHandle.new() cannot run during render');}};
  const widget=()=>{summaryMode=true;const v=viewInstance.render();summaryMode=false;return byId(v,'usage-summary-open').style.accessibility_label[0].split('\n');};
  const dialog=()=>{summaryMode=false;viewInstance.machine=null;return viewInstance.render();};
  const at=x=>({pressed_button:'left',position:{x,y:10},local_position:{x:x%100,y:10},bounds:{x:0,y:0,width:100,height:32}});
  const dragTab=(provider,from,over,x=20)=>{
    let v=dialog();byId(v,`usage-accounts-${provider}-${from}`).events.on_mouse_down(at(250),cx);
    v=dialog();byId(v,`usage-accounts-${provider}-${over}`).events.on_mouse_move(at(x),cx);
    return dialog();
  };
  const release=(v,provider)=>{byId(v,`usage-accounts-${provider}`).events.on_mouse_up({},cx);return dialog();};
  const tabs=(v,provider)=>byId(v,`usage-accounts-${provider}-strip`).kids.map(k=>k.style.id[0].replace(`usage-accounts-${provider}-`,''));
  const prefs=()=>JSON.parse(JSON.stringify(storage.get(key(null,'preferences'))));
  const rows=()=>widget().map(r=>r.replace(/ left.*$/,''));
  assert.deepEqual(rows(),['Codex · Weekly · 90%','Codex · Session · 80%','Codex · Weekly · 80%','Claude · Session · 60%','Claude · Weekly · 50%'],
    'Without a tab order: card order, accounts as reported (A, B), then card rows (Session before Weekly)');
  let v=dialog();assert.deepEqual(tabs(v,'codex'),['codex-a','codex-b','codex-c']);
  assert.ok(byId(v,'usage-report-codex-a'),'Codex shows its first account (no tab ever chosen)');assert.ok(byId(v,'usage-report-claude-x'),'Automatic Claude shows its fallback account');
  // Drag Codex C before A: saved, tabs reordered, the shown account unchanged, the card drag untouched.
  v=dragTab('codex','codex-c','codex-a');
  assert.equal(viewInstance.drag.current,null,'A tab press never starts the card drag');assert.ok(viewInstance.tabDrag.active);
  assert.ok(byId(v,'usage-accounts-codex-drop-line'),'The drop line shows in the strip');
  v=release(v,'codex');
  assert.deepEqual(prefs().accountOrder,{codex:['codex-c','codex-a','codex-b']});assert.deepEqual(prefs().order,['codex','claude'],'The card order is unchanged');
  assert.deepEqual(tabs(v,'codex'),['codex-c','codex-a','codex-b']);
  assert.ok(byId(v,'usage-report-codex-a'),'A reorder never changes the shown account, even with C now first');
  assert.equal(storage.get(key(null,'codexSelection')),undefined,'and saves no account choice');
  // Drag Claude Y before X with Automatic on: Automatic stays on and X stays shown.
  v=release(dragTab('claude','claude-y','claude-x'),'claude');
  assert.deepEqual(prefs().accountOrder.claude,['claude-y','claude-x']);assert.ok(byId(v,'usage-report-claude-x'));
  assert.ok(viewInstance.accountOverride==null,'Automatic Claude account stays on');assert.equal(storage.get('custom.usage.local.claudeSelection'),undefined);
  // The widget follows at once: Codex (A then B: C has no pins), then Claude (Y then X).
  assert.deepEqual(rows(),['Codex · Weekly · 90%','Codex · Session · 80%','Codex · Weekly · 80%','Claude · Weekly · 50%','Claude · Session · 60%'],'Claude Y now comes before X');
  // The narrow fallback and its hover list use the same order.
  width=120;summaryMode=true;{const n=viewInstance.render(),label=byId(n,'usage-summary-open').style.accessibility_label[0].split('\n').map(r=>r.replace(/ left.*$/,''));
    assert.deepEqual(label,['Codex · Weekly · 90%','Codex · Session · 80%','Codex · Weekly · 80%','Claude · Weekly · 50%','Claude · Session · 60%'],'Narrow sidebar: same order');}
  width=248;summaryMode=false;
  // Escape during a tab drag cancels only the drag; the next Escape closes the dialog.
  let closes=0;const close=context.closeOverlay;context.closeOverlay=()=>closes++;
  v=dragTab('codex','codex-b','codex-c');
  byId(v,'usage-dialog').events.on_key_down({key:'escape'},cx);assert.equal(closes,0,'Escape cancels the drag, not the dialog');assert.equal(viewInstance.tabDrag.current,null);
  v=release(dialog(),'codex');assert.deepEqual(prefs().accountOrder.codex,['codex-c','codex-a','codex-b'],'A cancelled drag saves nothing');
  byId(dialog(),'usage-dialog').events.on_key_down({key:'escape'},cx);assert.equal(closes,1);context.closeOverlay=close;
  // A card drag never moves a tab.
  v=dialog();byId(v,'usage-report-claude-x').events.on_mouse_down(at(10),cx);v=dialog();
  byId(v,'usage-accounts-codex-codex-a').events.on_mouse_move(at(60),cx);assert.equal(viewInstance.tabDrag.current,null);viewInstance.drag.reset();
  // A refresh replaces the accounts mid-drag: the drop lands before the same tab; an absent account keeps its place.
  v=dragTab('codex','codex-b','codex-a');
  storage.set(key(null,'cache'),{...storage.get(key(null,'cache')),reports:[claudeX,claudeY,codexB,codexA]});
  v=release(dialog(),'codex');
  assert.deepEqual(prefs().accountOrder.codex,['codex-c','codex-b','codex-a'],'C is missing but keeps its first place; B lands before A');
  storage.set(key(null,'cache'),{...storage.get(key(null,'cache')),reports});
  assert.deepEqual(tabs(dialog(),'codex'),['codex-c','codex-b','codex-a'],'When C returns it is back in its place');
  // One account: no drag.
  storage.set(key(null,'cache'),{...storage.get(key(null,'cache')),reports:[claudeX,codexA]});v=dialog();
  assert.equal(byId(v,'usage-accounts-codex-codex-a').events.on_mouse_down,undefined,'One account: nothing to drag');
  context.ScrollHandle=handles;summaryMode=true;
}
console.log('PASS: stale widget/dialog navigation, provider recovery, account tabs for every provider, global-only refresh, drag grip, no Codex credits, reset success silence/stable height/refill/refresh, mounted sidebar publication, failure feedback, account context and single-flight refresh');
