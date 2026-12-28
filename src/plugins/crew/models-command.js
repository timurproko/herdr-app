// The desktop contract runs next to the selected machine's Crew installation.
// Never run home --ensure, read configuration files or forward CLI diagnostics.
import { exec, appHome, writeTextFile } from '../api.js';

export const UPDATE = 'Crew needs an update.';
export const PICK = 'Pick a Claude account for the coordinator';
const messages = {
  unsupported: UPDATE, offline: 'This machine is unavailable.', missing: 'Install Crew on this machine first.',
  'home-not-found': 'No Crew home found on this machine.', 'home-not-initialized': 'Set up the Crew home first.',
  'invalid-home': 'Check the Crew home on this machine.', 'unsupported-policy': 'Crew cannot read this policy version.',
  'invalid-policy': 'Crew could not read the saved policy.', 'stale-revision': 'Crew settings changed. Reload the current settings.',
  'claude-account-required': PICK, 'unknown-account-ref': 'Refresh accounts and choose a saved account again.',
  'limit-exceeded': 'The model settings are too large.', 'dispatch-busy': 'Crew is busy. Refresh and try again.',
  'invalid-change': 'Crew could not accept these changes. Check the selected values.',
};
export const failure = code => Object.assign(Error(messages[code] ?? 'Crew could not read the model settings. Try Refresh.'), {code});

// Resolve the same core/tool layout as the Projects adapter. Keep argv literal;
// only a successful capability probe can supply the root for subsequent reads.
const adapter = `
const {join,normalize,isAbsolute}=require('node:path'),{existsSync,realpathSync}=require('node:fs');
const install=join(require('node:os').homedir(),'.crew');
const main=join(install,existsSync(join(install,'core'))?'core':'tool','crew.mjs');
if(!existsSync(main))process.exit(127);
const {args,input}=process.argv[1]==='--request'?JSON.parse(require('node:fs').readFileSync(0,'utf8')):{args:process.argv.slice(1)};
if(input && Buffer.byteLength(input)>262144)process.exit(65);
const {spawnSync,execFile}=require('node:child_process');
const options={encoding:'utf8',windowsHide:true,maxBuffer:262144,timeout:25000};
const r=spawnSync(process.execPath,[main,...args],{...options,input});
if(r.error)process.exit(1);
let reply;
try{reply=JSON.parse(r.stdout)}catch{
  if(process.argv.includes('--capabilities') && /usage: crew config worker-space|a small crew tool on Herdr Core|unknown command:? (config|dispatch)/i.test(r.stderr+r.stdout))process.exit(64);
  if(process.argv.includes('--capabilities') && /usage:|unknown (command|option)|unrecognized/i.test(r.stderr+r.stdout))process.exit(66);
  process.exit(1);
}
const send=(root,folder)=>process.stdout.write(JSON.stringify({root,folder,reply}));
if(args.includes('--capabilities') && reply.version===1 && reply.ok && reply.explicitHome){
  // Fleet can write a derived index and run ship cleanup as the owner. Deny
  // filesystem writes and remove caller identity; Core queries still need hc.
  const permission=process.allowedNodeEnvironmentFlags.has('--permission')?'--permission':'--experimental-permission';
  const fleetFlags=['--no-warnings',permission,'--allow-fs-read=*','--allow-child-process'];
  const fleetEnv={...process.env,CREW_TERMINAL:'',HC_TERMINAL_ID:'',NODE_OPTIONS:''};
  const read=(argv,flags=[],opts=options)=>new Promise((resolve,reject)=>
    execFile(process.execPath,[...flags,main,...argv],opts,(error,stdout,stderr)=>{
      if(error && (error.killed || error.signal || error.code!==2))return reject(error);
      resolve({code:error?2:0,stdout,stderr});
    }));
  const fleet=read(['status','--json','--view','fleet'],fleetFlags,{...options,env:fleetEnv,maxBuffer:8*1024*1024});
  const absent=r=>r.code===2 && !r.stdout.trim() && r.stderr.startsWith('crew: No crew home yet.');
  const key=p=>process.platform==='win32'?p.toLowerCase():p;
  Promise.all([fleet,read(['home'])]).then(async ([status,where])=>{
    if(!process.env.CREW_HOME && absent(status) && absent(where)){process.exitCode=67;return;}
    if(status.code!==0 || where.code!==0)process.exit(68);
    const {view,home}=JSON.parse(status.stdout),folder=normalize(where.stdout.trim());
    if(view?.name!=='fleet' || view.version!==1 || !isAbsolute(home) || !isAbsolute(folder))process.exit(68);
    const root=realpathSync(home),launch=key(realpathSync(folder));
    if(launch!==key(root) && launch!==key(join(root,'coordinator')))process.exit(68);
    const inspection=await read(['coordinator','inspect','--home',root,'--json']);
    const check=JSON.parse(inspection.stdout);
    if(inspection.code!==0 || check.version!==1 || check.ok!==true)process.exit(68);
    send(root,folder);
  }).catch(()=>process.exit(68));
}else send(args[args.indexOf('--home')+1]);`;

