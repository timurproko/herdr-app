// The desktop contract runs next to the selected machine's Crew installation.
// Never run home --ensure, read configuration files or forward CLI diagnostics.
import { exec, appHome, writeTextFile } from '../api.js';
import { catalogNames, modelLabel } from './model-choices.js';

export const UPDATE = 'Crew needs an update.';
// Crew verdicts are short public explanations, never raw subprocess diagnostics.
export function choiceReason(value){
  if(typeof value!=='string'||value.length>240||/[\x00-\x1f@\\]|https?:|[a-f0-9]{32}/i.test(value))return '';
  return value.trim().replace(/^[a-z0-9-]+ cannot run this choice: /i,'');
}
export const PICK = 'Pick a Claude account for the coordinator';
const messages = {
  unsupported: UPDATE, offline: 'This machine is unavailable.', missing: 'Install Crew on this machine first.',
  'home-not-found': 'No Crew home found on this machine.', 'home-not-initialized': 'Set up the Crew home first.',
  'ambiguous-home': 'Two Crew homes were found.',
  'invalid-home': 'Check the Crew home on this machine.', 'unsupported-policy': 'Crew cannot read this policy version.',
  'invalid-policy': 'Crew could not read the saved policy.', 'stale-revision': 'Crew settings changed. Reload the current settings.',
  'claude-account-required': PICK, 'unknown-account-ref': 'Refresh models and choose a saved account again.',
  'limit-exceeded': 'The model settings are too large.', 'dispatch-busy': 'Crew is busy. Refresh and try again.',
  'invalid-change': 'Crew could not accept these changes. Check the selected values.',
  'unsupported-coordinator':'Crew cannot run this coordinator. Check the model, profile, login and effort.',
};
export const failure = code => Object.assign(Error(messages[code] ?? 'Crew could not read the model settings. Try Refresh.'), {code});

// Resolve the same core/tool layout as the Projects adapter. Keep argv literal;
// only a successful capability probe can supply the root for subsequent reads.
const adapter = `
const {join,normalize,isAbsolute,resolve,dirname,basename}=require('node:path'),{existsSync}=require('node:fs');
const install=join(require('node:os').homedir(),'.crew');
const main=join(install,existsSync(join(install,'core'))?'core':'tool','crew.mjs');
if(!existsSync(main))process.exit(127);
const {args,input}=process.argv[1]==='--request'?JSON.parse(require('node:fs').readFileSync(0,'utf8')):{args:process.argv.slice(1)};
if(input && Buffer.byteLength(input)>262144)process.exit(65);
const run=(argv,input)=>require('node:child_process').spawnSync(process.execPath,[main,...argv],
  {input,encoding:'utf8',windowsHide:true,maxBuffer:262144,timeout:25000});
const r=run(args,input);
if(r.error)process.exit(1);
let reply;
try{reply=JSON.parse(r.stdout)}catch{
  if(process.argv.includes('--capabilities') && /usage: crew config worker-space|a small crew tool on Herdr Core|unknown command:? (config|dispatch)/i.test(r.stderr+r.stdout))process.exit(64);
  if(process.argv.includes('--capabilities') && /usage:|unknown (command|option)|unrecognized/i.test(r.stderr+r.stdout))process.exit(66);
  process.exit(1);
}
const send=(root,folder,inspection)=>process.stdout.write(JSON.stringify({root,folder,reply,inspection}));
if(args.includes('--capabilities') && reply.version===1 && reply.ok && reply.explicitHome){
  const where=run(['home']),explicit=process.env.CREW_HOME;
  if(where.error)process.exit(68);
  if(!explicit && where.status===2 && !where.stdout.trim() && where.stderr.startsWith('crew: No crew home yet.'))process.exit(67);
  if(where.status!==0)process.exit(68);
  const folder=normalize(where.stdout.trim());
  if(!isAbsolute(folder))process.exit(68);
  let root;
  if(explicit)root=resolve(explicit);
  else {
    // Invert Crew's home(): it prints the home itself only if it has no
    // coordinator child. Check marker existence, never registry contents.
    const self=existsSync(join(folder,'crew.json')) && !existsSync(join(folder,'coordinator'));
    const parent=basename(folder)==='coordinator' && existsSync(join(dirname(folder),'crew.json'));
    if(self && parent)process.exit(69);
    if(!self && !parent)process.exit(68);
    root=self?folder:dirname(folder);
  }
  const inspection=run(['coordinator','inspect','--home',root,'--json']);
  if(inspection.error || inspection.status!==0)process.exit(68);
  let check;
  try{check=JSON.parse(inspection.stdout)}catch{process.exit(68);}
  if(check?.version!==1 || check.ok!==true)process.exit(68);
  send(root,folder,check);
}else send(args[args.indexOf('--home')+1]);`;

