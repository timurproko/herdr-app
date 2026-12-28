import { modelClient, PICK, privateAccounts, failure } from './models-command.js';
import { actions, blank, copy, evidence, identity, inherited, launchModel, moveRow, order, scopeKey, workerModel } from './models-draft.js';

const levels = [['','Normal','Default for regular work'],['hard','Hard','Complex or open-ended work'],['simple','Simple','Small, well-defined edits'],['on-demand','On demand','Only when explicitly requested']];
const title = s => s==='xhigh'?'Extra high':s?s[0].toUpperCase()+s.slice(1):'Auto';
const display = id => (id??'Agent default').replace(/^openai-codex\//,'Codex · ').replace(/^github-copilot\//,'Copilot · ')
  .replace(/\bgpt-(\d+\.\d+)-(sol|terra|astra)$/i,(_,v,name)=>`GPT-${v} ${title(name)}`)
  .replace(/^claude-opus-(\d+)-(\d+)$/,'Claude · Opus $1.$2');
const model = p => [display(p.provider && p.harness!=='claude'?`${p.provider}/${p.model}`:p.model),p.harness].join(' · ');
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
  const groups = levels.map(([key,label,detail]) => ({key,label,detail,list:scope.lists[key],save(list,keepEmpty=false){
    if(!keepEmpty && !list.profiles.length && (key || !owner)) delete scope.lists[key];
    else scope.lists[key]=list;
  }}));
  if (owner) groups.splice(1,0,...scope.rules.map(r=>({key:`rule-${r.number}`, label:r.when.split(':')[0] || `Rule ${r.number}`, detail:`Rule ${r.number}`, when:r.when, number:r.number, list:r.use, save(list){r.use=list;}})));
  const current = [running.harness, running.accountRef && s.account(running.accountRef),
    running.state === 'live' && (running.model || 'Model unknown'), running.effort].filter(Boolean).join(' · ');
  const next = plan.candidates[plan.next], facts=evidence(catalog,Date.now());
  const used = new Set(groups.flatMap(g=>(g.list?.profiles??[]).map(p=>identity({...p,accountRef:null}))));
  s.changes=actions(s.base,s.scopes,saved.policy.coordinatorLaunch,launch);
  const pending=s.changes.some(c=>c.op==='set-coordinator-launch');
  const invalid=launch && [preferred,...launch.backups].some(p=>p?.harness==='claude' && !s.accounts.some(a=>a.accountRef===p.accountRef));
  // Crew accepts incomplete stored rules and empty lists. Only validate a
  // required field when the draft will actually submit its containing edit.
  const incomplete=s.changes.some(c=>{
    if(c.op==='create-coordinator')return !c.default.profiles.length;
    if(c.op==='set-list')return !c.scope.level && isOwner(c.scope) && c.list?.profiles.length===0;
    if(c.op!=='set-rule'||!c.rule)return false;
    const rule=s.scopes.get(ownerKey(c)).rules[c.number-1];
    return !rule.when.trim() || !rule.use?.profiles.length;
  });
  s.invalid=pending && invalid ? PICK : pending && preferred==='auto' && !launch.backups.length?'Add at least one choice to the fallback order.'
    : incomplete?'Normal and edited rules need a model. Edited rules also need a description.':null;
  s.content = {
    heading:'Coordinator', current:running.state==='live'?`Running: ${current}`:[title(running.state),current].filter(Boolean).join(' · '), live:running.state==='live', fields:[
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
  function accept(facts){
    s.latest=null;s.facts=facts;s.opening??=facts.saved;
    if(facts.saved.recoveryBackup)s.receipt=facts.saved.recoveryBackup;
    s.base=scopes(facts.saved.policy);s.scopes=scopes(copy(facts.saved.policy));s.launch=copy(facts.saved.policy.coordinatorLaunch);
    if(!s.scopes.has(s.scope))s.scope=root;
    s.reconcile=false;indexCatalog(s);project(s);
  }
  async function publish(restore=false,convert=false){
    if(s.writing||s.reconcile||!current()||!s.facts)return;
    if(restore && (!s.receipt||s.changes.length) || convert && (s.facts.saved.policyVersion!=='legacy'||s.changes.length))return;
    if(!restore&&!convert&&(!s.changes.length||s.invalid))return;
    const expect=s.facts.saved.revision,changes=convert?[{op:'convert'}]:copy(s.changes);
    let sent=false,notice,reloaded;
    s.writing=true;
    try{
      if(!restore){
        const preview=await client.call('preview',[],{changes});
        if(!current())return;
        if(preview.revision!==expect)throw failure('stale-revision');
        if(!preview.policy||typeof preview.changed!=='boolean')throw failure('read');
      }
      sent=true;
      const result=await client.call(restore?'restore':'apply',[],restore?{expect,backup:s.receipt}:{expect,changes});
      if(!current())return;
      if(result.backup)s.receipt=result.backup;
      notice=typeof result.changed==='boolean' ? restore?'Backup restored.':'Saved for future work. Running sessions are unchanged.' : 'Write outcome unknown. Check the reloaded settings.';
    } catch(e) {
      if(!current())return;
      if(e.backup)s.receipt=e.backup;
      // Validation can fail against another editor's changes before Preview
      // returns a revision. Compare a passive read, never retry the preview.
      if(!sent && e.refused && e.code!=='stale-revision'){
        try{reloaded=await client.call('read');}
        catch{ s.writing=false;return 'Could not check the saved revision. Refresh before trying again.'; }
      }
      if(e.code==='stale-revision' || (reloaded && reloaded.revision!==expect))notice='Crew settings changed elsewhere. Reloaded the current settings. Nothing was overwritten.';
      else if(sent&&(!e.refused||e.code==='verify-storage'))notice='Write outcome unknown. Check the reloaded settings before trying again.';
      else {s.writing=false;return e.message;}
    } finally {if(!current())s.writing=false;}
    s.reconcile=true;
    try{const facts=await client.load(reloaded);if(current())accept(facts);return notice;}
    catch{throw Error('Settings may have changed. Refresh before editing again.');}
    finally{s.writing=false;}
  }
  const s={scope:root,changes:[],publish,
    discard(){if(!s.writing&&!s.reconcile)accept(s.latest??s.facts);s.latest=null;},
    reset(){
      const item=s.scopes.get(s.scope), original=scopes(copy(s.opening.policy)).get(s.scope);
      if(original){item.lists=original.lists;item.rules=original.rules;project(s);}
      else return 'No starting lists for this scope. Use Remove override instead.';
    },
    async original(){
      const saved=s.receipt?await client.call('read',['--backup',s.receipt]):s.opening;
      const lines=[];
      for(const item of scopes(saved.policy).values()){
        const label=scopeName(s,item.at);
        for(const [key,name] of levels)if(item.lists[key])lines.push([`${label} · ${name}`,item.lists[key]]);
        for(const r of item.rules)lines.push([`${label} · Rule ${r.number}: ${r.when}`,r.use??blank()]);
      }
      const launch=saved.policy.coordinatorLaunch;
      return [launch?`Coordinator: ${launch.preferred==='auto'?'Auto':s.choice(launch.preferred)} · ${title(launch.effort)}`:'Coordinator: profile settings',
        ...(launch?.backups??[]).map(p=>s.choice(p)),...lines.flatMap(([label,list])=>[`${label} · ${title(list.effort)}`,
          ...list.profiles.map((p,i)=>`${i+1}. ${model(p)} · ${s.login(p)} · ${title(p.effort)} · ${p.floor==null?'No floor':p.floor+'% floor'}`)])];
    },
    account(ref){return s.names.get(ref)??'Account unavailable';},
    login(p,coordinator=false){return p.harness!=='claude'?'Provider login':!p.accountRef||p.accountRef==='auto'?coordinator?PICK:'Auto':s.account(p.accountRef);},
    choice(p){return `${model(p)} · ${s.login(p,true)}`;}, model, display, workerModel, title,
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
    effort(gi,effort){const g=s.content.groups[gi];g.save({...g.list,effort},true);project(s);},
    quota(){return [...evidence(s.facts.catalog,Date.now()).values()];},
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
      if(!s.changes.length||s.reconcile){s.latest=null;accept(facts);return;}
      if(s.facts.saved.revision===facts.saved.revision){s.facts=facts;s.latest=null;}
      else {s.latest=facts;return 'Crew settings changed. Discard or apply to check your draft.';}
      indexCatalog(s);project(s);
    }};
  return s;
}

export const models={key:'models',type:'modelLists',label:'Models',title:'Crew models',icon:'agent',about:'Coordinator, worker levels, rules and fallback order',
  open:modelSession,refresh:'Refresh models',loading:'Loading models…',failed:'Could not read Crew settings. Try Refresh.',
  pickingLabel:'How Crew picks',
  help:'Auto follows the ordered list. A preferred choice goes first. Each Claude choice needs one saved account. Other agents use the provider login. Auto effort leaves reasoning to the agent. Changes never switch a running conversation.',
  picking:'Crew uses Normal unless given a level or numbered rule. On demand is never automatic. Exhausted, signed-out and unavailable choices are skipped. Unknown quota keeps its place. Below-floor rows go last. Use the grip or Alt + ↑ / ↓ to reorder.',
  roles:['scout','ship','review','fix'], agents:['a1','pi','claude'], accountAgent:'claude',
  usage:{plugin:'usage',mod:'custom-usage'},accountHelp:'Open Usage for plan and sign-in options. Viewing an account never switches its login.',
  overrideHelp:'Project + role → project → role → default. Create copies the inherited Normal list only. Coordinator policies are independent.'};