// The mod host has no stdin option. Transfer edits via a create-only local
// handoff, consumed and unlinked before dispatch. hc forwards stdin on SSH;
// neither typed text nor receipts become process arguments or shared state.
const forward = `
const fs=require('node:fs'),path=process.argv[1],machine=process.argv[2];
const input=fs.readFileSync(path);fs.unlinkSync(path);
const argv=['-e',${JSON.stringify(adapter)},'--','--request'];
const child=require('node:child_process').spawnSync(machine?'hc':process.execPath,
  machine?['exec','--on',machine,'-i','--timeout','30','node',...argv]:argv,
  {input,timeout:35000,maxBuffer:600000,windowsHide:true});
if(child.error)process.exit(1);process.stdout.write(child.stdout);process.exitCode=child.status??1;`;
async function viaInput(machine,current,args,input){
  const path=`${appHome()}/.customizations/models-${Date.now()}-${Math.random().toString(36).slice(2)}.json`;
  const data=JSON.stringify({args,input:JSON.stringify(input)});
  await writeTextFile(path,data,null);
  try {
    if(!current())throw failure('obsolete');
    const result=await exec('node',['-e',forward,'--',path,machine??''],{current,timeout:40000});
    if(result.code===0||result.code===65)return result;
    throw failure('read');
  } catch(e) {
    // Admission may have retired the request before the adapter ran.
    try{await writeTextFile(path,'',data);}catch{}
    throw e;
  }
}
export async function invoke(machine, current, args, input) {
  let result;
  try { result = input || args.includes('--backup') ? await viaInput(machine,current,args,input)
    : await exec('node', ['-e', adapter, '--', ...args], {on:machine, timeout:30000, current, read:!args.includes('--refresh'), coalesce:false}); }
  catch { throw failure('offline'); }
  if (result.code === 65) throw failure('limit-exceeded');
  if (result.code === 127) throw failure('missing');
  if (result.code === 64) throw Object.assign(failure('unsupported'),{preContract:true});
  if (result.code === 66) throw failure('unsupported');
  if (result.code === 67) throw Object.assign(failure('home-not-initialized'),{absent:true});
  if (result.code === 68) throw failure('invalid-home');
  if (result.code !== 0) throw failure('read');
  try { return JSON.parse(result.stdout); } catch { throw failure('read'); }
}

