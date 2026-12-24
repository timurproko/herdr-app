// Copilot token periods: the three read-only workers (Copilot CLI, Infinitary, a1/pi),
// the per-machine store, the account total over machines, the card and the sidebar widget.
// Made-up stores, accounts and numbers only; no credentials, network or real commands.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const require=createRequire(import.meta.url);
const cliWorker=require('../mods/custom-usage/tokens.cjs'),infinitaryWorker=require('../mods/custom-usage/tokens-infinitary.cjs');
const sessionWorker=require('../mods/custom-usage/tokens-sessions.cjs'),bridge=require('../mods/custom-usage/bridge.cjs');
const model=await import('../mods/custom-usage/model.js');
const { DatabaseSync }=require('node:sqlite');
const root=new URL('../',import.meta.url);

// ---- 1. Copilot CLI worker: input without cache plus output, per local-time period ----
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
function login(home,users=[octo]) {const dir=path.join(home,'.copilot');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'config.json'),config(users));return home;}
function store(name,{users=[octo],rows=[],columns=true,write=true,raw=[]}={}) {
  const home=login(path.join(base,name),users),dir=path.join(home,'.copilot');
  if(!write)return home;
  const db=new DatabaseSync(path.join(dir,'session-store.db'));db.exec('PRAGMA journal_mode=WAL');
  db.exec(`CREATE TABLE assistant_usage_events (id INTEGER PRIMARY KEY AUTOINCREMENT, session_id TEXT NOT NULL, model TEXT NOT NULL,
    input_tokens INTEGER, output_tokens INTEGER, cache_read_tokens INTEGER, cache_write_tokens INTEGER, reasoning_tokens INTEGER,
    ${columns?'total_nano_aiu INTEGER, ':''}api_endpoint TEXT, created_at TEXT DEFAULT (datetime('now')))`);
  const insert=db.prepare(`INSERT INTO assistant_usage_events (session_id,model,input_tokens,output_tokens,cache_read_tokens,cache_write_tokens,${columns?'total_nano_aiu,':''}created_at) VALUES (?,?,?,?,?,?,${columns?'?,':''}?)`);
  for(const r of rows)insert.run('fixture-session','fixture-model',r.i,r.o,r.r??0,r.w??0,...(columns?[r.billed===false?null:1]:[]),r.at);
  for(const sql of raw)db.exec(sql);
  db.close();return home;
}
const ago=(days,hours=0)=>new Date(now-days*86400000-hours*3600000).toISOString();
// The CLI records input with cache included: input 1000 with 600 cache read and 100 cache write is 300 uncached.
const rows=[
  {i:9000,o:900,at:ago(45)},                                   // outside every period
  {i:1000,o:100,r:600,w:100,at:ago(20)},                       // 30 days only: 300 + 100
  {i:2000,o:200,at:ago(3)},                                    // 7 and 30 days
  {i:4000,o:400,at:ago(2),billed:false},                       // no Copilot billing data: left out, counted
  {i:500,o:50,r:200,at:new Date(now-3600000).toISOString().replace('T',' ').replace(/\.\d+Z$/,'')}, // SQLite datetime() format, today: 300 + 50
  {i:300,o:30,at:ago(0,1)},                                    // today, ISO format
];
const tokensOf=part=>part.periods.map(p=>p.input+p.output);
const home=store('one',{rows});
const read=(await cliWorker.copilotTokens(starts,{home,env:{}})).parts[0];
assert.equal(read.tool,'copilot-cli');assert.equal(read.status,'available');
assert.equal(read.login,'Octo-Sample');assert.equal(read.basis,'cli');
assert.deepEqual(tokensOf(read),[680,2880,3280],'Input without cache plus output, per period; today counts in all three');
assert.deepEqual(read.periods.map(p=>p.calls),[2,3,4]);
assert.equal(read.periods[2].cacheRead,800);assert.equal(read.periods[2].cacheWrite,100);assert.equal(read.periods[2].output,380);assert.equal(read.periods[2].input,2900);
assert.equal(read.unbilled,1,'Calls without Copilot billing data are left out and counted');
assert.deepEqual(read.periods.map(p=>p.start),starts.map(p=>p.start),'Each value keeps its period start');
assert.doesNotMatch(JSON.stringify(read),/fixture-session|fixture-model|session-store|\.copilot/,'Only sums leave the worker');
const check=new DatabaseSync(path.join(home,'.copilot/session-store.db'),{readOnly:true});
assert.equal(check.prepare('SELECT count(*) AS n FROM assistant_usage_events').get().n,rows.length,'The store is never modified');check.close();
const cliPart=async(name,options)=>(await cliWorker.copilotTokens(starts,{env:{},...options,home:options?.home??store(name,options)})).parts[0];
const empty=await cliPart('empty');
assert.equal(empty.status,'available');assert.deepEqual(tokensOf(empty),[0,0,0]);
const missing=await cliPart('missing',{write:false});
assert.equal(missing.status,'unknown');assert.equal(missing.periods[0].input,undefined,'Unknown never shows as 0');
assert.ok(!fs.existsSync(path.join(base,'missing/.copilot/session-store.db')),'A missing store is never created');
assert.equal((await cliPart('old',{columns:false,rows})).status,'unknown','A store without Copilot billing data is an unknown format');
assert.equal((await cliPart('odd',{rows:[{i:1,o:1,at:`${ago(1).slice(0,10)}Tnot-a-time`}]})).status,'unknown','Unparsable times make the result unknown');
// Backlog: NULL or numeric times would fall below the text floor and count as nothing.
for(const [name,value] of [['null-time','NULL'],['numeric-time',String(now-3600000)]]) {
  const part=await cliPart(name,{rows:[{i:10,o:1,at:ago(0,2)}],raw:[`INSERT INTO assistant_usage_events (session_id,model,input_tokens,output_tokens,total_nano_aiu,created_at) VALUES ('s','m',5,5,1,${value})`]});
  assert.equal(part.status,'unknown',`${name} gives Unknown, not 0`);assert.equal(part.periods[0].input,undefined);
}
const noSqlite=(await cliWorker.copilotTokens(starts,{home,env:{},sqlite:null})).parts[0];
assert.equal(noSqlite.status,'unknown');assert.match(noSqlite.reason,/node:sqlite/);assert.doesNotMatch(noSqlite.reason,/\d+\.\d+/,'The reason names the capability, not a version');
assert.equal(await cliWorker.copilotTokens(starts,{home:path.join(base,'none'),env:{}}),undefined,'No Copilot CLI on the machine: no fact at all');
assert.equal(await cliWorker.copilotTokens([{id:'today',start:Date.parse(starts[0].start)}],{home,env:{}}),undefined,'Numeric period starts are refused');
for(const [env,why] of [[{GH_TOKEN:'x'},/token/],[{COPILOT_GITHUB_TOKEN:'x'},/token/],[{GITHUB_TOKEN:'x'},/token/],[{GH_HOST:'ghe.example.test'},/host/],[{COPILOT_GH_HOST:'https://ghe.example.test/'},/host/]]) {
  const part=(await cliWorker.copilotTokens(starts,{home,env})).parts[0];assert.equal(part.login,null);assert.match(part.reason,why);assert.equal(part.status,'available');
}
assert.equal((await cliWorker.copilotTokens(starts,{home,env:{GH_HOST:'github.com'}})).parts[0].login,'Octo-Sample','A github.com host override still attributes');
assert.equal((await cliPart('two',{users:[octo,{host:'https://github.com',login:'sample-two'}]})).login,null,'Several logins: not tied to any');
assert.equal((await cliPart('ghe',{users:[{host:'https://ghe.example.test',login:'octo'}]})).login,null,'Enterprise login: not tied');
const quotaHome=store('quota',{rows});
const collected=await bridge.collect({tokens:starts},{home:quotaHome,env:{},now,readJson:async()=>null,ghToken:async()=>'fixture-secret-github',requestJson:async()=>{throw Error('No network in this test');}});
assert.equal(collected.copilotTokens,undefined,'The quota bridge leaves tokens to their workers');
// Every worker ships packed like the bridge, well under the transport cap, and runs as one argument.
const packed=name=>fs.readFileSync(new URL(`../mods/custom-usage/${name}`,import.meta.url),'utf8');
for(const name of ['tokens.cjs','tokens-infinitary.cjs','tokens-sessions.cjs']) {
  assert.match(packed(name),/^\/\/ [^\n]*\neval\(require\('node:zlib'\)\.gunzipSync/,`${name} ships packed`);assert.ok(packed(name).length<20000);
}
const cleanEnv=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(COPILOT_|GH_|GITHUB_TOKEN|APPDATA|LOCALAPPDATA|XDG_)/.test(k)));
const runWorker=(name,userHome,periods=starts)=>JSON.parse(execFileSync(process.execPath,['--no-warnings','--input-type=commonjs','-e',packed(name),'--',JSON.stringify({tokens:periods})],
  {encoding:'utf8',env:{...cleanEnv,HOME:userHome,USERPROFILE:userHome,APPDATA:path.join(userHome,'AppData','Roaming'),LOCALAPPDATA:path.join(userHome,'AppData','Local'),
    XDG_CONFIG_HOME:path.join(userHome,'.config'),XDG_CACHE_HOME:path.join(userHome,'.cache')}}));
