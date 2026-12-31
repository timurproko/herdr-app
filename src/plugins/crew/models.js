import { modelLabel, modelChoices, workerUses } from './model-choices.js';
import { shared, setShared } from '../api.js';
import { clearLaunchNames, choiceReason, modelClient, PICK, failure } from './models-command.js';
import { actions, blank, copy, evidence, identity, launchModel, moveRow, order, workerModel } from './models-draft.js';

// Presentation order only. Draft reads and writes use the stored level key.
const levels = [['on-demand','On demand'],['hard','Hard'],['','Normal'],['simple','Simple']];
const cardKeys = [...levels.map(([key])=>key||'normal'),'unused'];
const ruleKey=key=>typeof key==='string' && /^rule-[1-9]\d*$/.test(key);
function numericRules(keys){
  let last=0;
  for(const key of keys)if(ruleKey(key)){
    const number=Number(key.slice(5));
    if(number<=last)return false;
    last=number;
  }
  return true;
}
function cardOrder(value,groups,savedRules=[]){
  const rules=groups.filter(g=>g.number).map(g=>g.key);
  const visible=new Set([...cardKeys,...rules]);
  // Only a draft deletion can leave a hidden slot. Once the saved policy
  // loses a rule its old preference must not constrain the remaining cards.
  const known=new Set([...visible,...savedRules.map(r=>`rule-${r.number}`)]);
  const saved=Array.isArray(value)?value.filter(key=>known.has(key)):[];
  // Old preferences have no rule positions. Ignore malformed rule ordering
  // without throwing away the person's tier order.
  const keys=[...new Set([...(numericRules(saved)?saved:saved.filter(key=>!ruleKey(key))),...cardKeys])];
  let previous='normal';
  for(const key of rules){
    if(!keys.includes(key)){
      const later=keys.findIndex(k=>ruleKey(k)&&Number(k.slice(5))>Number(key.slice(5)));
      const after=keys.indexOf(previous)+1;
      keys.splice(later<0?after:Math.min(after,later),0,key);
    }
    previous=key;
  }
  return {full:keys,visible:keys.filter(key=>visible.has(key))};
}
const chooseModel='Choose a coordinator model.';
const title = s => s==='xhigh'?'Extra high':s?s[0].toUpperCase()+s.slice(1):'Auto';

// Only global defaults enter the draft. Project, role and coordinator overrides
// stay in Crew and cannot be rewritten by Apply or Reset.
function globalDefaults({global}) {
  const lists={};
  for(const [key] of levels){
    const list=key?global.levels[key]?.default:global.default;
    if(list)lists[key]=list;
  }
  return {lists,rules:global.rules};
}

function floorHint(s,profiles,sequence) {
  const captions=profiles.map(s.model), counts=new Map();
  for(const name of captions)counts.set(name,(counts.get(name)??0)+1);
  const order=sequence.map(i=>counts.get(captions[i])>1?`${captions[i]} · ${s.login(profiles[i])}`:captions[i]);
  return `Below-floor choices go last: ${order.join(', then ')}.`;
}