// Crew may return an address to distinguish two equal local parts. Number the
// collisions instead. Neither the address nor the opaque key is a UI string.
export function privateAccounts(accounts) {
  const counts = new Map(), seen = new Map();
  const locals = accounts.map(a => a.label.split('@')[0] || 'Account');
  for (const local of locals) {
    const key = local.toLowerCase(); counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return accounts.map(({accountRef, availability}, i) => {
    const local = locals[i], key = local.toLowerCase(), n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    return {accountRef, availability, label:counts.get(key) > 1 ? `${local} (${n})` : local};
  });
}

export function modelClient(machine, current, send = invoke) {
  let home, root, folder;
  async function request(args,input) {
    if (!current()) throw failure('obsolete');
    const result = await send(machine, current, [...args, '--json',...(input?['--input','-']:[])],input);
    if (!current()) throw failure('obsolete');
    const reply = result?.reply;
    if (reply?.version !== 1) throw failure(args.includes('--capabilities') || reply?.version ? 'unsupported' : 'read');
    if (reply.ok !== true) throw Object.assign(failure(reply.error?.code ?? 'read'),{refused:true,backup:reply.error?.backup});
    if (root && root !== result.root) throw failure('invalid-home');
    root = result.root;
    if (args.includes('--capabilities')) folder = result.folder;
    return reply;
  }
  async function probe() {
    const c = await request(['config','dispatch','--capabilities']);
    if (c.capability !== 'dispatch' || !c.explicitHome || !['read','catalog','preview','apply','restore'].every(k => c.actions?.includes(k)) ||
        !['inspect','plan','launch'].every(k => c.coordinator?.includes(k))) throw failure('unsupported');
    if (!/^(?:[A-Za-z]:[\\/]|\/)/.test(root) || /[\0\r\n]/.test(root)) throw failure('invalid-home');
    home = root;
    return home;
  }
  const call = (verb, extra = [], input) => request([...(verb === 'plan' || verb === 'inspect' ? ['coordinator'] : ['config','dispatch']), verb, '--home', home, ...extra],input);
  async function load(saved) {
    if (!home) await probe();
    saved ??= await call('read');
    const catalog = await call('catalog');
    catalog.accounts = privateAccounts(catalog.accounts);
    const inspect = await call('inspect'), plan = await call('plan');
    if (!saved.policy?.global || !Array.isArray(saved.policy.coordinators) || !Array.isArray(catalog.models) ||
        !inspect.running || inspect.policyReadable === false || !['legacy','managed'].includes(plan.mode) || !Array.isArray(plan.candidates) ||
        !(saved.revision === null || typeof saved.revision === 'string')) throw failure('read');
    if ([catalog,inspect,plan].some(r => r.revision !== saved.revision)) throw failure('stale-revision');
    return {saved, catalog, running:inspect.running, plan};
  }
  // First launch lets the existing legacy gate create the default home.
  async function startPlan(present) {
    try { await probe(); }
    catch (e) { if (e.preContract || e.absent) return null; throw e; }
    let plan = await call('plan');
    if (plan.mode === 'legacy') {
      if (!Array.isArray(plan.candidates) || plan.candidates.length || plan.next !== null || plan.blocked !== null) throw failure('read');
      return null;
    }
    for (let attempt = 0; attempt < 2; attempt++) {
      if (plan.mode !== 'managed' || !Array.isArray(plan.candidates)) throw failure('read');
      if (!['unowned','inactive'].includes(plan.running?.state)) throw Error('Check the current Crew owner before starting a coordinator.');
      if (plan.blocked?.code === 'claude-account-required') throw failure('claude-account-required');
      const {revision, choiceToken, next} = plan, row = plan.candidates[next];
      if (plan.blocked || !Number.isInteger(next) || next < 0 || row?.status !== 'next' ||
          ![revision,choiceToken].every(v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v)) ||
          !['claude','a1','pi'].includes(row.harness) || typeof row.model !== 'string' || !row.model ||
          (row.harness !== 'claude' && (!row.provider || row.accountRef != null))) throw Error('Check the coordinator choices in Crew → Models.');
      let account = 'Provider login';
      if (row.harness === 'claude') {
        if (!row.accountRef || row.accountRef === 'auto') throw failure('claude-account-required');
        const catalog = await call('catalog');
        if (catalog.revision !== revision || !Array.isArray(catalog.accounts)) throw failure('stale-revision');
        account = privateAccounts(catalog.accounts).find(a => a.accountRef === row.accountRef && a.availability === 'saved')?.label;
        if (!account) throw failure('claude-account-required');
      }
      const detail = [row.provider, row.model, row.harness, account, row.effort].filter(Boolean).join(' · ');
      if (!await present(detail, attempt ? 'changed' : next ? 'backup' : 'first')) return {cancelled:true};
      // Check once more after presentation, especially if a dialog was open.
      // Final admission (including races after this check) belongs to Crew.
      plan = await call('plan');
      if (plan.mode !== 'managed' || !['unowned','inactive'].includes(plan.running?.state)) throw failure('stale-revision');
      if (!plan.blocked && plan.choiceToken === choiceToken && plan.revision === revision && plan.next === next &&
          plan.candidates?.[next]?.status === 'next') return {home,revision,choiceToken};
    }
    throw Error('The coordinator choice changed again. Review Models before starting Crew.');
  }
  return {load, call, probe, startPlan, get home() { return home; }, get folder() { return folder; }};
}