// The mod host has no stdin option. Transfer edits via a create-only local
// handoff, consumed and unlinked before dispatch. hc forwards stdin on SSH;
// typed text never becomes process arguments or shared state.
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
  try { result = input ? await viaInput(machine,current,args,input)
    : await exec('node', ['-e', adapter, '--', ...args], {on:machine, timeout:30000, current, read:!args.includes('--refresh'), coalesce:false}); }
  catch { throw failure('offline'); }
  if (result.code === 65) throw failure('limit-exceeded');
  if (result.code === 127) throw failure('missing');
  if (result.code === 64) throw Object.assign(failure('unsupported'),{preContract:true});
  if (result.code === 66) throw failure('unsupported');
  if (result.code === 67) throw Object.assign(failure('home-not-initialized'),{absent:true});
  if (result.code === 68) throw failure('invalid-home');
  if (result.code === 69) throw failure('ambiguous-home');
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

// Display hints only. A provider-managed start must never wait for a catalog
// read, and a different machine, home or policy must not supply its names.
const launchNames=new Map();
export const clearLaunchNames=()=>launchNames.clear();

// Worker inventory is not a fallback for an empty or malformed new catalog.
function coordinatorCatalog(catalog,advertised=[]) {
  const separate='coordinatorModels' in catalog || 'coordinatorHarnesses' in catalog;
  if(!separate)return {separate,omitted:advertised.length>0,models:catalog.models.filter(m=>m.coordinator==='supported'),harnesses:catalog.harnesses??[]};
  const {coordinatorModels:models,coordinatorHarnesses:harnesses}=catalog;
  const valid=row=>typeof row?.harness==='string' && !!row.harness;
  if(!Array.isArray(models)||!Array.isArray(harnesses)||!models.every(m=>valid(m)&&typeof m.model==='string'&&m.model)||
      !harnesses.every(h=>valid(h)&&(h.efforts==null||Array.isArray(h.efforts)&&h.efforts.every(e=>typeof e==='string'))))
    return {separate,models:[],harnesses:[],invalid:true};
  // The added arrays contain only coordinator-exclusive CLIs. Existing agents
  // keep their coordinator verdicts in the original arrays.
  const omitted=Object.values(catalog.coordinatorOmitted??{}).some(n=>Number.isSafeInteger(n)&&n>0);
  return {separate,omitted,models:[...models,...catalog.models],harnesses:[...harnesses,...(catalog.harnesses??[])]};
}

