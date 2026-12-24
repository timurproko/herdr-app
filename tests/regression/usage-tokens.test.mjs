// Copilot CLI token periods: collector, store, card and sidebar widget.
// Made-up stores, accounts and numbers only; no credentials, network or real commands.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const require=createRequire(import.meta.url);
const collector=require('../mods/custom-usage/tokens.cjs'),bridge=require('../mods/custom-usage/bridge.cjs');
const model=await import('../mods/custom-usage/model.js');
const { DatabaseSync }=require('node:sqlite');
const root=new URL('../',import.meta.url);

// ---- 1. Collector: one read-only query per run, sums per local-time period ----
const now=new Date(2030,0,15,12,0,0).getTime();
const starts=model.tokenPeriodStarts(now);
assert.deepEqual(starts.map(p=>p.id),['today','7d','30d']);
assert.ok(starts.every(p=>/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.000Z$/.test(p.start)),'Period starts travel as ISO UTC strings, never numbers');
assert.equal(new Date(starts[0].start).getHours(),0,'Today starts at local midnight');
assert.equal(Math.round((Date.parse(starts[0].start)-Date.parse(starts[1].start))/86400000),6,'Last 7 days is today plus the six days before');
assert.equal(Math.round((Date.parse(starts[0].start)-Date.parse(starts[2].start))/86400000),29,'Last 30 days is today plus the 29 days before');
const base=fs.mkdtempSync(path.join(os.tmpdir(),'usage-tokens-'));
const config=(users,last=users[0])=>JSON.stringify({...(last?{lastLoggedInUser:last}:{}),loggedInUsers:users});
const octo={host:'https://github.com',login:'Octo-Sample'};
function store(name,{users=[octo],rows=[],columns=true,write=true}={}) {
  const home=path.join(base,name),dir=path.join(home,'.copilot');fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'config.json'),config(users));
  if(!write)return home;
  const db=new DatabaseSync(path.join(dir,'session-store.db'));db.exec('PRAGMA journal_mode=WAL');
  db.exec(`CREATE TABLE assistant_usage_events (id INTEGER PRIMARY KEY AUTOINCREMENT, session_id TEXT NOT NULL, model TEXT NOT NULL,
    input_tokens INTEGER, output_tokens INTEGER, cache_read_tokens INTEGER, cache_write_tokens INTEGER, reasoning_tokens INTEGER,
    ${columns?'total_nano_aiu INTEGER, ':''}api_endpoint TEXT, created_at TEXT DEFAULT (datetime('now')))`);
  const insert=db.prepare(`INSERT INTO assistant_usage_events (session_id,model,input_tokens,output_tokens,cache_read_tokens,cache_write_tokens,${columns?'total_nano_aiu,':''}created_at) VALUES (?,?,?,?,?,?,${columns?'?,':''}?)`);
  for(const r of rows)insert.run('fixture-session','fixture-model',r.i,r.o,r.r??0,r.w??0,...(columns?[r.billed===false?null:1]:[]),r.at);
  db.close();return home;
}
const ago=(days,hours=0)=>new Date(now-days*86400000-hours*3600000).toISOString();
const rows=[
  {i:9000,o:900,at:ago(45)},                                   // outside every period
  {i:1000,o:100,r:600,w:100,at:ago(20)},                       // 30 days only
  {i:2000,o:200,at:ago(3)},                                    // 7 and 30 days
  {i:4000,o:400,at:ago(2),billed:false},                       // no Copilot billing data: left out, counted
  {i:500,o:50,r:200,at:new Date(now-3600000).toISOString().replace('T',' ').replace(/\.\d+Z$/,'')}, // SQLite datetime() format, today
  {i:300,o:30,at:ago(0,1)},                                    // today, ISO format
];
const home=store('one',{rows});
const read=await collector.copilotTokens(starts,{home,env:{}});
assert.equal(read.status,'available');
assert.equal(read.attribution.login,'Octo-Sample');
assert.deepEqual(read.periods.map(p=>p.tokens),[880,3080,4180],'Input (cached included) plus output, per period; today counts in all three');
assert.deepEqual(read.periods.map(p=>p.calls),[2,3,4]);
assert.equal(read.periods[2].cacheRead,800);assert.equal(read.periods[2].cacheWrite,100);assert.equal(read.periods[2].output,380);
assert.equal(read.unbilled,1,'Calls without Copilot billing data are left out and counted');
assert.deepEqual(read.periods.map(p=>p.start),starts.map(p=>p.start),'Each value keeps its period start');
assert.doesNotMatch(JSON.stringify(read),/fixture-session|fixture-model|session-store|\.copilot/,'Only sums leave the collector');
// The store's data is never modified: the same rows read back unchanged.
const check=new DatabaseSync(path.join(home,'.copilot/session-store.db'),{readOnly:true});
assert.equal(check.prepare('SELECT count(*) AS n FROM assistant_usage_events').get().n,rows.length);check.close();
// Empty store: zeros, because it was read. Missing store, old format, odd times, no node:sqlite: unknown.
const empty=await collector.copilotTokens(starts,{home:store('empty'),env:{}});
assert.equal(empty.status,'available');assert.deepEqual(empty.periods.map(p=>p.tokens),[0,0,0]);
const missing=await collector.copilotTokens(starts,{home:store('missing',{write:false}),env:{}});
assert.equal(missing.status,'unknown');assert.equal(missing.periods[0].tokens,undefined,'Unknown never shows as 0');
assert.ok(!fs.existsSync(path.join(base,'missing/.copilot/session-store.db')),'A missing store is never created');
assert.equal((await collector.copilotTokens(starts,{home:store('old',{columns:false,rows}),env:{}})).status,'unknown','A store without Copilot billing data is an unknown format');
assert.equal((await collector.copilotTokens(starts,{home:store('odd',{rows:[{i:1,o:1,at:`${ago(1).slice(0,10)}Tnot-a-time`}]}),env:{}})).status,'unknown','Unparsable times make the result unknown');
const noSqlite=await collector.copilotTokens(starts,{home,env:{},sqlite:null});
assert.equal(noSqlite.status,'unknown');assert.match(noSqlite.reason,/node:sqlite/);assert.doesNotMatch(noSqlite.reason,/\d+\.\d+/,'The reason names the capability, not a version');
assert.equal(await collector.copilotTokens(starts,{home:path.join(base,'none'),env:{}}),undefined,'No Copilot CLI on the machine: no fact at all');
assert.equal(await collector.copilotTokens([{id:'today',start:Date.parse(starts[0].start)}],{home,env:{}}),undefined,'Numeric period starts are refused');
// Attribution: one github.com login and nothing in the environment that could change the account or host.
for(const [env,why] of [[{GH_TOKEN:'x'},/token/],[{COPILOT_GITHUB_TOKEN:'x'},/token/],[{GITHUB_TOKEN:'x'},/token/],[{GH_HOST:'ghe.example.test'},/host/],[{COPILOT_GH_HOST:'https://ghe.example.test/'},/host/]]) {
  const r=await collector.copilotTokens(starts,{home,env});assert.equal(r.attribution.login,null);assert.match(r.attribution.reason,why);assert.equal(r.status,'available');
}
assert.equal((await collector.copilotTokens(starts,{home,env:{GH_HOST:'github.com'}})).attribution.login,'Octo-Sample','A github.com host override still attributes');
assert.equal((await collector.copilotTokens(starts,{home:store('two',{users:[octo,{host:'https://github.com',login:'sample-two'}]}),env:{}})).attribution.login,null,'Several logins: not tied to any');
assert.equal((await collector.copilotTokens(starts,{home:store('ghe',{users:[{host:'https://ghe.example.test',login:'octo'}]}),env:{}})).attribution.login,null,'Enterprise login: not tied');
// The quota bridge never reads tokens: they have their own worker, packed and run
// as its own command-line argument exactly as the store runs it.
const quotaHome=store('quota',{rows});
const options={home:quotaHome,env:{},now,readJson:async()=>null,ghToken:async()=>'fixture-secret-github',
  requestJson:async()=>{throw Error('No network in this test');}};