const named=p=>p&&p!=='auto';
const variantFor=(s,p)=>s.coordinatorChoices.find(c=>c.key===modelLabel(p).key)?.variants.find(v=>v.harness===p.harness);
const supported=(s,v)=>v?.coordinator==='supported'&&s.profiles?.some(([id])=>id===v.harness);
const caption=(s,p)=>modelLabel(p,s.facts.coordinator.names).caption;
function profileIssue(s,p,reason){
  if(!named(p))return null;
  if(s.discovering)return 'Checking installed profiles…';
  if(!s.profiles)return 'Could not check installed profiles. Try Refresh.';
  if(s.facts.coordinator.invalid)return 'Could not read the coordinator catalog. Try Refresh.';
  if(!p.harness)return s.coordinatorChoices.find(c=>c.key===modelLabel(p).key)?.variants.some(v=>supported(s,v))?
    'Choose a profile.':'No compatible profile. Check setup or try Refresh.';
  const name=s.profileName(p.harness);
  if(!s.profiles.some(([id])=>id===p.harness))return `${name} isn’t installed. Choose another profile or reinstall it.`;
  const variant=variantFor(s,p);
  if(!reason&&supported(s,variant))return null;
  const verdict=s.facts.catalog.coordinatorReasons?.[variant?.coordinator];
  const fix=choiceReason(reason??verdict??variant?.reason)||'Refresh models or choose another profile or model.';
  return `${name} cannot run ${caption(s,p)} with these settings. ${fix}`;
}
function stageVariant(s,model,harness){
  const current=s.launch?.preferred, effort=s.launch?.effort??'auto';
  const {provider}=modelLabel(model);
  // Preserve the model's exact provider even for an incompatible draft. Never
  // reinterpret a Copilot Claude ID as a Claude Code ID or submit a partial row.
  const draft={harness,model:model.model,provider};
  const variant=variantFor(s,draft), preferred=variant?launchModel(variant):draft;
  if(variant?.harness==='claude'&&current?.harness==='claude'&&s.accounts.some(a=>a.accountRef===current.accountRef))
    preferred.accountRef=current.accountRef;
  s.setLaunch({preferred,effort:!harness||s.efforts(harness,true,preferred).some(([id])=>id===effort)?effort:'auto'});
}

function project(s) {
  const {plan,saved,catalog} = s.facts, launch = s.launch;
  const preferred = launch?.preferred, scope = s.draft;
  const groups = levels.map(([key,label]) => ({key,label,list:scope.lists[key],save(list,keepEmpty=false){
    if(!keepEmpty && !list.profiles.length && key) delete scope.lists[key];
    else scope.lists[key]=list;
  }}));
  const normal=groups.findIndex(g=>g.key==='');
  groups.splice(normal+1,0,...scope.rules.map(r=>{
    const prefix=r.when.split(':',1)[0].trim(), number=`Rule ${r.number}`;
    return {key:`rule-${r.number}`,label:prefix||number,collapsedLabel:prefix?`${number} · ${prefix}`:number,
      when:r.when,number:r.number,list:r.use,save(list){r.use=list;}};
  }));
  s.syncCards(groups);
  // Preserve the original move defaults independently of presentation order.
  const alternate=groups.findIndex(g=>g.key===(scope.rules.length?'rule-1':'hard'));
  const next = plan.candidates[plan.next], facts=evidence(catalog,Date.now());
  const uses=workerUses(groups);
  s.changes=actions(s.base,s.draft,saved.policy.coordinatorLaunch,launch);
  const pending=s.changes.some(c=>c.op==='set-coordinator-launch');
  // Pending detection guards an explicit Apply, not passive display or the draft footer.
  const issue=s.discovering?null:profileIssue(s,preferred);
  const accountNeeded=preferred?.harness==='claude' && !s.accounts.some(a=>a.accountRef===preferred.accountRef);
  const warning=issue??(accountNeeded?PICK:null);
  const {coordinator}=s.facts;
  const effortReason=choiceReason(coordinator.harnesses.find(h=>h.harness===preferred?.harness)?.effortReason);
  const failed=Object.entries(catalog.coordinatorRefresh??{}).filter(([,state])=>state==='unavailable').map(([id])=>s.profileName(id));
  // Crew accepts incomplete stored rules and empty lists. Only validate a
  // required field when the draft will actually submit its containing edit.
  const incomplete=s.changes.some(c=>{
    if(c.op==='set-list')return !c.scope.level && c.list?.profiles.length===0;
    if(c.op!=='set-rule'||!c.rule)return false;
    const rule=scope.rules[c.number-1];
    return !rule.when.trim() || !rule.use?.profiles.length;
  });
  s.invalid=pending && (accountNeeded&&!issue || named(preferred)&&!preferred.harness) ? warning
    : incomplete?'Normal and edited rules need a model. Edited rules also need a description.':null;
  // Reuse only the same machine's matching display entry, never as evidence of installation.
  const id=preferred?.harness, last=s.content?.profile??s.pending?.profile;
  const profile=id ? s.profiles?.find(([key])=>key===id)??(s.discovering&&last?.[0]===id?last:[id,id]) : null;
  s.content = {
    heading:'Coordinator', fields:[
      ['Model', !launch?'Profile settings':preferred==='auto'?'Auto':caption(s,preferred)],
      ['Account', !launch?'From profile':preferred==='auto'?'Automatic':s.login(preferred,true)],
      ['Effort', launch?title(launch.effort):'From profile'],
      ['Profile', !launch?'Choose model':preferred==='auto'?'From plan':profile?.[1]??'Choose profile'],
    ],
    profile,warning,effortReason,
    omitted:coordinator.omitted?'Crew omitted some coordinator models because the list was too long.':null,
    discovery:failed.length?`Could not refresh models for ${failed.join(', ')}. Showing the last known list.`:
      !s.discovering&&!s.profiles?'Could not check installed profiles. Try Refresh.':null,
    skipped:plan.candidates.filter(p=>p.status==='skipped').map(p=>{
      const login=s.login(p,true);
      const reason=p.reason===PICK?'Account unavailable':choiceReason(catalog.coordinatorReasons?.[p.reason])||choiceReason(p.reason).replace(/-/g,' ');
      return [caption(s,p),s.profileName(p.harness),login===PICK?null:login,reason].filter(Boolean).join(' · ');
    }),
    next:pending||plan.mode==='legacy'||next?null:preferred==='auto'?chooseModel:
      plan.blocked?.code==='claude-account-required'?PICK:'No usable choice. Review the coordinator choices.',
    workers:'Workers',normal,
    scope,
    uses, unused:s.workerChoices.filter(c=>!uses.has(c.key)).map(c=>c.entry),
    columns:['Model','Account','Effort','Floor'],
    groups:groups.map(g=>{
      const profiles=g.list?.profiles??[], effective=order(profiles,facts);
      const hint=g.key==='on-demand' || !profiles.length ? '' :
        !effective.sequence.length?'No usable candidate. Crew stops and asks for help.':
        effective.below?floorHint(s,profiles,effective.sequence):'';
      return {...g,moveTarget:g.key===''?alternate:normal,effort:title(g.list?.effort),hint,effective,
        empty:g.number?'Add a model to keep this rule.':null,
        rows:profiles.map(p=>[p.model??'Agent default',s.login(p),title(p.effort),p.floor==null?'—':`${p.floor}%`])};
    }),
  };
}