export function modelClient(machine, current, send = invoke) {
  let home, root, folder, inspection, advertised;
  async function request(args,input) {
    if (!current()) throw failure('obsolete');
    const result = await send(machine, current, [...args, '--json',...(input?['--input','-']:[])],input);
    if (!current()) throw failure('obsolete');
    const reply = result?.reply;
    if (reply?.version !== 1) throw failure(args.includes('--capabilities') || reply?.version ? 'unsupported' : 'read');
    if (reply.ok !== true) {
      const error=Object.assign(failure(reply.error?.code ?? 'read'),{refused:true});
      if(error.code==='unsupported-coordinator'){
        error.reason=choiceReason(reply.error.reason??reply.error.message);
      }
      throw error;
    }
    if (root && root !== result.root) throw failure('invalid-home');
    root = result.root;
    if (args.includes('--capabilities')) {folder=result.folder;inspection=result.inspection;}
    return reply;
  }
  async function probe() {
    const c = await request(['config','dispatch','--capabilities']);
    if (c.capability !== 'dispatch' || !c.explicitHome || !['read','catalog','preview','apply'].every(k => c.actions?.includes(k)) ||
        !['inspect','plan','launch'].every(k => c.coordinator?.includes(k))) throw failure('unsupported');
    if (!/^(?:[A-Za-z]:[\\/]|\/)/.test(root) || /[\0\r\n]/.test(root)) throw failure('invalid-home');
    advertised=Array.isArray(c.coordinatorHarnesses)?c.coordinatorHarnesses:[];
    home = root;
    return home;
  }
  const call = (verb, extra = [], input) => request([...(verb === 'plan' || verb === 'inspect' ? ['coordinator'] : ['config','dispatch']), verb, '--home', home, ...extra],input);
  async function load(saved,refresh=false) {
    // The adapter already validated the selected home with coordinator inspect.
    // Reuse it only on this initial read, never for a refresh or after Apply.
    let initial;
    if (!home) {await probe();initial=inspection;inspection=null;}
    const [policy,catalog,inspect,plan]=await Promise.all([
      saved??call('read'),call('catalog',refresh?['--refresh']:[]),initial??call('inspect'),call('plan')
    ]);
    saved=policy;
    catalog.accounts = privateAccounts(catalog.accounts);
    if (!saved.policy?.global || !Array.isArray(saved.policy.coordinators) || !Array.isArray(catalog.models) ||
        !inspect.running || inspect.policyReadable === false || !['legacy','managed'].includes(plan.mode) || !Array.isArray(plan.candidates) ||
        !(saved.revision === null || typeof saved.revision === 'string')) throw failure('read');
    if ([catalog,inspect,plan].some(r => r.revision !== saved.revision)) throw failure('stale-revision');
    const coordinator=coordinatorCatalog(catalog,advertised);
    const names=catalogNames(catalog.models);
    coordinator.names=coordinator.separate?catalogNames(coordinator.models):names;
    launchNames.delete(machine);
    launchNames.set(machine,{home,revision:saved.revision,names:coordinator.names});
    if(launchNames.size>8)launchNames.delete(launchNames.keys().next().value);
    return {saved, catalog, coordinator, names, running:inspect.running, plan};
  }
  // Plan has no preferred/Auto discriminator. Cross-check the selected route
  // against the same revision of the saved policy, never against a UI draft.
  const route=p=>JSON.stringify([p?.harness,p?.provider??null,p?.model,p?.accountRef??null]);
  const missingAccount=()=>({repair:PICK});
  async function startPlan(present) {
    await probe();
    let plan = await call('plan');
    if (plan.mode === 'legacy') {
      if (!Array.isArray(plan.candidates) || plan.candidates.length || plan.next !== null || plan.blocked !== null) throw failure('read');
      return {repair:'Choose a coordinator model and profile in Intelligence, then Apply.'};
    }
    for (let attempt = 0; attempt < 2; attempt++) {
      if (plan.mode !== 'managed' || !Array.isArray(plan.candidates)) throw failure('read');
      if(plan.running?.state==='live')throw Error('A Crew coordinator is already running. Open its existing session.');
      if (!['unowned','inactive'].includes(plan.running?.state)) throw Error('Check the current Crew owner before starting a coordinator.');
      if(plan.blocked?.code==='claude-account-required')return missingAccount();
      if(plan.blocked?.code==='no-usable-choice')return {repair:'No saved coordinator choice is usable. Check Profile and Account in Intelligence.'};
      const {revision, choiceToken, next} = plan, row = plan.candidates[next];
      const identifier=value=>typeof value==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._@:/+-]{0,119}$/.test(value);
      if (plan.blocked || !Number.isInteger(next) || next < 0 || row?.status !== 'next' || row.reason ||
          !plan.candidates.slice(0,next).every(c=>c?.status==='skipped') ||
          (row.effort!=null&&!identifier(row.effort)) || (row.provider!=null&&!identifier(row.provider)) ||
          ![revision,choiceToken].every(v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v)) ||
          typeof row.harness!=='string'||!/^[a-z0-9][a-z0-9_.+-]{0,79}$/.test(row.harness) || !identifier(row.model) ||
          (row.harness !== 'claude' && (typeof row.provider!=='string'||!row.provider || row.accountRef != null))) throw Error('Check the coordinator choices in Settings → Intelligence.');
      const saved=await call('read'), launch=saved.policy?.coordinatorLaunch;
      if(saved.revision!==revision)throw failure('stale-revision');
      const auto=launch?.preferred==='auto', preferred=!auto&&route(launch?.preferred)===route(row);
      if(!launch?.preferred || (!preferred&&!(Array.isArray(launch.backups)&&launch.backups.some(b=>route(b)===route(row)))))throw failure('read');
      const cached=launchNames.get(machine);
      let names=cached?.home===home && cached.revision===revision ? cached.names : undefined;
      let account = 'Provider login';
      if (row.harness === 'claude') {
        if (!row.accountRef || row.accountRef === 'auto') return missingAccount();
        const catalog = await call('catalog');
        if (catalog.revision !== revision || !Array.isArray(catalog.accounts)) throw failure('stale-revision');
        if (Array.isArray(catalog.models)) names=catalogNames(coordinatorCatalog(catalog).models);
        account = privateAccounts(catalog.accounts).find(a => a.accountRef === row.accountRef && a.availability === 'saved')?.label;
        if (!account) return missingAccount();
      }
      const profile=new Map([['claude','Claude Code'],['a1','a1'],['pi','Pi'],['opencode','OpenCode'],['codex','Codex'],['copilot','Copilot']]).get(row.harness)??row.harness;
      const effort=row.effort??launch.effort??'auto';
      if(!identifier(effort))throw failure('read');
      const skipped=plan.candidates.slice(0,next).map(c=>choiceReason(c.reason).replace(/-/g,' ')).filter(Boolean);
      const detail=[modelLabel({harness:row.harness,provider:row.provider,model:row.model},names).caption,profile,account,effort==='auto'?'Auto':effort].join(' · ')+
        (skipped.length?`\nSkipped: ${skipped.join('; ')}`:'');
      const kind=attempt?'changed':auto?'auto':next||!preferred?'backup':'first';
      if (!await present(detail,kind)) return {cancelled:true};
      // Check once more after presentation, especially if a dialog was open.
      // Final admission (including races after this check) belongs to Crew.
      plan = await call('plan');
      if (plan.mode !== 'managed' || !['unowned','inactive'].includes(plan.running?.state)) throw failure('stale-revision');
      if (!plan.blocked && plan.choiceToken === choiceToken && plan.revision === revision && plan.next === next &&
          Array.isArray(plan.candidates) && plan.candidates[next]?.status === 'next' && !plan.candidates[next].reason && route(plan.candidates[next])===route(row) &&
          plan.candidates[next].effort===row.effort) return {home,revision,choiceToken,harness:row.harness};
    }
    throw Error('The coordinator choice changed again. Review Crew Intelligence before starting Crew.');
  }
  return {load, call, probe, startPlan, get home() { return home; }, get folder() { return folder; }};
}