assert.deepEqual(tokensOf(runWorker('tokens.cjs',quotaHome).tokens.parts[0]),[680,2880,3280],'The packed worker reads the store');
assert.deepEqual(runWorker('tokens.cjs',path.join(base,'none')),{},'No Copilot CLI on the machine answers an empty fact');

// ---- 2. Infinitary worker: events, daily roll-ups once, strict attribution ----
const appData=userHome=>process.platform==='win32'?path.join(userHome,'AppData','Roaming'):process.platform==='darwin'?path.join(userHome,'Library','Application Support'):path.join(userHome,'.config');
function infinitary(name,{events=[],days=[],accounts=[{id:'acct-1',providerId:'github-copilot',kind:'subscription_oauth',label:'Work'}],zone=Intl.DateTimeFormat().resolvedOptions().timeZone,
  users=[octo],columns=true,other=[]}={}) {
  const userHome=login(path.join(base,name),users),dir=path.join(appData(userHome),'infinitary');
  fs.mkdirSync(path.join(dir,'accounts','github-copilot','acct-1'),{recursive:true});
  fs.writeFileSync(path.join(dir,'accounts','registry.json'),JSON.stringify({version:1,accounts}));
  fs.writeFileSync(path.join(dir,'accounts','github-copilot','acct-1','auth.json'),JSON.stringify({'github-copilot':{access:'fixture-secret-access',refresh:'fixture-secret-refresh'}}));
  const db=new DatabaseSync(path.join(dir,'firstmate.db'));db.exec('PRAGMA journal_mode=WAL');
  db.exec(`CREATE TABLE usage_events (id INTEGER PRIMARY KEY AUTOINCREMENT, task_id TEXT NOT NULL, provider TEXT, model TEXT, input INTEGER, output INTEGER,
    cache_read INTEGER, cache_write INTEGER, cost REAL, at ${columns?'INTEGER NOT NULL':'INTEGER'}, ${columns?'account_id TEXT, ':''}request_kind TEXT, question TEXT)`);
  db.exec('CREATE INDEX usage_events_at ON usage_events (at)');
  db.exec(`CREATE TABLE usage_days (day TEXT NOT NULL, task_id TEXT NOT NULL, provider TEXT, model TEXT, records INTEGER NOT NULL, input INTEGER NOT NULL, output INTEGER NOT NULL,
    cache_read INTEGER NOT NULL, cache_write INTEGER NOT NULL, first_at INTEGER NOT NULL, last_at INTEGER NOT NULL)`);
  db.exec('CREATE TABLE usage_days_state (id INTEGER PRIMARY KEY CHECK (id = 1), zone TEXT NOT NULL, through INTEGER NOT NULL)');
  db.prepare('INSERT INTO usage_days_state VALUES (1,?,?)').run(zone,events.length);
  const add=db.prepare(`INSERT INTO usage_events (task_id,provider,model,input,output,cache_read,cache_write,at,${columns?'account_id,':''}question) VALUES ('fixture-task',?,?,?,?,?,?,?,${columns?'?,':''}'fixture secret prompt')`);
  for(const e of events)add.run(e.provider??'github-copilot','fixture-model',e.i,e.o,e.r??0,e.w??0,e.at,...(columns?[e.account===undefined?'acct-1':e.account]:[]));
  const day=db.prepare(`INSERT INTO usage_days VALUES (?,'fixture-task','github-copilot','fixture-model',?,?,?,?,?,0,0)`);
  for(const d of days)day.run(d.day,d.n,d.i,d.o,d.r??0,d.w??0);
  for(const sql of other)db.exec(sql);
  db.close();return userHome;
}
const at=(days,hours=0)=>now-days*86400000-hours*3600000;
const localDay=ms=>{const d=new Date(ms);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const events=[
  {i:100,o:900,r:50000,w:2000,at:at(0,1)},                     // today
  {i:200,o:1800,r:90000,at:at(3)},                             // 7 and 30 days
  {i:300,o:700,at:at(40)},                                     // outside every period (the oldest retained event)
  {i:5000,o:5000,at:at(0,2),provider:'openai-codex'},          // another provider
];
const infParts=async(userHome,options={})=>(await infinitaryWorker.infinitaryTokens(starts,{home:userHome,env:{},...options}))?.parts;
let parts=await infParts(infinitary('inf-one',{events}));
assert.equal(parts.length,1);assert.equal(parts[0].tool,'infinitary');assert.equal(parts[0].status,'available');
assert.equal(parts[0].login,'Octo-Sample');assert.equal(parts[0].basis,'only-login','One Infinitary Copilot account counts as the machine’s only Copilot login');
assert.deepEqual(tokensOf(parts[0]),[1000,3000,3000]);assert.deepEqual(parts[0].periods.map(p=>p.cacheRead),[50000,140000,140000],'Cache is kept apart');
assert.doesNotMatch(JSON.stringify(parts),/fixture-secret|fixture-task|fixture-model|prompt|acct-1|Work/,'Only sums and a login leave; auth.json and content never do');
parts=await infParts(infinitary('inf-registry',{events,accounts:[{id:'acct-1',providerId:'github-copilot',login:'Registry-Login'},{id:'acct-2',providerId:'github-copilot'}]}));
assert.equal(parts[0].login,'Registry-Login');assert.equal(parts[0].basis,'registry','The registry’s own login wins');
parts=await infParts(infinitary('inf-two',{events,accounts:[{id:'acct-1',providerId:'github-copilot'},{id:'acct-2',providerId:'github-copilot'}]}));
assert.equal(parts[0].login,null);assert.match(parts[0].reason,/several Copilot accounts/);
parts=await infParts(infinitary('inf-no-login',{events,users:[octo,{host:'https://github.com',login:'sample-two'}]}));
assert.equal(parts[0].login,null);assert.match(parts[0].reason,/no single Copilot login/);
// Roll-ups count only for days before the oldest retained event; the same day is never counted twice.
const oldest=at(20),rollDays=[{day:localDay(at(25)),n:4,i:1000,o:1000},{day:localDay(at(20)),n:9,i:9000,o:9000},{day:localDay(at(0)),n:9,i:9000,o:9000}];
parts=await infParts(infinitary('inf-days',{events:[{i:10,o:90,at:oldest},{i:100,o:900,at:at(0,1)}],days:rollDays}));
assert.deepEqual(tokensOf(parts[0]),[1000,1000,3100],'Only the roll-up day before the oldest event adds; overlapping days come from events');
parts=await infParts(infinitary('inf-zone',{events:[{i:10,o:90,at:oldest}],days:rollDays,zone:'Fixture/Elsewhere'}));
assert.equal(parts[0].status,'unknown','Older days in another time zone are not guessed');
parts=await infParts(infinitary('inf-days-only',{events:[{i:10,o:90,at:at(1)}],days:[{day:localDay(at(10)),n:1,i:1,o:1}]}));
assert.deepEqual(tokensOf(parts[0]),[0,100,102]);
for(const [name,sql] of [['inf-null-at',`INSERT INTO usage_events (task_id,provider,input,output,at) VALUES ('t','github-copilot',1,1,NULL)`],
  ['inf-text-at',`INSERT INTO usage_events (task_id,provider,input,output,at) VALUES ('t','github-copilot',1,1,'2030-01-15')`],
  ['inf-null-input',`INSERT INTO usage_events (task_id,provider,input,output,at) VALUES ('t','github-copilot',NULL,1,${at(0,1)})`]]) {
  parts=await infParts(infinitary(name,{events,columns:name!=='inf-null-at'?true:false,other:[sql]}));
  assert.equal(parts[0].status,'unknown',`${name}: Unknown, never 0`);assert.equal(parts[0].periods[0].input,undefined);
}
parts=await infParts(infinitary('inf-old',{events,columns:false}));
assert.equal(parts[0].status,'unknown','A database without account ids is an unknown format');
assert.deepEqual(await infParts(infinitary('inf-unused',{accounts:[]})),[],'No Copilot account and no calls: Infinitary is not used for Copilot');
assert.equal(await infParts(path.join(base,'none')),undefined,'No Infinitary: no fact');
assert.equal((await infParts(infinitary('inf-sqlite',{events}),{sqlite:null}))[0].status,'unknown');
const infHome=infinitary('inf-packed',{events});
assert.deepEqual(tokensOf(runWorker('tokens-infinitary.cjs',infHome).tokens.parts[0]),[1000,3000,3000],'The packed worker reads the database');
const db=new DatabaseSync(path.join(appData(infHome),'infinitary','firstmate.db'),{readOnly:true});
assert.equal(db.prepare('SELECT count(*) AS n FROM usage_events').get().n,events.length,'The database is never modified');db.close();

// ---- 3. a1/pi worker: bounded reads, per-file cache, temporary engines skipped ----
const message=(t,u,extra={})=>JSON.stringify({type:'message',id:'x',timestamp:new Date(t).toISOString(),message:{role:'assistant',provider:'github-copilot',model:'fixture-model',
  content:[{type:'text',text:'fixture secret answer'}],usage:{input:u[0],output:u[1],cacheRead:u[2]??0,cacheWrite:u[3]??0,totalTokens:1},timestamp:t,...extra}});
const user=JSON.stringify({type:'message',message:{role:'user',content:'fixture secret prompt github-copilot usage'}});
function sessions(name,files,users=[octo]) {
  const userHome=login(path.join(base,name),users);
  for(const [rel,lines,mtime] of files){const file=path.join(userHome,rel);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,lines.join('\n')+'\n');fs.utimesSync(file,(mtime??now)/1000,(mtime??now)/1000);}
  return userHome;
}
const a1=folder=>`.a1/agent/sessions/${folder}`;
const sHome=sessions('sessions',[
  [`${a1('--C--work--')}/one.jsonl`,[user,message(at(0,1),[100,900,5000]),message(at(3),[200,800]),JSON.stringify({type:'message',message:{role:'assistant',provider:'anthropic',usage:{input:9,output:9}}})]],
  [`${a1('--C--work--')}/old.jsonl`,[message(at(45),[9000,9000])],at(45)],
  [`${a1('--C--Users-X-AppData-Local-Temp-a1-compatible-engine-abc--')}/engine.jsonl`,[message(at(0,1),[7000,7000])]],
  ['.pi/agent/sessions/--C--work--/p.jsonl',[message(at(10),[50,50])]],
]);
const cacheFile=path.join(base,'sessions-cache.json');
const sParts=async(userHome,options={})=>(await sessionWorker.sessionTokens(starts,{home:userHome,env:{},cacheFile,...options}))?.parts;
parts=await sParts(sHome);
const byTool=list=>Object.fromEntries(list.map(p=>[p.tool,p]));
assert.deepEqual(Object.keys(byTool(parts)),['a1','pi']);
assert.deepEqual(tokensOf(byTool(parts).a1),[1000,2000,2000],'Copilot assistant messages only; old files and temporary engine copies are not counted');
assert.deepEqual(tokensOf(byTool(parts).pi),[0,0,100]);assert.equal(byTool(parts).a1.basis,'only-login');assert.equal(byTool(parts).a1.login,'Octo-Sample');
assert.doesNotMatch(JSON.stringify(parts)+fs.readFileSync(cacheFile,'utf8'),/fixture|secret|prompt|answer|work|jsonl|sessions/,'Only numbers leave, and the cache holds numbers and hashes only');
// A grown file is read from its offset.
const one=path.join(sHome,a1('--C--work--'),'one.jsonl');
fs.appendFileSync(one,message(at(0,2),[10,20])+'\n');fs.utimesSync(one,now/1000+60,now/1000+60);
assert.deepEqual(tokensOf(byTool(await sParts(sHome)).a1),[1030,2030,2030],'A grown file adds only its new lines');
// An unchanged file is served from the cache, unopened: rewrite its bytes but keep size and time.
const stat=fs.statSync(one);
fs.writeFileSync(one,fs.readFileSync(one,'utf8').replace('"output":900','"output":111'));fs.utimesSync(one,stat.atime,stat.mtime);
assert.deepEqual(tokensOf(byTool(await sParts(sHome)).a1),[1030,2030,2030],'Unchanged size and time: the cached sums are used');
// Bytes changed before the end: the file is read again from the start.
fs.appendFileSync(one,'\n');fs.utimesSync(one,now/1000+120,now/1000+120);
assert.deepEqual(tokensOf(byTool(await sParts(sHome)).a1),[241,1241,1241],'A rewritten file is read again');
fs.writeFileSync(one,fs.readFileSync(one,'utf8').replace('"output":111','"output":900'));fs.utimesSync(one,now/1000+180,now/1000+180);
// A tight budget answers indexing, never a partial number, and the next runs continue.
const bigHome=sessions('sessions-big',[...Array.from({length:6},(_,i)=>[`${a1('--C--work--')}/f${i}.jsonl`,[message(at(1),[10,10]),'x'.repeat(4000)]])]);
const bigCache=path.join(base,'big-cache.json');
let big=byTool(await sParts(bigHome,{cacheFile:bigCache,maxBytes:9000})).a1;
assert.equal(big.status,'indexing');assert.equal(big.periods[0].input,undefined,'No partial number');
for(let i=0;i<5&&big.status==='indexing';i++)big=byTool(await sParts(bigHome,{cacheFile:bigCache,maxBytes:9000})).a1;
assert.equal(big.status,'available');assert.deepEqual(tokensOf(big),[0,120,120],'Later runs finish the index');
// A scan that fails midway (a locked file) leaves the cached sums as they were: each line counts once.
const failHome=sessions('sessions-fail',[[`${a1('--C--w--')}/f.jsonl`,[message(at(1),[10,10])]]]),failCache=path.join(base,'fail.json');
assert.deepEqual(tokensOf(byTool(await sParts(failHome,{cacheFile:failCache})).a1),[0,20,20]);
const failFile=path.join(failHome,a1('--C--w--'),'f.jsonl');
fs.appendFileSync(failFile,message(at(1),[5,5])+'\n');fs.utimesSync(failFile,now/1000+60,now/1000+60);
const readSync=fs.readSync;let chunkRead=false;
fs.readSync=(fd,buffer,...rest)=>{if(buffer.length>4096)chunkRead=true;else if(chunkRead)throw new Error('locked');return readSync(fd,buffer,...rest);};
try{assert.equal(byTool(await sParts(failHome,{cacheFile:failCache})).a1.status,'indexing','A failed scan gives no number');}finally{fs.readSync=readSync;}
assert.ok(chunkRead,'The scan failed after reading the new lines');
assert.deepEqual(tokensOf(byTool(await sParts(failHome,{cacheFile:failCache})).a1),[0,30,30],'Lines read before the failure are counted once');
const badHome=sessions('sessions-bad',[[`${a1('--C--work--')}/bad.jsonl`,[JSON.stringify({type:'message',message:{role:'assistant',provider:'github-copilot',usage:{input:1,output:1}}})]]]);
assert.equal(byTool(await sParts(badHome,{cacheFile:path.join(base,'bad.json')})).a1.status,'unknown','Copilot usage without a time is unknown');
const noLogin=byTool(await sParts(sessions('sessions-no-login',[[`${a1('--C--w--')}/a.jsonl`,[message(at(1),[1,1])]]],[]),{cacheFile:path.join(base,'nl.json')})).a1;
assert.equal(noLogin.login,null);assert.match(noLogin.reason,/no single Copilot login/);
assert.equal(await sParts(path.join(base,'none')),undefined,'No a1 or pi: no fact');
assert.deepEqual(tokensOf(runWorker('tokens-sessions.cjs',sHome).tokens.parts[0]),[1030,2030,2030],'The packed worker reads the sessions');
fs.rmSync(base,{recursive:true,force:true});