function indexCatalog(s) {
  const {catalog}=s.facts;
  s.names=new Map(catalog.accounts.map(a=>[a.accountRef,a.label]));
  s.accounts=catalog.accounts.filter(a=>a.availability==='saved');
  s.modelNames=s.facts.names;
  s.workerChoices=modelChoices(catalog.models,s.modelNames);
  const {coordinator}=s.facts;
  s.coordinatorChoices=modelChoices(coordinator.models,coordinator.names,{allModels:coordinator.separate});
  s.syncProfiles();
}
// A first frame is display data only. Keep neither a live session nor any
// policy, revision, account reference, command payload or edit callback here.
const displays=new Map();
export const clearModelDisplays=()=>{displays.clear();clearLaunchNames();};
const placeholder={heading:'Coordinator',workers:'Workers',
  fields:['Model','Account','Effort','Profile'].map(label=>[label,'—']),unused:[],
  groups:levels.map(([key,label])=>({key,label,effort:'—',rows:[]}))};
function remember(machine,d,names){
  const {heading,workers,fields,profile,columns,unused}=d;
  const displayModel=row=>({harness:row.harness,provider:row.provider,model:row.model,effort:row.effort,
    displayName:names.size?names.get(modelLabel(row).key):undefined});
  const groups=d.groups.map(({key,number,label,collapsedLabel,effort,rows,list,hint,empty})=>({
    key,number,label,collapsedLabel,effort,rows,hint,empty,
    list:list&&{effort:list.effort,profiles:list.profiles.map(displayModel)}
  }));
  displays.delete(machine);
  displays.set(machine,{heading,workers,fields,profile,columns,groups,unused:unused.map(displayModel)});
  if(displays.size>8)displays.delete(displays.keys().next().value);
}
export function modelSession(machine, current, send, installed) {
  const client=modelClient(machine,current,send);
  let discovery=0, inventory=null;
  function accept(facts){
    s.latest=null;s.facts=facts;s.opening??=facts.saved;
    s.base=globalDefaults(facts.saved.policy);s.draft=copy(s.base);s.launch=copy(facts.saved.policy.coordinatorLaunch);
    s.reconcile=false;indexCatalog(s);project(s);
    if(!s.discovering)remember(machine,s.content,s.modelNames);
    s.pending=null;
  }
  async function previewLaunch(changes,expect){
    const preview=()=>client.call('preview',[],{changes});
    const launch=changes.find(c=>c.op==='set-coordinator-launch')?.value;
    if(!launch)return preview();
    // Only prune the submission copy after a refused preview. Crew may still
    // accept a signed-out account, so try removing Auto alone first.
    let saved;
    for(;;){
      try{return await preview();}
      catch(error){
        if(!error.refused)throw error;
        const emptyAuto=launch.preferred==='auto'&&!launch.backups?.length;
        if(!['claude-account-required','unknown-account-ref'].includes(error.code)&&!(emptyAuto&&error.code==='invalid-change'))throw error;
        if(!saved){
          // A combined preview may instead have rejected a worker account.
          const workers=changes.filter(c=>c.op!=='set-coordinator-launch');
          if(workers.length){
            const check=await client.call('preview',[],{changes:workers});
            if(check.revision!==expect)throw failure('stale-revision');
            if(!check.policy||typeof check.changed!=='boolean')throw failure('read');
          }
          if(emptyAuto){error.message=chooseModel;throw error;}
          if(!launch.backups?.length)throw error;
          const catalog=await client.call('catalog');
          if(catalog.revision!==expect)throw failure('stale-revision');
          saved=new Set(catalog.accounts.filter(a=>a.availability==='saved').map(a=>a.accountRef));
          if(launch.preferred.harness==='claude'&&!saved.has(launch.preferred.accountRef))throw error;
        }
        const automatic=row=>row.harness==='claude'&&(!row.accountRef||row.accountRef==='auto');
        const remove=launch.backups.some(automatic)?automatic:row=>row.harness==='claude'&&!saved.has(row.accountRef);
        const kept=launch.backups.filter(row=>!remove(row));
        if(kept.length===launch.backups.length)throw error;
        if(!kept.length&&launch.preferred==='auto'){error.message=chooseModel;throw error;}
        launch.backups=kept;
      }
    }
  }
  async function publish(){
    if(s.writing||s.reconcile||!current()||!s.facts||!s.changes.length||s.invalid)return;
    const expect=s.facts.saved.revision,changes=copy(s.changes);
    const preferred=changes.find(c=>c.op==='set-coordinator-launch')?.value?.preferred;
    const issue=profileIssue(s,preferred);
    if(issue)return issue;
    let sent=false,notice,reloaded;
    s.writing=true;
    try{
      const preview=await previewLaunch(changes,expect);
      if(!current())return;
      if(preview.revision!==expect)throw failure('stale-revision');
      if(!preview.policy||typeof preview.changed!=='boolean')throw failure('read');
      sent=true;
      const result=await client.call('apply',[],{expect,changes});
      if(!current())return;
      if(typeof result.changed!=='boolean')notice='Write outcome unknown. Check the reloaded settings.';
    } catch(e) {
      if(!current())return;
      // Validation can fail against another editor's changes before Preview
      // returns a revision. Compare a passive read before reporting the error.
      if(!sent && e.refused && e.code!=='stale-revision'){
        try{reloaded=await client.call('read');}
        catch{ s.writing=false;return 'Could not check the saved revision. Refresh before trying again.'; }
      }
      if(e.code==='stale-revision' || (reloaded && reloaded.revision!==expect))notice='Crew settings changed elsewhere. Reloaded the current settings. Nothing was overwritten.';
      else if(sent&&(!e.refused||e.code==='verify-storage'))notice='Write outcome unknown. Check the reloaded settings before trying again.';
      else {
        s.writing=false;
        if(e.code==='unsupported-coordinator'&&named(preferred))return profileIssue(s,preferred,e.reason||'Check the profile, login and effort.');
        return e.message;
      }
    } finally {if(!current())s.writing=false;}
    s.reconcile=true;
    try{const facts=await client.load(reloaded);if(current())accept(facts);return notice;}
    catch{throw Error('Settings may have changed. Refresh before editing again.');}
    finally{s.writing=false;}
  }
  const orderKey=`custom.crew.${machine==null?'local':`remote:${machine}`}.modelCardOrder`;
  const pending=displays.get(machine)??placeholder;
  // Placeholders and cached groups are not authoritative for pruning.
  const stored=shared(orderKey);
  let order={full:stored,visible:cardOrder(stored,pending.groups).visible};
  // A staged deletion hides a rule but must not discard its saved position.
  function mergeCards(keys){
    const visible=new Set(order.visible);
    if(keys.length!==visible.size||new Set(keys).size!==visible.size||!keys.every(key=>visible.has(key)))return null;
    let i=0;
    const full=order.full.map(key=>visible.has(key)?keys[i++]:key);
    return numericRules(full)?full:null;
  }
  const s={changes:[],publish,pending,discovering:true,profiles:null,
    syncProfiles(){
      if(!inventory){s.profiles=null;return;}
      const entries=new Map(inventory.entries);
      for(const row of s.facts.coordinator.harnesses)if(row.available===true&&!entries.has(row.harness))
        entries.set(row.harness,row.harness);
      s.profiles=Array.from(entries,([id,label])=>[id,label,inventory.icons.get(id)]);
    },
    async discover(manual){
      const generation=++discovery;s.discovering=true;
      let rows;
      try{rows=await installed?.(machine,manual);}catch{rows=null;}
      if(!current()||generation!==discovery)return;
      inventory=rows;s.discovering=false;
      if(!s.content)return;
      s.syncProfiles();
      // Do not invalidate an open model picker or replace a draft on arrival.
      const content=s.content;project(s);Object.assign(content,s.content);s.content=content;
      if(!s.changes.length)remember(machine,s.content,s.modelNames);
    },
    get cardOrder(){return order.visible;},
    syncCards(groups){order=cardOrder(order.full,groups,s.base.rules);},
    canDropCards:keys=>!!mergeCards(keys),
    reorderCards(keys){
      if(!current()||!s.content||keys.every((key,i)=>order.visible[i]===key))return;
      const full=mergeCards(keys);
      if(!full)return;
      setShared(orderKey,full);order={full,visible:keys};
    },
    discard(){if(!s.writing&&!s.reconcile)accept(s.latest??s.facts);s.latest=null;},
    reset(){s.draft=copy(globalDefaults(s.opening.policy));project(s);},
    account(ref){return s.names.get(ref)??'Account unavailable';},
    login(p,coordinator=false){return p.harness!=='claude'?'Provider login':!p.accountRef||p.accountRef==='auto'?coordinator?PICK:'Auto':s.account(p.accountRef);},
    modelLabel:p=>modelLabel(p,s.modelNames), model:p=>s.modelLabel(p).caption, workerModel, title,
    efforts(harness,coordinator=false,preferred){
      const source=coordinator?s.facts.coordinator:s.facts.catalog;
      const model=coordinator&&named(preferred)?variantFor(s,preferred):null;
      const specific=Array.isArray(model?.efforts)&&model.efforts.length?model.efforts:null;
      return (specific??source.harnesses?.find(h=>h.harness===harness)?.efforts??['auto','low','medium','high','xhigh','max']).map(e=>[e,title(e)]);
    },
    profileName(id){return s.profiles?.find(([key])=>key===id)?.[1]??id;},
    setProfile(id){
      const p=s.launch?.preferred;
      if(named(p)&&p.harness!==id&&s.profiles?.some(([key])=>key===id))stageVariant(s,p,id);
    },
    setLaunch(patch){s.launch=patch?{preferred:'auto',backups:[],effort:'auto',...s.launch,...patch}:null;project(s);},
    addModels(gi,choices){
      const group=s.content.groups[gi], list=copy(group.list??blank());
      const seen=new Set(list.profiles.map(row=>modelLabel(row).key));
      const before=list.profiles.length;
      for(const choice of choices){
        const row=workerModel(choice.entry), key=modelLabel(row).key;
        if(seen.has(key))continue;
        seen.add(key);list.profiles.push(row);
      }
      if(list.profiles.length===before)return;
      group.save(list);project(s);
    },
    acceptModel(coordinator,gi,choice,index){
      const {entry}=choice;
      if(coordinator){
        const current=s.launch?.preferred;
        // Reselecting a model is not consent to change its runner or account,
        // even when that saved binding has disappeared from discovery.
        if(current && current!=='auto' && modelLabel(current).key===modelLabel(entry).key)return;
        const matches=[...new Set(choice.variants.filter(v=>supported(s,v)).map(v=>v.harness))];
        const harness=matches.includes(current?.harness)?current.harness:matches.length===1?matches[0]:null;
        return stageVariant(s,entry,harness);
      }
      const next=workerModel(entry);
      const previous=s.content.groups[gi].list.profiles[index];
      if(modelLabel(previous).key===choice.key)return 'Choose a different model.';
      next.effort=s.efforts(next.harness).some(([value])=>value===previous.effort)?previous.effort:'auto';
      next.floor=previous.floor;
      if(next.harness===models.accountAgent && previous.harness===models.accountAgent &&
        s.accounts.some(a=>a.accountRef===previous.accountRef))next.accountRef=previous.accountRef;
      return s.edit(gi,index,next);
    },
    edit(gi,index,row,pos){
      const group=s.content.groups[gi], list=copy(group.list??blank()), items=list.profiles;
      if(row && items.some((v,i)=>i!==index&&identity(row)===identity(v)))return 'This model and account are already in that list.';
      if(row===null)items.splice(index,1);else if(index<0)items.splice(pos??items.length,0,row);else items[index]=row;
      group.save(list);project(s);
    },
    effort(gi,effort){const g=s.content.groups[gi];g.save({...g.list,effort},true);project(s);},
    move(...args){const error=moveRow(s.content.groups,...args);if(!error)project(s);return error;},
    rule(number,when){
      const {rules}=s.content.scope;
      if(!rules[number-1])return 'Choose an existing rule.';
      if(when===null){if(number!==rules.length)return 'Only the last rule can be removed.';rules.pop();}
      else if(!when.trim() || when.length>4000)return 'Enter a rule description of up to 4000 characters.';
      else rules[number-1].when=when;
      project(s);
    },
    async refresh(manual=false){
      const facts=await client.load(undefined,manual);if(!current())return;
      if(!s.changes.length||s.reconcile){s.latest=null;accept(facts);return;}
      if(s.facts.saved.revision===facts.saved.revision){s.facts=facts;s.latest=null;}
      else {s.latest=facts;return 'Crew settings changed. Discard or apply to check your draft.';}
      indexCatalog(s);project(s);
    }};
  return s;
}

export const models={section:'intelligence',type:'modelLists',label:'Intelligence',title:'Crew Intelligence',
  open:(machine,current,installed)=>modelSession(machine,current,undefined,installed),refresh:'Refresh models',failed:'Could not read Crew settings. Try Refresh.',
  agents:['a1','pi','claude'], accountAgent:'claude'};