const collected=await bridge.collect({tokens:starts},options);
assert.equal(collected.copilotTokens,undefined,'The quota bridge leaves tokens to their worker');
assert.ok(collected.reports.every(r=>r.report?.copilotTokens===undefined),'Tokens never ride on a quota report');
const packed=fs.readFileSync(new URL('../mods/custom-usage/tokens.cjs',import.meta.url),'utf8');
assert.match(packed,/^\/\/ [^\n]*\neval\(require\('node:zlib'\)\.gunzipSync/,'The token worker ships packed like the bridge');
const runWorker=userHome=>JSON.parse(execFileSync(process.execPath,['--no-warnings','--input-type=commonjs','-e',packed,'--',JSON.stringify({tokens:starts})],
  {encoding:'utf8',env:{...Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(COPILOT_|GH_|GITHUB_TOKEN)/.test(k))),HOME:userHome,USERPROFILE:userHome}}));
assert.deepEqual(runWorker(quotaHome).copilotTokens.periods.map(p=>p.tokens),[880,3080,4180],'The packed worker reads the store');
assert.deepEqual(runWorker(path.join(base,'none')),{},'No Copilot CLI on the machine answers an empty fact');
fs.rmSync(base,{recursive:true,force:true});

// ---- 2. Compact values and pin model ----
assert.deepEqual([0,999,1000,1049,12345,6123456,18400000,999999999,1.2e9].map(model.compactTokens),['0','999','1K','1K','12.3K','6.1M','18.4M','1B','1.2B']);
assert.equal(model.compactTokens(NaN),null);assert.equal(model.exactTokens(6123456),'6,123,456');
const today=model.tokenPeriodStarts(Date.now());
const machineTokens=(over={})=>({status:'available',attribution:{login:'Octo-Sample'},unbilled:0,
  periods:today.map((p,i)=>({...p,calls:3,input:[1000000,6000000,18000000][i],output:[100000,123456,400000][i],cacheRead:500000,cacheWrite:0,tokens:[1100000,6123456,18400000][i]})),...over});
