import { modelClient, PICK, privateAccounts } from './models-command.js';
import { actions, blank, copy, evidence, identity, inherited, launchModel, moveRow, order, scopeKey, workerModel } from './models-draft.js';

const levels = [['','Normal','Default for regular work'],['hard','Hard','Complex or open-ended work'],['simple','Simple','Small, well-defined edits'],['on-demand','On demand','Only when explicitly requested']];
const title = s => s==='xhigh'?'Extra high':s?s[0].toUpperCase()+s.slice(1):'Auto';
const model = p => [p.provider,p.model??'Agent default',p.harness].filter(Boolean).join(' · ');
const scopeName = (s,at) => [at.coordinatorRef && s.account(at.coordinatorRef), at.project, at.role].filter(Boolean).join(' · ') || 'All work';
const isOwner = at => !at.project && !at.role;
const root = scopeKey({});
const emptyScope = at => ({at,lists:{},rules:[]});
const ownerKey = at => scopeKey({coordinatorRef:at.coordinatorRef});

// Keep every explicit scope, including projects with only a single role/level.
export function scopes(policy) {
  const result = new Map();
  for (const owner of [policy.global,...policy.coordinators]) {
    const coordinatorRef = owner.accountRef;
    function put(project, role, level, list) {
      const at = {coordinatorRef,project,role}, key = scopeKey(at);
      if (!result.has(key)) result.set(key,{at, lists:{}, rules:isOwner(at) ? owner.rules : []});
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
  const {plan,running,saved,catalog} = s.facts, launch = s.launch;
  const preferred = launch?.preferred, scope = s.scopes.get(s.scope), owner = isOwner(scope.at);
  const groups = levels.map(([key,label,detail]) => ({key,label,detail,list:scope.lists[key],save(list){
    if(!list.profiles.length && (key || !owner)) delete scope.lists[key];
    else scope.lists[key]=list;
  }}));
  if (owner) groups.splice(1,0,...scope.rules.map(r=>({key:`rule-${r.number}`, label:r.when.split(':')[0], detail:`Rule ${r.number}`, when:r.when, number:r.number, list:r.use, save(list){r.use=list;}})));
  const current = [title(running.state), running.harness, running.accountRef && s.account(running.accountRef),
    running.state === 'live' && (running.model || 'Model unknown'), running.effort].filter(Boolean).join(' · ');
  const next = plan.candidates[plan.next], facts=evidence(catalog,Date.now());
  const used = new Set(groups.flatMap(g=>(g.list?.profiles??[]).map(p=>identity({...p,accountRef:null}))));
  s.changes=actions(s.base,s.scopes,saved.policy.coordinatorLaunch,launch);
  const pending=s.changes.some(c=>c.op==='set-coordinator-launch');
  const invalid=launch && [preferred,...launch.backups].some(p=>p?.harness==='claude' && !s.accounts.some(a=>a.accountRef===p.accountRef));
  s.invalid=pending && invalid ? PICK : pending && preferred==='auto' && !launch.backups.length?'Add at least one choice to the fallback order.'
    : [...s.scopes.values()].some(item=>isOwner(item.at) && (item.lists['']?.profiles.length===0 || item.rules.some(r=>!r.use.profiles.length)))?'Normal and rules need at least one model.':null;
  s.content = {
    heading:'Coordinator', current, fields:[
      ['Provider, model & agent', !launch?'Profile settings':preferred==='auto'?'Auto · use fallback order':model(preferred)],
      ['Account', !launch?'From profile':preferred==='auto'?'From ordered list':s.login(preferred,true)],
      ['Effort', launch?title(launch.effort):'From profile'],
    ],
    warning:invalid?PICK:null, order:'Fallback order', backups:launch?.backups.map(p=>s.choice(p)) ?? [],
    skipped:plan.candidates.filter(p=>p.status==='skipped').map(p=>`${s.choice(p)} · ${p.reason===PICK?PICK:p.reason?.replace(/-/g,' ')}`),
    next:pending?'Apply to update the next start.':plan.mode==='legacy'?'Next start: profile settings':next?`Next start: ${s.choice(next)}`:plan.blocked?.code==='claude-account-required'?PICK:'No usable choice. Review the coordinator choices.',
    workers:'Worker models', hint:'New workers only. Drag to reorder or move. Alt-drop to copy. Select the grip for more options.',
    scopes:[...s.scopes.values()].map(item=>scopeName(s,item.at)), scope,owner,scopeLabel:s.scope===root?'Overrides':scopeName(s,scope.at),
    unused:catalog.models.filter(p=>!used.has(identity(workerModel(p)))),
    columns:['#','Model','Agent','Account','Floor','Effort','Quota left'],
    groups:groups.map(g=>{
      const profiles=g.list?.profiles??[], effective=order(profiles,facts,g.key==='on-demand');
      const hint=g.key==='on-demand' || !profiles.length ? '' : !effective.sequence.length?'No usable candidate. Crew stops and asks for help.':effective.below?`Below-floor choices go last. Order now: ${effective.sequence.map(i=>i+1).join(' → ')}.`:'';
      return {...g,effort:title(g.list?.effort),hint,effective,
        empty:g.key==='on-demand'?'No saved picks. Nothing here runs automatically.':g.number?'Add a model to keep this rule.':g.key===''&&owner?'No saved models.':'Uses inherited choices.',
        rows:profiles.map((p,i)=>[String(i+1),p.model??'Agent default',p.harness,s.login(p),p.floor==null?'—':`${p.floor}%`,title(p.effort),effective.states[i].text])};
    }),
  };
}

function indexCatalog(s) {
  const {catalog}=s.facts;
  s.names=new Map(catalog.accounts.map(a=>[a.accountRef,a.label]));
  s.accounts=catalog.accounts.filter(a=>a.availability==='saved');
  s.coordinatorModels=catalog.models.filter(p=>p.coordinator==='supported').map(launchModel);
  s.projects=s.facts.saved.projects;
}
export function modelSession(machine, current, send) {
  const client=modelClient(machine,current,send);
  const s={scope:root,changes:[],
    account(ref){return s.names.get(ref)??'Account unavailable';},
    login(p,coordinator=false){return p.harness!=='claude'?'Provider login':!p.accountRef||p.accountRef==='auto'?coordinator?PICK:'Auto':s.account(p.accountRef);},
    choice(p){return `${model(p)} · ${s.login(p,true)}`;}, model, workerModel, title,
    efforts(harness){return (s.facts.catalog.harnesses.find(h=>h.harness===harness)?.efforts??['auto','low','medium','high','xhigh','max']).map(e=>[e,title(e)]);},
    select(index){s.scope=[...s.scopes.keys()][index];project(s);},
    setLaunch(patch){s.launch=patch?{preferred:'auto',backups:[],effort:'auto',...s.launch,...patch}:null;project(s);},
    backups(rows){if((s.launch?.preferred??'auto')==='auto'&&!rows.length)return 'Auto needs at least one choice.';
      if(new Set(rows.map(identity)).size!==rows.length)return 'That choice is already in the list.';
      s.setLaunch({backups:rows});},
    edit(gi,index,row,pos){
      const group=s.content.groups[gi], list=copy(group.list??blank()), items=list.profiles;
      if(row && items.some((v,i)=>i!==index&&identity(row)===identity(v)))return 'This model and account are already in that list.';
      if(row===null)items.splice(index,1);else if(index<0)items.splice(pos??items.length,0,row);else items[index]=row;
      group.save(list);project(s);
    },
    effort(gi,effort){const g=s.content.groups[gi];g.save({...g.list,effort});project(s);},
    move(...args){const error=moveRow(s.content.groups,...args);if(!error)project(s);return error;},
    rule(number,when){
      const {scope}=s.content, {rules}=scope;
      if(when===null){if(number!==rules.length)return 'Only the last rule can be removed.';rules.pop();}
      else if(!when.trim() || when.length>4000)return 'Enter a rule description of up to 4000 characters.';
      else if(number)rules[number-1].when=when;
      else rules.push({number:rules.length+1,when,use:copy(scope.lists['']??blank())});
      project(s);
    },
    openScope(at){
      const key=scopeKey(at);
      if(!s.scopes.has(key)){
        if(!isOwner(at)&&!s.scopes.has(ownerKey(at)))return 'Create a coordinator default first.';
        const source=isOwner(at)?s.scopes.get(root).lists['']:inherited(s.scopes,at,'');
        if(!source?.profiles.length)return 'Add a Normal default first.';
        const item=emptyScope(at);item.lists['']=copy(source);s.scopes.set(key,item);
      }
      s.scope=key;project(s);
    },
    removeScope(){
      if(s.scope===root)return;
      for(const [key,item] of s.scopes)if(key===s.scope||ownerKey(item.at)===s.scope)s.scopes.delete(key);
      s.scope=root;project(s);
    },
    async discover(){
      const catalog=await client.call('catalog',['--refresh']);
      if(!current())return;
      if(catalog.revision!==s.facts.saved.revision)return 'Crew settings changed. Refresh the page.';
      catalog.accounts=privateAccounts(catalog.accounts);s.facts.catalog=catalog;indexCatalog(s);project(s);
    },
    async refresh(){
      const facts=await client.load();if(!current())return;
      if(!s.changes.length){
        s.facts=facts;s.base=scopes(facts.saved.policy);s.scopes=scopes(copy(facts.saved.policy));s.launch=copy(facts.saved.policy.coordinatorLaunch);
        if(!s.scopes.has(s.scope))s.scope=root;
      } else if(s.facts.saved.revision===facts.saved.revision)s.facts=facts;
      else return 'Crew settings changed. Discard or apply to check your draft.';
      indexCatalog(s);project(s);
    }};
  return s;
}

export const models={key:'models',type:'modelLists',label:'Models',about:'Coordinator, worker levels, rules and fallback order',
  open:modelSession,refresh:'Refresh models',loading:'Loading models…',failed:'Could not read Crew settings. Try Refresh.',
  help:'Auto follows the ordered list. A preferred choice goes first. Each Claude choice needs one saved account. Other agents use the provider login. Auto effort leaves reasoning to the agent. Changes never switch a running conversation.',
  picking:'Crew uses Normal unless given a level or numbered rule. On demand is never automatic. Exhausted, signed-out and unavailable choices are skipped. Unknown quota keeps its place. Below-floor rows go last. Use the grip or Alt + ↑ / ↓ to reorder.',
  roles:['scout','ship','review','fix'], agents:['a1','pi','claude'], accountAgent:'claude',
  usage:{plugin:'usage',mod:'custom-usage'},accountHelp:'Open Usage for plan and sign-in options. Viewing an account never switches its login.',
  overrideHelp:'Project + role → project → role → default. Create copies the inherited Normal list only. Coordinator policies are independent.'};
