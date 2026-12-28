import { modelClient, PICK } from './models-command.js';

const levels = [['','Normal'],['hard','Hard'],['simple','Simple'],['on-demand','On demand']];
const roles = ['scout','ship','review','fix'];
const keyOf = ({coordinatorRef, project, role}) => JSON.stringify([coordinatorRef, project, role]);
const title = s => s ? s[0].toUpperCase()+s.slice(1) : 'Auto';
const account = (s, ref) => s.names.get(ref) ?? 'Account unavailable';
const login = (s, p, coordinator = false) => p.harness !== 'claude' ? 'Provider login'
  : !p.accountRef || p.accountRef === 'auto' ? coordinator ? PICK : 'Auto' : account(s,p.accountRef);
const model = p => [p.provider, p.model ?? 'Agent default', p.harness].filter(Boolean).join(' · ');
const choice = (s, p) => `${model(p)} · ${login(s,p,true)}`;
const scopeName = (s, at) => [at.coordinatorRef && account(s,at.coordinatorRef), at.project, at.role].filter(Boolean).join(' · ') || 'All work';

// Keep the full set of explicit scopes even when a project has just one level
// or role. Inherited lists must never become stored copies on a passive read.
export function scopes(policy) {
  const result = new Map();
  for (const owner of [policy.global,...policy.coordinators]) {
    const coordinatorRef = owner.accountRef;
    function put(project, role, level, list) {
      const at = {coordinatorRef,project,role}, key = keyOf(at);
      if (!result.has(key)) result.set(key,{at, lists:{}, rules:!project&&!role ? owner.rules : []});
      if (list) result.get(key).lists[level] = list;
    }
    for (const [level, block] of [['',owner],...Object.entries(owner.levels)]) {
      put(undefined,undefined,level,block.default);
      for (const [role,list] of Object.entries(block.roles)) put(undefined,role,level,list);
      for (const [project, p] of Object.entries(block.projects)) {
        if (p.default) put(project,undefined,level,p.default);
        for (const [role,list] of Object.entries(p.roles)) put(project,role,level,list);
      }
    }
  }
  return result;
}

function project(s) {
  const {plan,running,saved,catalog} = s.facts, launch = saved.policy.coordinatorLaunch;
  const preferred = launch?.preferred, scope = s.scopes.get(s.scope), owner = !scope.at.project && !scope.at.role;
  const groups = levels.map(([key,label]) => ({key,label,list:scope.lists[key]}));
  if (owner) groups.splice(1,0,...scope.rules.map(r=>({key:`rule-${r.number}`, label:r.when.split(':')[0], detail:`Rule ${r.number}`, when:r.when, list:r.use})));
  const current = [title(running.state), running.harness, running.accountRef && account(s,running.accountRef),
    running.state === 'live' && (running.model || 'Model unknown'), running.effort].filter(Boolean).join(' · ');
  const next = plan.candidates[plan.next];
  s.content = {
    heading:'Coordinator', current, fields:[
      ['Provider, model & agent', !launch?'Profile settings':preferred==='auto'?'Auto · use fallback order':model(preferred)],
      ['Account', !launch?'From profile':preferred==='auto'?'From ordered list':login(s,preferred,true)],
      ['Effort', launch?title(launch.effort):'From profile'],
    ],
    order:'Fallback order', backups:launch?.backups.map(p=>choice(s,p)) ?? [],
    skipped:plan.candidates.filter(p=>p.status==='skipped').map(p=>`${choice(s,p)} · ${p.reason===PICK?PICK:p.reason?.replace(/-/g,' ')}`),
    next:plan.mode==='legacy'?'Next start: profile settings':next?`Next start: ${choice(s,next)}`:plan.blocked?.code==='claude-account-required'?PICK:'No usable choice. Review the coordinator choices.',
    workers:'Worker models', hint:'New workers only.', scopes:[...s.scopes.values()].map(item=>scopeName(s,item.at)),
    accountCount:catalog.accounts.length,
    columns:['#','Model','Agent','Account','Floor','Effort','Quota left'],
    groups:groups.map(g=>({...g, effort:title(g.list?.effort),
      empty:g.key==='on-demand'?'No saved picks. Nothing here runs automatically.':g.key===''&&owner?'No saved models.':'Uses inherited choices.',
      rows:(g.list?.profiles ?? []).map((p,i)=>[String(i+1), p.model ?? 'Agent default', p.harness, login(s,p), p.floor==null?'—':`${p.floor}%`,title(p.effort),'Unknown'])})),
  };
}

export function modelSession(machine, current, send) {
  const client = modelClient(machine,current,send);
  const s = {scope:keyOf({}), select(index) { s.scope = [...s.scopes.keys()][index]; project(s); },
    async refresh() {
      const facts = await client.load();
      if (!current()) return;
      s.facts = facts;
      s.names = new Map(facts.catalog.accounts.map(a=>[a.accountRef,a.label]));
      s.scopes = scopes(facts.saved.policy);
      if (!s.scopes.has(s.scope)) s.scope = keyOf({});
      project(s);
    }};
  return s;
}

export const models = {key:'models', type:'modelLists', label:'Models', about:'Coordinator, worker levels, rules and fallback order',
  open:modelSession, refresh:'Refresh models', loading:'Loading models…', failed:'Could not read Crew settings. Try Refresh.'};