// A rejected quota read carries only account.id: tokens still match it, without case.
const copilot={id:'copilot:octo',sourceId:'copilot',sourceLabel:'Copilot',account:{id:'octo-sample',label:'octo-sample'},fetchedAt:new Date().toISOString(),report:{status:'unavailable',problem:{kind:'rejected',status:401}}};
const view=model.tokenView(copilot,machineTokens());
assert.equal(view.state,'available');assert.deepEqual(view.rows.map(r=>r.value.tokens),[1100000,6123456,18400000]);
assert.equal(model.tokenView({...copilot,account:{id:'someone-else'}},machineTokens()).state,'unattributed');
assert.equal(model.tokenView({...copilot,account:{login:'OCTO-SAMPLE',id:'x'}},machineTokens()).state,'available','login wins over id, compared without case');
assert.equal(model.tokenView({...copilot,sourceId:'codex'},machineTokens()),null);
// Midnight: a value read for an earlier period start is unknown, never stale.
const yesterday=model.tokenView(copilot,machineTokens(),Date.now()+86400000);
assert.ok(yesterday.rows.every(r=>r.value===null&&r.stale),'After midnight every period waits for a new read');
const tokenPin=period=>model.windowKey('copilot:octo',model.tokenWindowId(period));
const quotaPin=model.windowKey('claude:one','weekly');
const claude={id:'claude:one',sourceId:'claude',sourceLabel:'Claude',checkedAt:Date.now(),report:{status:'available',windows:[{id:'weekly',label:'Weekly',usedPct:12}]}};
const prefs=model.prefs({pins:[quotaPin,tokenPin('7d'),tokenPin('today')]});
const priorPins=[...prefs.pins];
let choices=model.summaryWindows([claude,copilot],prefs,Date.now(),{copilotTokens:machineTokens()});
assert.deepEqual(choices.map(c=>c.available),[true,true,true],'Token pins sit beside percentage pins');
const seven=list=>list.find(c=>c.key===tokenPin('7d'));
assert.deepEqual(choices.map(c=>c.key),[quotaPin,tokenPin('today'),tokenPin('7d')],'Token periods follow the card rows (Today, Last 7 days), not pin order');
assert.equal(seven(choices).window.tokens,6123456);assert.equal(choices[0].window.usedPct,12,'The percentage pin is unchanged');
assert.deepEqual(prefs.pins,priorPins,'Saved pins are not rewritten');
// Retention inside a period, unknown after rollover or for another account.
const history=model.summaryHistory([claude,copilot],prefs.pins,[],machineTokens());
choices=model.summaryWindows([claude,copilot],prefs,Date.now(),{summaryHistory:history});
assert.equal(seven(choices).available,true,'A failed read keeps the last known value inside its period');
choices=model.summaryWindows([claude,copilot],prefs,Date.now()+86400000,{summaryHistory:history});
assert.equal(seven(choices).available,false,'Rolled-over values are unknown, not last-known');assert.equal(choices[0].available,true);
choices=model.summaryWindows([claude,{...copilot,account:{id:'someone-else'}}],prefs,Date.now(),{summaryHistory:history});
assert.equal(seven(choices).available,false,'History never moves to another account');
choices=model.summaryWindows([claude,copilot],prefs,Date.now(),{copilotTokens:machineTokens({attribution:{login:null,reason:'Several logins'}})});
assert.equal(seven(choices).available,false,'Unattributed tokens never show under a pin');
choices=model.summaryWindows([claude,copilot],prefs,Date.now(),{copilotTokens:machineTokens({status:'unknown',reason:'Store missing'})});
assert.equal(seven(choices).available,false,'Unknown never shows as a number');

