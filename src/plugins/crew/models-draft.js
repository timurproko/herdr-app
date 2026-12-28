// Only explicit rows participate in the diff. Empty override lists, inherited
// lists and the selection order shown by quota hints are not interchangeable.
export const copy = value => JSON.parse(JSON.stringify(value));
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
export const scopeKey = ({coordinatorRef, project, role}) => JSON.stringify([coordinatorRef,project,role]);
export const identity = p => JSON.stringify([p.harness,p.provider??null,p.model,p.accountRef??null]);
export const blank = () => ({effort:'auto',profiles:[]});
export const workerModel = ({harness,provider,model}) => ({harness,model:harness==='claude'||!provider?model:`${provider}/${model}`,effort:'auto',floor:null,accountRef:null});
export const launchModel = ({harness,provider,model}) => ({harness,model,...(harness==='claude'?{accountRef:null}:{provider})});
export const actions = (base, draft, oldLaunch, launch) => {
  const changes = [];
  if (!same(oldLaunch,launch)) changes.push({op:'set-coordinator-launch',value:launch});
  for(const [key,scope] of base) {
    const {coordinatorRef,project,role}=scope.at;
    if(coordinatorRef && !project && !role && !draft.has(key)) changes.push({op:'remove-coordinator',accountRef:coordinatorRef});
  }
  for(const key of new Set([...draft.keys(),...base.keys()])) {
    const old = base.get(key), next = draft.get(key), at = (next??old).at;
    const {coordinatorRef,project,role}=at;
    if(coordinatorRef && !draft.has(scopeKey({coordinatorRef}))) continue;
    const created = coordinatorRef && !project && !role && !old;
    if(created) changes.push({op:'create-coordinator',accountRef:coordinatorRef,default:next.lists['']});
    for(const level of new Set([...Object.keys(old?.lists??{}),...Object.keys(next?.lists??{})])) {
      const list=next?.lists[level]??null;
      if((!level && created) || same(old?.lists[level]??null,list)) continue;
      changes.push({op:'set-list',scope:{...at,...(level?{level}:{})},list});
    }
    const rules=next?.rules??[], prior=old?.rules??[];
    for(let n=prior.length;n>rules.length;n--) changes.push({op:'set-rule',coordinatorRef,number:n,rule:null});
    rules.forEach((r,i)=>{
      const rule={};
      for(const field of ['when','why','use']) if(!same(r[field],prior[i]?.[field])) rule[field]=r[field];
      if(Object.keys(rule).length) changes.push({op:'set-rule',coordinatorRef,number:i+1,rule});
    });
  }
  return changes;
};

export function inherited(scopes,at,level) {
  const {coordinatorRef,project,role}=at;
  for(const target of [at,{coordinatorRef,project},{coordinatorRef,role},{coordinatorRef}]) {
    const list=scopes.get(scopeKey(target))?.lists[level];
    if(list?.profiles.length) return list;
  }
  return level && level!=='on-demand' ? inherited(scopes,at,'') : null;
}

// A move is validated before either source or destination is changed.
export function moveRow(groups,from,index,to,slot,duplicate=false) {
  const a=groups[from]?.list?.profiles, b=groups[to]?.list?.profiles??[], p=a?.[index];
  if(!p||!groups[to]||slot<0||slot>b.length) return 'Choose a destination.';
  if((duplicate || a!==b) && b.some(q=>identity(p)===identity(q))) return 'This model and account are already in that list.';
  if(!duplicate) { a.splice(index,1); if(a===b && slot>index) slot--; }
  b.splice(slot,0,copy(p));
  if(a!==b) groups[from].save({...groups[from].list,profiles:a});
  groups[to].save({...groups[to].list,profiles:b,effort:groups[to].list?.effort??'auto'});
}

export function evidence(catalog,now) {
  const facts = new Map();
  for(const q of catalog.quota) {
    const age=now-Date.parse(q.observedAt);
    if(!(age>=-5000 && age<=120000) || (q.harness==='claude' ? !q.accountRef : q.accountRef!=null)) continue;
    facts.set(identity({...workerModel(q),accountRef:q.accountRef}),q);
  }
  return facts;
}
export function order(profiles,facts,manual) {
  const first=[], last=[];
  const states=profiles.map((p,i)=>{
    const fact=facts.get(identity(p));
    if(['exhausted','signed-out','unavailable'].includes(fact?.status)) return {text:({'signed-out':'Signed out',exhausted:'Exhausted',unavailable:'Unavailable'})[fact.status],bad:true};
    const known=fact?.status==='ok' && fact.remaining>0, low=known && p.floor!=null && fact.remaining<p.floor;
    (low?last:first).push(i);
    return {text:known?`${low?'Low · ':''}${fact.remaining}%`:'Unknown',low,known};
  });
  const sequence=[...first,...last];
  if(!manual && sequence.length) states[sequence[0]].next=true;
  return {states,sequence,below:!!last.length};
}