// ---- 4. The account's total over machines ----
assert.deepEqual([0,999,1000,1049,12345,6123456,18400000,999999999,1.2e9].map(model.compactTokens),['0','999','1K','1K','12.3K','6.1M','18.4M','1B','1.2B']);
assert.equal(model.shownTokens(6123456,true),'6.1M+');assert.equal(model.exactTokens(6123456),'6,123,456');
const today=model.tokenPeriodStarts(Date.now());
const sums=(values,over={})=>today.map((p,i)=>({...p,calls:values[i]?3:0,input:Math.round(values[i]*0.4),output:values[i]-Math.round(values[i]*0.4),cacheRead:500000,cacheWrite:1000,...over}));
const part=(tool,values,over={})=>({tool,status:'available',login:'Octo-Sample',basis:tool==='copilot-cli'?'cli':'only-login',periods:sums(values),...over});
const workers=(cli,infinitary=[],sessions=[])=>({cli:{at:Date.now(),startedAt:Date.now(),parts:cli},infinitary:{at:Date.now(),startedAt:Date.now(),parts:infinitary},sessions:{at:Date.now(),startedAt:Date.now(),parts:sessions}});
const zero=[0,0,0],spent=[1100000,6123456,18400000];
const machinesRead=(over={})=>[{label:'This computer',online:true,workers:workers([part('copilot-cli',zero)],[],[part('a1',zero),part('pi',zero)])},
  {label:'Studio',online:true,workers:workers([part('copilot-cli',zero)],[part("infinitary",spent)],[])},...(over.extra??[])];