// ---- 3. Store, card and widget with the real Usage modules ----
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
const byId=(tree,id)=>nodes(tree).find(n=>n.style.id?.[0]===id);
const text=tree=>nodes(tree).flatMap(n=>n.style.invisible?[]:n.kids.filter(k=>typeof k==='string')).join('\n');
let summaryMode=true,width=248,reply={reports:[]},fail=false,tokenReply={},tokenFail=false;
const storage=new Map(),jobs=[],executions=[],tokenExecutions=[];
const context=vm.createContext({
  pluginIsEnabled:()=>true,checking:()=>false,
  View:class{},div:()=>element(),svg:asset=>element('svg').asset(asset),h_flex:()=>element('hflex'),v_flex:()=>element('vflex'),
  settings:()=>({zoom:1}),spaces:()=>[{active:true,machine:null}],layout:()=>({id:'sidebar',size:{px:width}}),props:()=>({summary:summaryMode}),
  machinePicker:()=>element('machine-picker'),Toggle:{new:()=>element('toggle')},Scrollbar:{vertical:()=>element('scrollbar')},Popup:{new:id=>element('popup').id(id)},ScrollHandle:{new:()=>({offset:()=>({x:0,y:0}),viewport_size:()=>({width:0,height:0}),content_size:()=>({width:0,height:0}),scroll_to_item(){}})},Popover:{new:id=>element('popover').id(id)},HoverCard:{new:id=>element('hovercard').id(id)},
  focused:()=>({}),terminals:()=>[],
  theme:()=>({foreground:'#fff',muted:'#aaa',dim:'#888',hover:'#333',done:'#0f0',border:'#444',accent:'#4af',ansi3:'#fc3'}),
  shared:k=>storage.get(k),setShared:(k,v)=>storage.set(k,v),appWindow:()=>({active:true}),appHome:()=>'/fixture',machines:()=>[{name:null},{name:'pc2'}],
  readTextFile:async file=>file.endsWith('/tokens.cjs')?'synthetic token worker: never executed':'synthetic collector: never executed',pluginFile:(id,name)=>`/fixture/plugins/${id}/${name}`,
  exec:async(command,args,options)=>{
    if(args[0]?.endsWith('reset-journal.cjs'))return {code:0,stdout:'{}'};
    if(args[2]?.startsWith('synthetic token worker')){tokenExecutions.push({args,options});return tokenFail?{code:1}:{code:0,stdout:JSON.stringify(tokenReply)};}
    executions.push({args,options});return fail?{code:1}:{code:0,stdout:JSON.stringify(reply)};},
  openOverlay(){},closeOverlay(){},
});
for(const file of ['lib/ui.js','mods/custom-usage/model.js','mods/custom-usage/plugins/usage/store.js','mods/custom-usage/claude-context.js','mods/custom-usage/accounts.js','mods/custom-usage/panel-kit.js','mods/custom-usage/reorder.js','mods/custom-usage/modal-layout.js','mods/custom-usage/settings-kit.js','mods/custom-usage/main.js']){
  const source=fs.readFileSync(new URL(file,root),'utf8').replace(/^import .*;\r?\n/gm,'').replace('export default class Usage','class Usage').replace(/^export \{[^\n]+\r?\n/gm,'').replace(/export /g,'');
  vm.runInContext(source,context);
}
vm.runInContext('const uiButton=button;globalThis.UsageView=Usage;',context);
const cx={stop_propagation(){},notify(){},sleep:async()=>{},spawn:fn=>jobs.push(fn),timer:{after(){}}};
context.testCx=cx;
const drain=async()=>{while(jobs.length)await jobs.shift()(cx);};
const key=part=>`custom.usage.local.${part}`;
let usage;
function setup({pins=[],cache={}}={}) {
  storage.clear();jobs.length=executions.length=tokenExecutions.length=0;fail=tokenFail=false;
  storage.set(key('preferences'),{pins});storage.set(key('cache'),{version:5,reports:[claude,copilot],at:Date.now(),loading:false,...cache});
  usage=new context.UsageView();usage.machine=null;
}
// Store: every refresh runs the token worker beside the bridge, on the same machine,
// sends ISO starts and keeps the machine fact apart from reports.
setup();
reply={reports:[{...copilot,report:{status:'reused'}},{...claude,report:{status:'reused'}}]};tokenReply={copilotTokens:machineTokens()};
vm.runInContext('refresh(null,testCx,{force:true})',context);await drain();
const request=JSON.parse(tokenExecutions.at(-1).args.at(-1));
assert.deepEqual(request.tokens.map(p=>p.id),['today','7d','30d']);assert.ok(request.tokens.every(p=>typeof p.start==='string'),'Starts are sent as ISO strings');
assert.equal(tokenExecutions.at(-1).options.on,executions.at(-1).options.on,'Tokens are read on the machine the quotas come from');
assert.equal(JSON.parse(executions.at(-1).args.at(-1)).tokens,undefined,'The bridge request carries no token periods');
let saved=storage.get(key('cache'));
assert.equal(saved.copilotTokens.periods[1].tokens,6123456,'Tokens land in the machine cache even when every quota report is reused');
assert.ok(saved.reports.every(r=>r.copilotTokens===undefined&&r.report?.copilotTokens===undefined));
fail=true;tokenReply={copilotTokens:machineTokens({unbilled:3})};vm.runInContext('refresh(null,testCx,{force:true})',context);await drain();
assert.equal(storage.get(key('cache')).copilotTokens.unbilled,3,'A failed quota run still stores the new token read');
fail=false;tokenFail=true;vm.runInContext('refresh(null,testCx,{force:true})',context);await drain();
assert.equal(storage.get(key('cache')).copilotTokens.unbilled,3,'A failed token read keeps the previous one');
tokenFail=false;tokenReply={error:'Copilot CLI tokens could not be read.'};vm.runInContext('refresh(null,testCx,{force:true})',context);await drain();
assert.equal(storage.get(key('cache')).copilotTokens.unbilled,3,'A token worker error keeps the previous read');
tokenReply={};reply={reports:[copilot]};vm.runInContext('refresh(null,testCx,{force:true})',context);await drain();
assert.equal(storage.get(key('cache')).copilotTokens,undefined,'A machine without Copilot CLI drops the fact');
// Rollover: a cache collected before local midnight is collected again despite the TTL.
setup({cache:{copilotTokens:machineTokens(),at:Date.parse(today[0].start)-1000}});reply={reports:[]};tokenReply={copilotTokens:machineTokens()};
vm.runInContext('refresh(null,testCx)',context);assert.equal(jobs.length,1,'First refresh after midnight reads tokens again');
setup({cache:{copilotTokens:machineTokens()}});vm.runInContext('refresh(null,testCx)',context);assert.equal(jobs.length,0,'Otherwise the TTL still guards collection');
// Card: three rows with value, unit and the shared pin; no bar.
setup({pins:[tokenPin('7d')],cache:{copilotTokens:machineTokens()}});summaryMode=false;
let tree=usage.render(),card=byId(tree,'usage-report-copilot:octo');
assert.ok(card,'The Copilot card renders');
assert.match(text(byId(card,'usage-tokens-copilot:octo')),/Copilot CLI on this computer[\s\S]*Today[\s\S]*1\.1M tokens[\s\S]*Last 7 days[\s\S]*6\.1M tokens[\s\S]*Last 30 days[\s\S]*18\.4M tokens/);
for(const period of ['today','7d','30d']) {
  const row=byId(card,`usage-window-${tokenPin(period)}`),pin=byId(row,`usage-pin-${tokenPin(period)}`);
  assert.equal(pin.kind,'toggle');assert.equal(pin.style.pressed[0],period==='7d');
  assert.equal(nodes(row).some(n=>String(n.style.id?.[0]??'').startsWith('usage-progress')),false,'No progress bar for tokens');
}
assert.match(byId(card,`usage-token-value-${tokenPin('7d')}`).style.tooltip[0],/^6,123,456 tokens: 5,500,000 input, 500,000 cache read, 0 cache write, 123,456 output$/);
assert.match(byId(card,'usage-tokens-scope-copilot:octo').style.tooltip[0],/environment[\s\S]*logged out/,'The hover states what the total may also count');
byId(card,`usage-pin-${tokenPin('today')}`).events.on_change(true,cx);
assert.equal(JSON.stringify(storage.get(key('preferences')).pins),JSON.stringify([tokenPin('7d'),tokenPin('today')]),'The token pin uses the existing pin model');
storage.set(key('cache'),{...storage.get(key('cache')),copilotTokens:machineTokens({unbilled:2})});
assert.match(byId(usage.render(),'usage-tokens-scope-copilot:octo').style.tooltip[0],/2 calls without Copilot billing data/);
// Unattributed: one muted line, no number. Unknown: reason, no number, never 0.
storage.set(key('cache'),{...storage.get(key('cache')),copilotTokens:machineTokens({attribution:{login:null,reason:'Copilot CLI has several logins on this computer and does not record which one made each call.'}})});
card=byId(usage.render(),'usage-report-copilot:octo');
assert.equal(text(byId(card,'usage-tokens-copilot:octo')),'Copilot CLI tokens can’t be tied to one account on this computer');assert.doesNotMatch(text(card),/tokens\n|\dM/);
storage.set(key('cache'),{...storage.get(key('cache')),copilotTokens:machineTokens({status:'unknown',reason:'Copilot CLI has not saved any usage on this computer.'})});
card=byId(usage.render(),'usage-report-copilot:octo');
assert.match(text(byId(card,'usage-tokens-copilot:octo')),/Today\nUnknown[\s\S]*Last 30 days\nUnknown/);assert.doesNotMatch(text(byId(card,'usage-tokens-copilot:octo')),/\b0 tokens/);
// Widget: icon plus compact value; no period text, also with a single pin; exact number in the hover.
summaryMode=true;
for(const sidebar of [248,120]) {
  width=sidebar;
  setup({pins:[tokenPin('7d')],cache:{copilotTokens:machineTokens()}});tree=usage.render();
  const trigger=byId(tree,'usage-summary-open');
  assert.match(trigger.style.accessibility_label[0],/^Copilot CLI · Last 7 days · 6,123,456 tokens \(octo-sample\)$/,'Hover: period and exact number');
  if(sidebar===248) {
    assert.equal(text(byId(tree,`usage-summary-value-${tokenPin('7d')}`)),'6.1M');
    assert.equal(byId(tree,'usage-summary-caption'),undefined,'A single token pin shows no period caption');
    assert.equal(nodes(tree).filter(n=>n.kind==='svg'&&n.style.asset[0].endsWith('/copilot.svg')).length,1,'The Copilot icon');
    assert.doesNotMatch(text(tree),/7d|30d|today|%|left|used/);
  }
  setup({pins:[quotaPin,tokenPin('today'),tokenPin('30d')],cache:{copilotTokens:machineTokens()}});tree=usage.render();
  assert.match(byId(tree,'usage-summary-open').style.accessibility_label[0],/Claude · Weekly · 88% left\nCopilot CLI · Today · 1,100,000 tokens \(octo-sample\)\nCopilot CLI · Last 30 days · 18,400,000 tokens \(octo-sample\)/);
  if(sidebar===248) {
    assert.equal(text(byId(tree,`usage-summary-item-${tokenPin('today')}`)),'1.1M');assert.equal(text(byId(tree,`usage-summary-item-${tokenPin('30d')}`)),'18.4M');
    assert.equal(text(byId(tree,`usage-summary-item-${quotaPin}`)),'88%');assert.doesNotMatch(text(tree),/7d|30d|today/);
  }
}
width=248;
// Unknown token pins show --- like percentage pins without history.
setup({pins:[tokenPin('7d')],cache:{copilotTokens:machineTokens({status:'unknown',reason:'Store missing'})}});
assert.equal(text(byId(usage.render(),`usage-summary-value-${tokenPin('7d')}`)),'---');
console.log('PASS: Copilot CLI token periods: read-only store sums, attribution, local periods and rollover, card rows, pins and widget');