const credits=(used=1234)=>({status:'available',windows:[],balances:[{id:'ai_credits_used',label:'AI credits',used,unit:'credits'}]});
const copilot={id:'copilot:octo',sourceId:'copilot',sourceLabel:'Copilot',account:{id:'octo-sample',label:'octo-sample'},fetchedAt:new Date().toISOString(),report:{status:'unavailable',problem:{kind:'rejected',status:401}}};
let view=model.tokenView(copilot,machinesRead());
assert.equal(view.state,'available');assert.deepEqual(view.rows.map(r=>r.value.tokens),spent,'This computer 0 plus another computer’s usage');
assert.deepEqual(view.machines,['This computer','Studio']);assert.equal(model.tokenScope(view).text,'Copilot tools on 2 computers');assert.equal(model.tokenScope(view).incomplete,false);
assert.match(model.tokenValueTip(view.rows[1],view),/^6,123,456 tokens: 2,449,382 input, 3,674,074 output; cache apart: [\d,]+ read, [\d,]+ write\nStudio · Infinitary: 6,123,456$/);
assert.match(model.tokenScopeTip(view),/^Counted: uncached input \+ output[\s\S]*VS Code[\s\S]*only Copilot login: Studio · Infinitary\.$/,'The only-login note names the tools with calls');
assert.equal(model.tokenView({...copilot,account:{login:'OCTO-SAMPLE',id:'x'}},machinesRead()).state,'available','login wins over id, compared without case');
assert.equal(model.tokenView({...copilot,sourceId:'codex'},machinesRead()),null);
assert.equal(model.tokenView(copilot,[{label:'This computer',online:true,workers:workers([],[],[])}]),null,'No Copilot tool anywhere: no rows');
// Offline machine: its last value stays, named with its age; a connected machine without any read is missing.
const offline=machinesRead();offline[1]={...offline[1],online:false,workers:Object.fromEntries(Object.entries(offline[1].workers).map(([k,w])=>[k,{...w,at:Date.now()-7200000}]))};
view=model.tokenView(copilot,[...offline,{label:'Laptop',online:true,workers:{}}]);
assert.equal(view.rows[1].value.tokens,6123456,'An offline machine keeps its value in its period');
assert.match(model.tokenScopeTip(view),/Missing: Laptop has not been read yet\.\nStudio offline, last read 2h 0m ago/);
assert.equal(model.tokenScope(view).text,'Copilot tools on 2 computers · incomplete');assert.equal(view.rows[1].value.incomplete,true);
assert.equal(model.shownTokens(view.rows[1].value.tokens,view.rows[1].value.incomplete),'6.1M+','An incomplete total shows as a lower bound');
// The scope hover: three short lines in the normal case, then one line per real problem.
assert.equal(model.tokenScopeTip(model.tokenView(copilot,machinesRead())).split('\n').length,3,'Counted, not counted, only-login note');
assert.ok(model.tokenScopeTip(model.tokenView(copilot,machinesRead())).split('\n').every(l=>l.length<=100),'Short lines');
// A failed reader: with an earlier read its value stays and the hover says it failed; without, it is left out with the reason.
const failing=machinesRead();failing[1].workers.infinitary={...failing[1].workers.infinitary,at:Date.now()-3600000,failed:{at:Date.now(),reason:'its reader timed out'}};
view=model.tokenView(copilot,failing);
assert.equal(view.rows[1].value.tokens,6123456);assert.match(model.tokenScopeTip(view),/Studio · Infinitary failed \(its reader timed out\); showing the read from 1h 0m ago\./);
failing[1].workers.infinitary={startedAt:1,failed:{at:Date.now(),reason:'its reader timed out'}};
view=model.tokenView(copilot,failing);
assert.match(model.tokenScopeTip(view),/Left out: Studio · Infinitary: its reader timed out/);assert.doesNotMatch(model.tokenScopeTip(view),/Missing/);
// Still indexing or left out: the others' total, marked; a partial zero is Unknown.
const indexing=machinesRead();indexing[0].workers.sessions.parts=[{tool:'a1',status:'indexing',login:'Octo-Sample',basis:'only-login',reason:'a1 session files are still being indexed; the next refresh continues.',periods:today}];
view=model.tokenView(copilot,indexing);
assert.equal(model.tokenScope(view).text,'Copilot tools on 2 computers · incomplete');assert.match(model.tokenScopeTip(view),/Left out: This computer · a1: a1 session files are still being indexed/);
assert.deepEqual(view.rows.map(r=>r.value?.tokens),spent);assert.ok(view.rows.every(r=>r.incomplete));
const partialZero=[{label:'This computer',online:true,workers:workers([part('copilot-cli',zero)],[{tool:'infinitary',status:'unknown',login:'Octo-Sample',basis:'only-login',reason:'Unreadable.',periods:today}],[])}];
view=model.tokenView(copilot,partialZero);
assert.ok(view.rows.every(r=>r.value===null&&r.incomplete),'Only other sources at 0 while one is left out: Unknown, not 0');
// Credits used but no local record anywhere: Unknown with the credits in the hover.
const quiet=[{label:'This computer',online:true,workers:workers([part('copilot-cli',zero)],[],[part('a1',zero)])}];
view=model.tokenView({...copilot,report:credits()},quiet);
assert.equal(view.state,'unknown');assert.ok(view.rows.every(r=>r.value===null));
assert.equal(model.tokenValueTip(view.rows[0],view),'1,234 AI credits used this month, but no local Copilot tool on the connected computers recorded a call.');
assert.deepEqual(model.tokenView({...copilot,report:credits(0)},quiet).rows.map(r=>r.value.tokens),zero,'No credits used: a read 0 is 0');
assert.equal(model.tokenView({...copilot,report:credits()},[]).state,'unknown','Credits used and no tool at all: Unknown');
// Another login's records: the card says whose they are; unattributed calls never count.
view=model.tokenView({...copilot,account:{id:'someone-else'}},machinesRead());
assert.equal(view.state,'unattributed');assert.deepEqual(view.others,['Octo-Sample']);
view=model.tokenView(copilot,[{label:'This computer',online:true,workers:workers([part('copilot-cli',spent,{login:null,basis:null,reason:'Copilot CLI has several logins on this computer.'})])}]);
assert.equal(view.state,'unattributed');assert.match(view.reason,/several logins/);
// Midnight: a value read for an earlier period start is not current.
const yesterday=model.tokenView(copilot,machinesRead(),Date.now()+86400000);
assert.ok(yesterday.rows.every(r=>r.value===null&&r.stale),'After midnight every period waits for a new read');
// Pins: the account total, the same under every machine, beside percentage pins.
const tokenPin=period=>model.windowKey('copilot:octo',model.tokenWindowId(period));
const quotaPin=model.windowKey('claude:one','weekly');
const claude={id:'claude:one',sourceId:'claude',sourceLabel:'Claude',checkedAt:Date.now(),report:{status:'available',windows:[{id:'weekly',label:'Weekly',usedPct:12}]}};
const prefs=model.prefs({pins:[quotaPin,tokenPin('7d'),tokenPin('today')]}),priorPins=[...prefs.pins];
let choices=model.summaryWindows([claude,copilot],prefs,Date.now(),{tokenReads:machinesRead()});
const seven=list=>list.find(c=>c.key===tokenPin('7d'));
assert.deepEqual(choices.map(c=>c.available),[true,true,true]);
assert.deepEqual(choices.map(c=>c.key),[quotaPin,tokenPin('today'),tokenPin('7d')],'Token periods follow the card rows, not pin order');
assert.equal(seven(choices).window.tokens,6123456);assert.equal(choices[0].window.usedPct,12);assert.deepEqual(prefs.pins,priorPins,'Saved pins are not rewritten');
assert.equal(seven(model.summaryWindows([claude,copilot],prefs,Date.now(),{tokenReads:indexing})).window.incomplete,true,'An incomplete pin keeps its mark');
// Saved pin facts from before this change (no incomplete field) still resolve.
const legacy=[{key:tokenPin('7d'),entry:{id:'copilot:octo',sourceId:'copilot',sourceLabel:'Copilot',account:{id:'octo-sample'}},window:{id:'tokens:7d',label:'Last 7 days',start:today[1].start,login:'octo-sample',tokens:42}}];
assert.equal(seven(model.summaryWindows([claude,copilot],prefs,Date.now(),{summaryHistory:legacy,tokenReads:[]})).window.tokens,42,'An existing token pin keeps working');
const history=model.summaryHistory([claude,copilot],prefs.pins,[],machinesRead());
assert.equal(seven(model.summaryWindows([claude,copilot],prefs,Date.now(),{summaryHistory:history,tokenReads:[]})).available,true,'A failed read keeps the last known value inside its period');
assert.equal(seven(model.summaryWindows([claude,copilot],prefs,Date.now()+86400000,{summaryHistory:history})).available,false,'Rolled-over values are unknown');
assert.equal(seven(model.summaryWindows([claude,{...copilot,account:{id:'someone-else'}}],prefs,Date.now(),{summaryHistory:history})).available,false,'History never moves to another account');
// The pin shows the card's state: when the card shows Unknown, no saved value, not even 0, comes back.
const savedZero=[{...legacy[0],window:{...legacy[0].window,tokens:0}}],withCredits={...copilot,report:credits()};
const upgrade=seven(model.summaryWindows([claude,withCredits],prefs,Date.now(),{summaryHistory:savedZero,tokenReads:[{label:'This computer',online:true,workers:{}}]}));
assert.equal(upgrade.available,false,'Upgrade: a saved 0 from before stays hidden while the card shows Unknown');
const zeroSaved=model.summaryHistory([claude,{...copilot,report:credits(0)}],prefs.pins,[],quiet);
assert.equal(zeroSaved.find(f=>f.key===tokenPin('7d')).window.tokens,0,'A read 0 without credits is saved');
assert.equal(seven(model.summaryWindows([claude,withCredits],prefs,Date.now(),{summaryHistory:zeroSaved,tokenReads:quiet})).available,false,'Credits used after a 0 was saved: the pin is unknown like the card');
assert.equal(seven(model.summaryWindows([claude,copilot],prefs,Date.now(),{summaryHistory:history,tokenReads:partialZero})).available,false,'Incomplete total of 0: no earlier value as if complete');
assert.equal(seven(model.summaryWindows([claude,copilot],prefs,Date.now()+86400000,{summaryHistory:history,tokenReads:machinesRead()})).available,false,'Not read since midnight: unknown');

// ---- 5. Store, card and widget with the real Usage modules ----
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
let summaryMode=true,width=248,reply={reports:[]},machineList=[{name:'Studio',state:'connected'}];
const storage=new Map(),jobs=[],executions=[],tokenExecutions=[],tokenReplies=new Map(),hanging=new Set();
const context=vm.createContext({
  pluginIsEnabled:()=>true,checking:()=>false,
  View:class{},div:()=>element(),svg:asset=>element('svg').asset(asset),h_flex:()=>element('hflex'),v_flex:()=>element('vflex'),
  settings:()=>({zoom:1}),spaces:()=>[{active:true,machine:null}],layout:()=>({id:'sidebar',size:{px:width}}),props:()=>({summary:summaryMode}),
  machinePicker:()=>element('machine-picker'),Toggle:{new:()=>element('toggle')},Scrollbar:{vertical:()=>element('scrollbar')},Popup:{new:id=>element('popup').id(id)},ScrollHandle:{new:()=>({offset:()=>({x:0,y:0}),viewport_size:()=>({width:0,height:0}),content_size:()=>({width:0,height:0}),scroll_to_item(){}})},Popover:{new:id=>element('popover').id(id)},HoverCard:{new:id=>element('hovercard').id(id)},
  focused:()=>({}),terminals:()=>[],
  theme:()=>({foreground:'#fff',muted:'#aaa',dim:'#888',hover:'#333',done:'#0f0',border:'#444',accent:'#4af',ansi3:'#fc3'}),
  shared:k=>storage.get(k),setShared:(k,v)=>storage.set(k,v),appWindow:()=>({active:true}),appHome:()=>'/fixture',machines:()=>machineList,
  readTextFile:async file=>{const name=file.split('/').pop();return name.startsWith('tokens')?`synthetic worker ${name}`:'synthetic collector: never executed';},pluginFile:(id,name)=>`/fixture/plugins/${id}/${name}`,
  exec:async(command,args,options)=>{
    if(args[0]?.endsWith('reset-journal.cjs'))return {code:0,stdout:'{}'};
    const worker=args[2]?.match(/^synthetic worker (\S+)/)?.[1];
    if(worker){const id=`${options.on??'local'}:${worker}`;tokenExecutions.push({id,options});if(hanging.has(id))return new Promise(()=>{});const r=tokenReplies.get(id);return r?{code:0,stdout:JSON.stringify(r)}:{code:1};}
    executions.push({args,options});return {code:0,stdout:JSON.stringify(reply)};},
  openOverlay(){},closeOverlay(){},
});
for(const file of ['lib/ui.js','mods/custom-usage/model.js','mods/custom-usage/plugins/usage/store.js','mods/custom-usage/claude-context.js','mods/custom-usage/accounts.js','mods/custom-usage/panel-kit.js','mods/custom-usage/reorder.js','mods/custom-usage/modal-layout.js','mods/custom-usage/settings-kit.js','mods/custom-usage/main.js']){
  const source=fs.readFileSync(new URL(file,root),'utf8').replace(/^import .*;\r?\n/gm,'').replace('export default class Usage','class Usage').replace(/^export \{[^\n]+\r?\n/gm,'').replace(/export /g,'');
  vm.runInContext(source,context);
}
vm.runInContext('const uiButton=button;globalThis.UsageView=Usage;',context);
const cx={stop_propagation(){},notify(){},sleep:async()=>{},spawn:fn=>jobs.push(fn),timer:{after(){}}};
context.testCx=cx;
// Jobs run side by side; a hanging token read must not hold up the others.
const drain=async()=>{const running=[];while(jobs.length)running.push(jobs.shift()(cx));await Promise.race([Promise.allSettled(running),new Promise(r=>setTimeout(r,50))]);};
const key=(machine,part)=>`custom.usage.${machine==null?'local':`remote:${machine}`}.${part}`;
const answer=list=>({tokens:{parts:list}});
let usage;
function setup({pins=[],cache={},reads=null}={}) {
  storage.clear();jobs.length=executions.length=tokenExecutions.length=0;tokenReplies.clear();hanging.clear();machineList=[{name:'Studio',state:'connected'}];
  storage.set(key(null,'preferences'),{pins});storage.set(key(null,'cache'),{version:5,reports:[claude,copilot],at:Date.now(),loading:false,...cache});
  if(reads)for(const [machine,value] of Object.entries(reads))storage.set(key(machine==='local'?null:machine,'copilot-tokens'),{version:1,workers:value});
  usage=new context.UsageView();usage.machine=null;
}
// Every collection reads the three workers on this computer and on every connected
// machine, each on its own, apart from the quota job, and lands as it arrives.
setup({cache:{copilotTokens:{status:'available',attribution:{login:'Octo-Sample'},periods:[]}}});
reply={reports:[{...copilot,report:{status:'reused'}},{...claude,report:{status:'reused'}}]};
tokenReplies.set('local:tokens.cjs',answer([part('copilot-cli',zero)]));tokenReplies.set('Studio:tokens-infinitary.cjs',answer([part("infinitary",spent)]));
tokenReplies.set('Studio:tokens.cjs',answer([part('copilot-cli',zero)]));tokenReplies.set('local:tokens-infinitary.cjs',{});
hanging.add('Studio:tokens-sessions.cjs');tokenReplies.set('local:tokens-sessions.cjs',answer([part('a1',zero)]));
vm.runInContext('refresh(null,testCx,{force:true})',context);await drain();
assert.deepEqual(tokenExecutions.map(e=>e.id).sort(),['Studio:tokens-infinitary.cjs','Studio:tokens-sessions.cjs','Studio:tokens.cjs','local:tokens-infinitary.cjs','local:tokens-sessions.cjs','local:tokens.cjs']);
assert.deepEqual(tokenExecutions.map(e=>e.options.timeout).sort(),[30000,30000,30000,30000,45000,45000],'Each read has its own timeout');
assert.equal(storage.get(key(null,'cache')).loading,false,'A hanging machine does not hold up the quota cards');
assert.equal(storage.get(key('Studio','copilot-tokens')).workers.infinitary.parts[0].periods[1].input+storage.get(key('Studio','copilot-tokens')).workers.infinitary.parts[0].periods[1].output,6123456,
  'The other machine’s read lands while one of its workers still hangs');
assert.equal(storage.get(key('Studio','copilot-tokens')).workers.sessions,undefined);
assert.equal(storage.get(key(null,'cache')).copilotTokens,undefined,'The old per-machine cache field is dropped');
assert.equal(JSON.parse(executions.at(-1).args.at(-1)).tokens,undefined,'The quota request carries no token periods');
assert.ok(!('tokenReads' in storage.get(key(null,'cache'))),'Display-only token reads never enter the quota cache');
// A second collection while one is in flight is coalesced by the lease; a finished one frees it.
const before=tokenExecutions.length;vm.runInContext('refresh(null,testCx,{force:true})',context);await drain();
assert.ok(!tokenExecutions.slice(before).some(e=>e.id==='Studio:tokens-sessions.cjs'),'A read still in flight is not started twice');
assert.ok(tokenExecutions.slice(before).some(e=>e.id==='local:tokens.cjs'),'Finished reads run again');
// Last good read wins: an older read finishing late never replaces a newer one, and a failure keeps the last read.
const newer={startedAt:Date.now()+60000,at:Date.now(),parts:[part('infinitary',[1,2,3])]};
storage.set(key('Studio','copilot-tokens'),{version:1,workers:{...storage.get(key('Studio','copilot-tokens')).workers,infinitary:newer}});
vm.runInContext('refresh(null,testCx,{force:true})',context);await drain();
assert.equal(storage.get(key('Studio','copilot-tokens')).workers.infinitary,newer,'A newer read from another window is kept');
tokenReplies.delete('local:tokens.cjs');const kept=storage.get(key(null,'copilot-tokens')).workers.cli;
vm.runInContext('refresh(null,testCx,{force:true})',context);await drain();
let failedRead=storage.get(key(null,'copilot-tokens')).workers.cli;
assert.equal(failedRead.parts,kept.parts,'A failed read keeps the last good one');assert.equal(failedRead.at,kept.at);
assert.equal(failedRead.failed.reason,'its reader stopped with exit code 1','and keeps a short reason');
tokenReplies.set('Studio:tokens-sessions.cjs',{error:'a1 and pi tokens could not be read.'});hanging.delete('Studio:tokens-sessions.cjs');storage.delete(key('Studio','copilot-tokens-reading'));
vm.runInContext('refresh(null,testCx,{force:true})',context);await drain();
failedRead=storage.get(key('Studio','copilot-tokens')).workers.sessions;
assert.equal(failedRead.parts,undefined);assert.equal(failedRead.failed.reason,'a1 and pi tokens could not be read','A reader that never succeeded keeps its reason');
assert.match(model.tokenScopeTip(model.tokenView(copilot,[{label:'Studio',online:true,workers:storage.get(key('Studio','copilot-tokens')).workers}])),
  /Left out: Studio · a1 and pi: a1 and pi tokens could not be read/,'The hover says why, not "not read yet"');
// Rollover: a collection before local midnight is collected again despite the TTL.
setup({cache:{at:Date.parse(today[0].start)-1000},reads:{local:{cli:{startedAt:0,at:Date.parse(today[0].start)-1000,parts:[]}}}});
vm.runInContext('refresh(null,testCx)',context);assert.ok(jobs.length>=1,'First refresh after midnight reads again');
setup({reads:{local:workers([part('copilot-cli',zero)])}});vm.runInContext('refresh(null,testCx)',context);assert.equal(jobs.length,0,'Otherwise the TTL still guards collection');
// Card: the account total over machines, a true scope line, rows with value, unit and pin; no bar.
const both={local:machinesRead()[0].workers,Studio:machinesRead()[1].workers};
setup({pins:[tokenPin('7d')],reads:both});summaryMode=false;
let tree=usage.render(),card=byId(tree,'usage-report-copilot:octo');
assert.match(text(byId(card,'usage-tokens-copilot:octo')),/^Copilot tools on 2 computers\nToday\n1\.1M tokens\nLast 7 days\n6\.1M tokens\nLast 30 days\n18\.4M tokens$/);
for(const period of ['today','7d','30d']) {
  const row=byId(card,`usage-window-${tokenPin(period)}`),pin=byId(row,`usage-pin-${tokenPin(period)}`);
  assert.equal(pin.kind,'toggle');assert.equal(pin.style.pressed[0],period==='7d');
  assert.equal(nodes(row).some(n=>String(n.style.id?.[0]??'').startsWith('usage-progress')),false,'No progress bar for tokens');
}
assert.match(byId(card,`usage-token-value-${tokenPin('7d')}`).style.tooltip[0],/Studio · Infinitary: 6,123,456/);
assert.match(byId(card,'usage-tokens-scope-copilot:octo').style.tooltip[0],/env-token, logged-out too[\s\S]*VS Code/);
byId(card,`usage-pin-${tokenPin('today')}`).events.on_change(true,cx);
assert.equal(JSON.stringify(storage.get(key(null,'preferences')).pins),JSON.stringify([tokenPin('7d'),tokenPin('today')]),'The token pin uses the existing pin model');
// Offline machine and incomplete total: visible without hovering.
machineList=[{name:'Studio',state:'disconnected'}];storage.set(key(null,'copilot-tokens'),{version:1,workers:indexing[0].workers});
card=byId(usage.render(),'usage-report-copilot:octo');
assert.match(text(byId(card,'usage-tokens-copilot:octo')),/^Copilot tools on 2 computers · incomplete\nToday\n1\.1M\+ tokens/);
assert.equal(byId(card,'usage-tokens-scope-copilot:octo').style.text_color[0],'#fc3','The incomplete line stands out');
assert.match(byId(card,'usage-tokens-scope-copilot:octo').style.tooltip[0],/Left out: This computer · a1[\s\S]*Studio offline, last read just now/);
// Unknown when credits show use but nothing recorded; a line naming another login's records.
setup({reads:{local:quiet[0].workers},cache:{reports:[claude,{...copilot,report:credits()}]}});machineList=[];
card=byId(usage.render(),'usage-report-copilot:octo');
assert.match(text(byId(card,'usage-tokens-copilot:octo')),/Today\nUnknown[\s\S]*Last 30 days\nUnknown/);assert.doesNotMatch(text(byId(card,'usage-tokens-copilot:octo')),/\b0 tokens/);
assert.match(byId(card,`usage-token-value-${tokenPin('30d')}`).style.tooltip[0],/1,234 AI credits used this month/);
setup({reads:both,cache:{reports:[claude,{...copilot,id:'copilot:other',account:{id:'someone-else'}}]}});
assert.equal(text(byId(usage.render(),'usage-tokens-copilot:other')),'Copilot tools here record calls of Octo-Sample');
// Widget: icon plus compact value; exact number in the hover; same under every machine.
summaryMode=true;
for(const sidebar of [248,120]) {
  width=sidebar;
  setup({pins:[tokenPin('7d')],reads:both});tree=usage.render();
  assert.match(byId(tree,'usage-summary-open').style.accessibility_label[0],/^Copilot · Last 7 days · 6,123,456 tokens \(octo-sample\)$/);
  if(sidebar===248) {
    assert.equal(text(byId(tree,`usage-summary-value-${tokenPin('7d')}`)),'6.1M');
    assert.equal(byId(tree,'usage-summary-caption'),undefined,'A single token pin shows no period caption');
    assert.equal(nodes(tree).filter(n=>n.kind==='svg'&&n.style.asset[0].endsWith('/copilot.svg')).length,1,'The Copilot icon');
  }
  setup({pins:[quotaPin,tokenPin('today'),tokenPin('30d')],reads:both});tree=usage.render();
  assert.match(byId(tree,'usage-summary-open').style.accessibility_label[0],/Claude · Weekly · 88% left\nCopilot · Today · 1,100,000 tokens \(octo-sample\)\nCopilot · Last 30 days · 18,400,000 tokens \(octo-sample\)/);
  if(sidebar===248){assert.equal(text(byId(tree,`usage-summary-item-${tokenPin('today')}`)),'1.1M');assert.equal(text(byId(tree,`usage-summary-item-${quotaPin}`)),'88%');}
}
width=248;
setup({pins:[tokenPin('7d')],reads:{local:indexing[0].workers,Studio:both.Studio}});
assert.equal(text(byId(usage.render(),`usage-summary-value-${tokenPin('7d')}`)),'6.1M+','An incomplete pin shows its mark');
setup({pins:[tokenPin('7d')],reads:{local:partialZero[0].workers}});
assert.equal(text(byId(usage.render(),`usage-summary-value-${tokenPin('7d')}`)),'---','Unknown token pins show --- like percentage pins without history');
console.log('PASS: Copilot token periods: CLI, Infinitary and a1/pi workers, account total over machines, incomplete and unknown states, store, card rows, pins and widget');
