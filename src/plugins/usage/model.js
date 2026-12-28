export const TTL = 600000;
export const REFRESH_INTERVAL = 60000;
export const REFRESH_TIMEOUT = 135000;
export function sidebarUsageVisible(preferences) {
  return preferences?.summary !== false && Array.isArray(preferences?.pins)
    && preferences.pins.some(pin => typeof pin === 'string' && Boolean(pin));
}
export const machineKey = machine => machine == null ? 'local' : `remote:${machine}`;
export const windowKey = (report, window) => JSON.stringify([report, window]);
export function prefs(value) {
  return { enabled:value?.enabled!==false, summary:value?.summary!==false, remaining:value?.remaining!==false, claudeAutomatic:value?.claudeAutomatic!==false,
    automaticReset:value?.automaticReset===true,
    ...resetPreferences(value),
    pins:Array.isArray(value?.pins)?value.pins.filter(x=>typeof x==='string'):[],
    // Card order in the Usage dialog, by provider (claude, codex, copilot); dragged by the user.
    order:Array.isArray(value?.order)?[...new Set(value.order.filter(x=>typeof x==='string'&&x.length<=64))]:[],
    accountOrder:accountOrderPref(value?.accountOrder) };
}
// Tab order in each provider's card, by report ID (the identity pins use); dragged by the user.
export const ACCOUNT_ORDER_LIMITS=Object.freeze({providers:16,provider:64,accounts:64,id:512});
function accountOrderPref(value) {
  if(!value||typeof value!=='object'||Array.isArray(value))return {};
  const L=ACCOUNT_ORDER_LIMITS,out={};
  for(const [provider,ids] of Object.entries(value)) {
    if(Object.keys(out).length>=L.providers)break;
    if(!provider||provider.length>L.provider||!Array.isArray(ids))continue;
    const list=[...new Set(ids.filter(x=>typeof x==='string'&&x&&x.length<=L.id))].slice(0,L.accounts);
    if(list.length)out[provider]=list;
  }
  return out;
}
// A provider's accounts in the saved tab order: known IDs by their saved place,
// the rest after them as reported. Display only; never decides the shown account.
export function orderAccounts(accounts,saved=[]) {
  const rank=e=>{const i=saved.indexOf(e?.id);return i<0?saved.length:i;};
  return (accounts??[]).map((entry,i)=>({entry,i})).sort((a,b)=>rank(a.entry)-rank(b.entry)||a.i-b.i).map(x=>x.entry);
}
// The saved list after a drop: `shown` IDs take the dragged order in the places they
// held, so an absent account stays between its old neighbours; new IDs go last.
export function nextAccountOrder(saved=[],shown=[],moved=[]) {
  const visible=new Set(shown),full=[...saved,...shown.filter(id=>!saved.includes(id))];
  const queue=moved.filter(id=>visible.has(id));
  if(queue.length!==visible.size)return null;
  const next=full.map(id=>visible.has(id)?queue.shift():id);
  return [...new Set(next)].slice(0,ACCOUNT_ORDER_LIMITS.accounts);
}
// Consent identifies a semantic reset, never an expendable grant or an email.
export const resetSelectionKey = (entry,typeId) => JSON.stringify([entry.sourceId,entry.account?.id,entry.account?.organizationId??null,typeId]);
// Only the sorted, distinct coverage lists emitted by the old Claude collector
// identify a Full reset. A label (or an unmapped limit) is never enough.
function resetTypeId(provider,id) {
  if(provider!=='claude'||!/^\[(?:"model:[a-z0-9_-]+",)*"session","weekly"\]$/.test(id))return id;
  return JSON.stringify([...new Set(JSON.parse(id))].sort())===id?'full':id;
}
function resetPreferences(value) {
  const saved=Array.isArray(value?.resetSelections)?[...new Set(value.resetSelections.filter(x=>typeof x==='string'&&x.length<=1024))].slice(0,256):[];
  // Merge the checkbox, not the authority of a saved tick. Keep its exact
  // scopes through preference writes until the user unchecks this account.
  const legacyFullScopes={};
  const selected=saved.map(key=>{
    if(!key.startsWith('["claude",'))return key;
    let parts;try{parts=JSON.parse(key);}catch{return key;}
    const [provider,account,org,id]=parts;
    if(parts.length!==4||typeof account!=='string'||!account||!(org===null||typeof org==='string')||
      typeof id!=='string'||JSON.stringify(parts)!==key||resetTypeId(provider,id)!=='full')return key;
    if(id==='full') {
      if(Object.hasOwn(value.legacyFullScopes??{},key)) {
        const scopes=value.legacyFullScopes[key];
        legacyFullScopes[key]=Array.isArray(scopes)?scopes.slice(0,256):[];
      }
      return key;
    }
    const full=JSON.stringify([provider,account,org,'full']);
    if(!saved.includes(full))(legacyFullScopes[full]??=[]).push(id);
    return full;
  });
  return {resetSelections:[...new Set(selected)],...(Object.keys(legacyFullScopes).length?{legacyFullScopes}:{})};
}
export function selectedResetGrants(type,preferences) {
  if(!preferences.resetSelections.includes(type.key))return [];
  const scopes=preferences.legacyFullScopes?.[type.key];
  return scopes?type.grants.filter(g=>scopes.includes(JSON.stringify(g.covers))):type.grants;
}
export function resetTypes(entry) {
  const groups=entry?.report?.[entry.sourceId==='claude'?'claudeResets':'codexResets']?.groups??[],types=new Map();
  if(!['claude','codex'].includes(entry?.sourceId)||!entry.account?.id)return [];
  for(const grant of groups) {
    if(typeof grant.typeId!=='string')continue;
    const id=resetTypeId(entry.sourceId,grant.typeId);
    const type=types.get(id)??{id,label:grant.name,key:resetSelectionKey(entry,id),grants:[]};
    type.grants.push(...(grant.grants??[grant]));types.set(type.id,type);
  }
  return [...types.values()];
}
// Display only: never rewrite provider facts or the semantic consent key.
export function resetChoiceLabel(name,provider,typeId) {
  if(provider==='claude'&&typeId==='unknown:full reset')return 'Unverified reset';
  const words=typeof name==='string'?name.replace(/_/g,' ').replace(/\s+/g,' ').trim().toLowerCase():'';
  const known={'full reset':'Full reset','limit reset':'Limit reset','fable reset':'Fable reset',
    // The provider's overage-included grants name the Fable weekly limit.
    'overage included reset':'Fable reset','included overage reset':'Fable reset'};
  return Object.hasOwn(known,words)?known[words]:(words?words[0].toUpperCase()+words.slice(1):'Reset');
}
const resetIdentity = entry => JSON.stringify([entry.sourceId,entry.account?.id,entry.account?.organizationId??null]);
const resetList = entry => entry?.report?.[entry.sourceId==='claude'?'claudeResets':'codexResets'];
const knownType = type => typeof type?.id==='string'&&type.id.length>0&&type.id.length<=512&&typeof type.label==='string'&&type.label.length<=200;
function savedResetType(id) {
  if(id==='full')return {id,label:'Full reset'};
  if(id.startsWith('unknown:'))return {id,label:resetChoiceLabel(id.slice(8))};
  try {const covers=JSON.parse(id);if(!Array.isArray(covers)||!covers.length||!covers.every(w=>typeof w==='string'))return null;
    const model=covers.find(w=>w.startsWith('model:'));
    return {id,label:model?resetChoiceLabel(`${model.slice(6)} reset`):covers.includes('weekly')?'Full reset':'Limit reset'};
  }catch{return null;}
}
// Private display memory contains no grants, balances or actionRead authority.
export function resetInventory(reports=[],previous=[],selections=[]) {
  const accounts=new Map();
  for(const entry of [...(Array.isArray(previous)?previous:[]),...(reports??[])]) {
    if(!['claude','codex'].includes(entry?.sourceId)||typeof entry.account?.id!=='string'||!entry.account.id||typeof entry.id!=='string')continue;
    const identity=resetIdentity(entry),old=accounts.get(identity),types=new Map((old?.types??[]).map(t=>[t.id,t]));
    for(const type of [...(Array.isArray(entry.types)?entry.types:[]),...(resetList(entry)?.inventory??[]),...resetTypes(entry)])
      if(knownType(type)) {
        const id=resetTypeId(entry.sourceId,type.id);
        types.set(id,{id,label:id===type.id?type.label:'Full reset'});
      }
    accounts.set(identity,{id:entry.id,sourceId:entry.sourceId,account:{id:entry.account.id,organizationId:entry.account.organizationId??null,
      label:entry.account.email??entry.account.label??old?.account.label??entry.account.id},types:[...types.values()].slice(0,64)});
  }
  for(const key of selections)try {
    const [sourceId,id,organizationId,typeId]=JSON.parse(key);
    if(!['claude','codex'].includes(sourceId)||typeof id!=='string'||!id||!(organizationId===null||typeof organizationId==='string')||typeof typeId!=='string')continue;
    const type=savedResetType(resetTypeId(sourceId,typeId));if(!knownType(type))continue;
    const identity=JSON.stringify([sourceId,id,organizationId]),entry=accounts.get(identity)??{id:identity,sourceId,account:{id,organizationId,label:id},types:[]};
    if(!entry.types.some(t=>t.id===type.id))entry.types=[...entry.types,type].slice(0,64);
    accounts.set(identity,entry);
  }catch{}
  return [...accounts.values()].filter(e=>e.types.length).slice(0,256);
}
export function resetAvailability(entry,typeId,now=Date.now()) {
  if(!reportFresh(entry,now)||entry.resetPending)return undefined;
  const list=resetList(entry);
  if(!list||list.complete===false||!Array.isArray(list.groups))return undefined;
  if(list.available===0)return 0;
  const type=resetTypes(entry).find(t=>t.id===typeId);
  if(!type)return Number.isFinite(list.available)?0:undefined;
  const distinct=new Map();
  for(const grant of type.grants) {
    if(!grant.grantId||!Number.isFinite(grant.left)||grant.left<0)return undefined;
    if(grant.usable!==true||!grant.covers?.length||!(grant.left>0)||
      (grant.endsAt&&!(Date.parse(grant.endsAt)>now))||(grant.cooldownUntil&&!(Date.parse(grant.cooldownUntil)<=now)))continue;
    if(entry.sourceId==='codex'&&!(entry.report.resetCredits?.applicable>0))continue;
    distinct.set(grant.grantId,grant.left);
  }
  return [...distinct.values()].reduce((sum,left)=>sum+left,0);
}
export function resetChoiceGroups(reports,inventory=[],selections=[],now=Date.now()) {
  const known=resetInventory(reports,inventory,selections);
  return ['claude','codex'].map(provider=>({id:provider,label:provider==='claude'?'Claude':'Codex',groups:known.filter(e=>e.sourceId===provider).map(entry=>({
    id:entry.id,label:entry.account.label,options:entry.types.map(type=>{
      const available=resetAvailability((reports??[]).find(e=>resetIdentity(e)===resetIdentity(entry)),type.id,now);
      return {key:resetSelectionKey(entry,type.id),label:resetChoiceLabel(type.label,provider,type.id),...(available===undefined?{}:{trailing:`${available} available`})};}),
  }))}));
}
export function resetWindows(entry) {
  return (entry?.report?.windows??[]).map(w=>({id:w.id,remaining:percentage(w,true),end:Number.isFinite(Date.parse(w.resetsAt))?Date.parse(w.resetsAt):null}));
}
export function automaticCandidate(entry,preferences,now=Date.now()) {
  if(!preferences?.automaticReset||!preferences.enabled||entry?.report?.status!=='available'||entry.resetPending||resetList(entry)?.complete===false)return null;
  if(entry.sourceId==='codex'&&!(entry.report.resetCredits?.applicable>0))return null;
  const windows=resetWindows(entry),candidates=[];
  for(const type of resetTypes(entry)) {
    for(const grant of selectedResetGrants(type,preferences)) {
      if(grant.usable!==true||!(grant.left>0)||!grant.grantId||!grant.covers?.length||
        (grant.endsAt&&!(Date.parse(grant.endsAt)>now))||(grant.cooldownUntil&&!(Date.parse(grant.cooldownUntil)<=now)))continue;
      if(!windows.some(w=>grant.covers.includes(w.id)&&typeof w.remaining==='number'&&w.remaining>=0&&w.remaining<=1&&(w.end===null||w.end>now)))continue;
      candidates.push({type,grant});
    }
  }
  // Keep the pre-migration coverage tie-break ahead of grant ID, even when
  // several differently scoped grants now share the same Settings key.
  const scope=({type,grant})=>entry.sourceId==='claude'&&type.id==='full'?JSON.stringify(grant.covers):type.id;
  return candidates.sort((a,b)=>a.grant.covers.length-b.grant.covers.length||
    (Date.parse(a.grant.endsAt)||Infinity)-(Date.parse(b.grant.endsAt)||Infinity)||scope(a).localeCompare(scope(b))||a.grant.grantId.localeCompare(b.grant.grantId))[0]??null;
}
// A card's place in the user's order: one per provider, so Claude keeps its
// spot whichever saved account the card shows.
export const orderKey = entry => String(entry?.sourceId ?? entry?.id ?? '');
// Stable: known providers in the saved order, the rest after them as reported.
export function orderReports(reports, order=[]) {
  const rank=key=>{const i=order.indexOf(key);return i<0?order.length:i;};
  return (reports??[]).map((entry,i)=>({entry,i})).sort((a,b)=>rank(orderKey(a.entry))-rank(orderKey(b.entry))||a.i-b.i).map(x=>x.entry);
}
// Moves `source` onto `target`'s place among the shown keys; null when nothing moves.
export function percentage(window, remaining) {
  const direct=remaining?window.remainingPct:window.usedPct;
  if(typeof direct==='number'&&Number.isFinite(direct)) return direct;
  const other=remaining?window.usedPct:window.remainingPct;
  return typeof other==='number'&&Number.isFinite(other)?100-other:null;
}
// A refusal that refreshing cannot fix: the card names it instead of offering Refresh.
const BLOCKED={oauth_not_allowed_for_organization:'Anthropic does not allow OAuth sign-in for this account’s organization, so its usage cannot be read.'};
export function providerBlock(report) {
  return report?.status==='unavailable'&&report.problem?.kind==='rejected'?BLOCKED[report.problem.code]??null:null;
}
// A Claude login no refresh can renew (its refresh token was refused, or it has
// none left): the card offers a browser sign-in instead of Refresh.
export function loginRequired(entry) {
  const report=entry?.report,p=report?.status==='unavailable'?report.problem:null;
  if(entry?.sourceId!=='claude'||!p||providerBlock(report))return false;
  return (p.kind==='refresh_failed'&&['rejected','missing'].includes(p.reason))||(p.kind==='rejected'&&Boolean(p.refreshAttempted))||p.kind==='expired';
}
export function problem(report) {
  if(providerBlock(report))return providerBlock(report);
  if(report?.status==='error') {
    const retry=report.retryAt>Date.now()?resetInfo(report.retryAt):null;
    return retry?`Usage requests are rate limited. Next check after ${retry.at.split(' at ').pop()}.`:report.error || 'Usage request failed.';
  }
  const p=report?.problem;
  if(p?.kind==='refresh_failed') return ['rejected','missing'].includes(p.reason)?'Claude login could not be renewed. Sign in again with the CLI on this machine.':p.reason==='unsupported'?'This Claude login store cannot be renewed automatically. Refresh its login with the CLI.':'Claude login refresh could not finish safely. Try again later.';
  if(p?.kind==='rejected'&&p.refreshAttempted) return 'Claude quota access was rejected after refreshing its login. Sign in again with the CLI on this machine.';
  if(p?.kind==='expired') return `Login expired. ${p.refreshedBy ? `Run ${p.refreshedBy} to refresh it.` : 'Sign in again in the agent CLI.'}`;
  if(p?.kind==='rejected') return `Login rejected${p.status?` (${p.status})`:''}. ${p.refreshedBy?`Run ${p.refreshedBy} to refresh it.`:'Sign in again in the agent CLI.'}`;
  return p?.detail || 'Usage is unavailable for this account.';
}
export function togglePin(preferences,key,on) {
  return on?[...new Set([...preferences.pins,key])]:preferences.pins.filter(pin=>pin!==key);
}
export function reportFresh(entry, now=Date.now()) {
  const at=Number.isFinite(entry?.checkedAt)?entry.checkedAt:Date.parse(entry?.fetchedAt);
  return entry?.report?.status==='available'&&!entry.resetPending&&Number.isFinite(at)&&at<=now&&now-at<TTL;
}
// Dialog presentation keeps good numbers through the next timer tick and an
// active refresh, but exposes failures/hangs. Sidebar history is display-only.
export function reportDisplayable(entry, data={}, now=Date.now()) {
  const at=Number.isFinite(entry?.checkedAt)?entry.checkedAt:Date.parse(entry?.fetchedAt);
  if(data.error||entry?.resetPending||entry?.report?.status!=='available'||!Number.isFinite(at)||at>now)return false;
  if(data.loading)return Number.isFinite(data.started)&&data.started<=now&&now-data.started<REFRESH_TIMEOUT;
  return now-at<=TTL+REFRESH_INTERVAL;
}
// Copilot token periods: per machine, three read-only workers (mod/tokens.cjs,
// tokens-infinitary.cjs, tokens-sessions.cjs) report per-tool sums with an
// attributed login; the card and pins show the account's total over machines.
// Periods are local calendar days and both longer ones include today.
export const TOKEN_PERIODS=[{id:'today',label:'Today',days:0},{id:'7d',label:'Last 7 days',days:6},{id:'30d',label:'Last 30 days',days:29}];
export const TOKEN_WORKERS=[{id:'cli',file:'tokens.cjs',label:'Copilot CLI',timeout:30000},{id:'infinitary',file:'tokens-infinitary.cjs',label:'Infinitary',timeout:30000},
  {id:'sessions',file:'tokens-sessions.cjs',label:'a1 and pi',timeout:45000}];
const TOKEN_TOOLS={'copilot-cli':'Copilot CLI',infinitary:'Infinitary',a1:'a1',pi:'pi'};
export const tokenWindowId=id=>`tokens:${id}`;
export const isTokenWindow=window=>typeof window?.id==='string'&&window.id.startsWith('tokens:');
export function tokenPeriodStarts(now=Date.now()) {
  return TOKEN_PERIODS.map(({id,days})=>{const date=new Date(now);date.setHours(0,0,0,0);date.setDate(date.getDate()-days);return {id,start:date.toISOString()};});
}
// GitHub logins are case-insensitive; failed quota reads carry only account.id.
export const tokenLogin=entry=>{const value=entry?.account?.login??entry?.account?.id;return typeof value==='string'&&value?value.toLowerCase():null;};
export function compactTokens(value) {
  if(!Number.isFinite(value)||value<0)return null;
  if(value<1000)return String(Math.round(value));
  const units=['K','M','B','T'];
  for(let i=0;i<units.length;i++) {
    const scaled=value/1000**(i+1),shown=scaled<100?Math.round(scaled*10)/10:Math.round(scaled);
    if(shown<1000||i===units.length-1)return `${String(shown).replace(/\.0$/,'')}${units[i]}`;
  }
}
// Grouped by hand: the mod runtime's toLocaleString does not group digits.
export const exactTokens=value=>Number.isFinite(value)?String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g,','):null;
// An incomplete total is a lower bound: shown with a plus, never as a plain number.
export const shownTokens=(tokens,incomplete)=>{const value=compactTokens(tokens);return value===null?null:`${value}${incomplete?'+':''}`;};
const COUNTS=['calls','input','output','cacheRead','cacheWrite'];
const countsValid=p=>COUNTS.every(name=>Number.isSafeInteger(p?.[name])&&p[name]>=0);
// Copilot use this month as the quota report shows it: AI credits used, or premium requests used.
function creditsUsed(entry) {
  const report=entry?.report?.status==='available'?entry.report:entry?.lastSuccessful?.report;
  const credits=(report?.balances??[]).find(b=>b?.id==='ai_credits_used')?.used;
  if(Number.isFinite(credits)&&credits>0)return {credits};
  const premium=(report?.windows??[]).find(w=>w?.id==='monthly:premium_interactions')?.usedPct;
  return Number.isFinite(premium)&&premium>0?{premium}:null;
}
// The account's token rows over every machine's reads; null when none apply.
// reads: [{label, online, workers:{[worker id]: {at, parts}}}], one per machine.
export function tokenView(entry,reads,now=Date.now()) {
  const login=tokenLogin(entry);
  if(entry?.sourceId!=='copilot'||!login)return null;
  const starts=new Map(tokenPeriodStarts(now).map(p=>[p.id,p.start]));
  const rows=TOKEN_PERIODS.map(period=>({...period,windowId:tokenWindowId(period.id),sum:{tokens:0,calls:0},counted:0,stale:false}));
  const incomplete=[],missing=[],offline=[],failed=[],others=new Set(),unattributed=[],used=new Set();
  let own=0;
  for(const machine of Array.isArray(reads)?reads:[]) {
    const workers=machine?.workers&&typeof machine.workers==='object'?machine.workers:{},label=String(machine?.label??'A computer');
    const failure=w=>typeof workers[w.id]?.failed?.reason==='string'?workers[w.id].failed.reason:null;
    const known=TOKEN_WORKERS.filter(w=>workers[w.id]&&Array.isArray(workers[w.id].parts)),tried=TOKEN_WORKERS.filter(w=>known.includes(w)||failure(w));
    if(!tried.length){if(machine?.online)missing.push(label);continue;}
    if(!machine.online&&known.length)offline.push({label,at:Math.min(...known.map(w=>Number(workers[w.id].at)||0))});
    for(const worker of TOKEN_WORKERS) {
      const read=workers[worker.id];
      // A reader that failed keeps its last good read; with none, it is left out with the reason.
      if(!read||!Array.isArray(read.parts)){incomplete.push({machine:label,tool:worker.label,reason:failure(worker)??'Not read yet.'});continue;}
      if(machine.online&&failure(worker))failed.push({machine:label,tool:worker.label,reason:failure(worker),at:Number(read.at)||0});
      for(const part of read.parts) {
        const tool=TOKEN_TOOLS[part?.tool]??'A Copilot tool',mine=typeof part?.login==='string'&&part.login.toLowerCase()===login;
        if(!mine) {
          if(typeof part?.login==='string'&&part.login)others.add(part.login);
          else unattributed.push({machine:label,tool,reason:typeof part?.reason==='string'?part.reason:'These calls cannot be tied to one account.'});
          continue;
        }
        own++;used.add(label);
        if(part.status!=='available'){incomplete.push({machine:label,tool,reason:typeof part.reason==='string'?part.reason:'Not readable right now.'});continue;}
        for(const row of rows) {
          const read=(Array.isArray(part.periods)?part.periods:[]).find(p=>p?.id===row.id);
          if(read?.start!==starts.get(row.id)||!countsValid(read)){row.stale=true;continue;}
          row.sum.tokens+=read.input+read.output;row.sum.calls+=read.calls;row.counted++;
        }
      }
    }
  }
  const credits=creditsUsed(entry),gaps=incomplete.length>0||missing.length>0;
  const view={login,rows:[],incomplete,missing,offline,failed,unattributed,others:[...others],credits,machines:[...used]};
  const unknownRows=()=>rows.map(({sum,counted,...row})=>({...row,value:null,stale:false,incomplete:false}));
  if(!own) {
    if(credits)return {...view,state:'unknown',reason:'credits',rows:unknownRows()};
    if(unattributed.length||others.size)return {...view,state:'unattributed',reason:unattributed[0]?.reason??null,rows:[]};
    if(gaps)return {...view,state:'unknown',reason:'unread',rows:unknownRows()};
    return null; // No Copilot tool on any machine: no rows.
  }
  view.rows=rows.map(({sum,counted,stale,...row})=>{
    if(!counted)return {...row,value:null,stale,incomplete:false};
    const partial=gaps||stale;
    // A partial total of zero says nothing: Unknown, not 0.
    if(partial&&sum.tokens===0)return {...row,value:null,stale:false,incomplete:true};
    return {...row,value:{...sum,incomplete:partial},stale:false,incomplete:partial};
  });
  const longest=rows.at(-1);
  if(credits&&!gaps&&longest.counted&&longest.sum.calls===0)return {...view,state:'unknown',reason:'credits',rows:unknownRows()};
  return {...view,state:'available',reason:null};
}
// A source's reason, cut to a few words for the card's one status line.
const BRIEF=[[/indexed|indexing/i,'still being read'],[/environment/i,'a GitHub token is set'],[/another GitHub host/i,'another GitHub host'],[/SQLite/i,'no built-in SQLite'],
  [/not saved any usage/i,'no usage saved'],[/cannot read|format/i,'a format this version cannot read'],[/not read yet/i,'not read yet'],[/could not be read|not readable/i,'could not be read'],
  [/tie|login/i,'no single login']];
const brief=reason=>{const text=String(reason??'').replace(/\.$/,''),hit=BRIEF.find(([test])=>test.test(text));return hit?hit[1]:text.length>40?`${text.slice(0,39)}…`:text||'left out';};
// The card's one status line, only when the total is incomplete, aged or Unknown:
// the first cause, then how many more. Null when the rows are complete and current.
export function tokenStatus(view,now=Date.now()) {
  if(!view)return null;
  const age=at=>{const info=fetchedInfo(at,now);return info?info.relative:'earlier';};
  const causes=[...(view.incomplete??[]).map(g=>`${g.machine} · ${g.tool}: ${brief(g.reason)}`),...(view.missing??[]).map(name=>`${name} not read yet`),
    ...(view.offline??[]).map(m=>`${m.label} offline, last read ${age(m.at)}`),...(view.failed??[]).map(f=>`${f.machine} · ${f.tool} failed, last read ${age(f.at)}`)];
  const incomplete=Boolean(view.incomplete?.length||view.missing?.length||view.rows?.some(r=>r.incomplete));
  if(view.state==='unknown'&&view.reason==='credits')
    causes.unshift(view.credits?.credits!=null?`${exactTokens(view.credits.credits)} AI credits used, no local record`:'Premium requests used, no local record');
  if(!causes.length&&incomplete)causes.push('Not every source read since midnight');
  if(!causes.length)return null;
  return {text:causes[0]+(causes.length>1?` +${causes.length-1} more`:''),incomplete:incomplete||view.state==='unknown'&&view.reason==='unread'};
}
// Hover of one value: the exact total on one line; none for Unknown (the status line says why).
export function tokenValueTip(row) {
  const value=row?.value;
  return value?`${value.incomplete?'At least ':''}${exactTokens(value.tokens)} tokens`:null;
}
// The value as shown on the card, with its period start; whether it is still
// current is decided on display (tokenCurrent), so history never outlives its period.
function tokenWindow(entry,reads,windowId) {
  const period=TOKEN_PERIODS.find(p=>tokenWindowId(p.id)===windowId),view=period?tokenView(entry,reads):null;
  const row=view?.state==='available'?view.rows.find(r=>r.windowId===windowId):null,start=tokenPeriodStarts().find(p=>p.id===period?.id)?.start;
  return row?.value&&start?{id:windowId,label:period.label,login:view.login,start,tokens:row.value.tokens,...(row.value.incomplete?{incomplete:true}:{})}:null;
}
// Minimal private display facts: no live report, credentials, reset grants or
// actionRead provenance. Only selected pins survive, even after empty inventory.
function summaryFact(key,entry,window) {
  const token=isTokenWindow(window)&&Number.isFinite(window.tokens)&&typeof window.start==='string'&&typeof window.login==='string';
  if(typeof entry?.id!=='string'||typeof window?.id!=='string'||key!==windowKey(entry.id,window.id)||
    (!token&&percentage(window,true)===null&&percentage(window,false)===null))return null;
  const strings=(value,names)=>Object.fromEntries(names.filter(name=>typeof value?.[name]==='string').map(name=>[name,value[name]]));
  return {key,entry:{...strings(entry,['id','sourceId','sourceLabel']),
    ...(entry.account?{account:strings(entry.account,['id','organizationId','email','label','login'])}:{})},
    window:token?{...strings(window,['id','label','shortLabel','start','login']),tokens:window.tokens,...(window.incomplete===true?{incomplete:true}:{})}
      :{...strings(window,['id','label','shortLabel']),...Object.fromEntries(['usedPct','remainingPct'].filter(name=>Number.isFinite(window[name])).map(name=>[name,window[name]]))}};
}
// A retained token value is shown only inside its own period and account.
export function tokenCurrent(window,entry,now=Date.now()) {
  if(!isTokenWindow(window)||!Number.isFinite(window.tokens))return false;
  const start=tokenPeriodStarts(now).find(p=>tokenWindowId(p.id)===window.id)?.start;
  return start===window.start&&(!entry||tokenLogin(entry)===window.login);
}
function sameSummaryAccount(a,b) {
  return !(a.sourceId&&b.sourceId&&a.sourceId!==b.sourceId)&&
    !(a.account?.id&&b.account?.id&&(a.account.id!==b.account.id||(a.account.organizationId??null)!==(b.account.organizationId??null)));
}
export function summaryHistory(reports=[],pins=[],previous=[],tokenReads=null) {
  const entries=new Map((Array.isArray(reports)?reports:[]).filter(e=>typeof e?.id==='string').map(e=>[e.id,e]));
  const saved=new Map((Array.isArray(previous)?previous:[]).map(f=>summaryFact(f?.key,f?.entry,f?.window)).filter(Boolean).map(f=>[f.key,f]));
  return [...new Set(pins.filter(Boolean))].flatMap(key=>{
    let id,period;try{[id,period]=JSON.parse(key);}catch{return [];}
    const entry=entries.get(id);
    let old=saved.get(key);
    // Existing unambiguous legacy pin migration may change a report's ID.
    if(!old&&entry?.previousId&&[...entries.values()].filter(e=>e.previousId===entry.previousId).length===1) {
      const prior=saved.get(windowKey(entry.previousId,period));
      if(prior&&sameSummaryAccount(prior.entry,entry))old=summaryFact(key,entry,prior.window);
    }
    if(old&&entry&&!sameSummaryAccount(old.entry,entry))old=null;
    if(isTokenWindow({id:period})) {
      if(old&&entry&&old.window.login!==tokenLogin(entry))old=null;
      // While the card has token rows, the pin shows exactly the card's state: a row
      // without a value (Unknown, not read since midnight) never falls back to an older value.
      if(entry&&tokenView(entry,tokenReads))return [summaryFact(key,entry,tokenWindow(entry,tokenReads,period))].filter(Boolean);
      return [old].filter(Boolean);
    }
    const find=report=>report?.status==='available'&&Array.isArray(report.windows)
      ?summaryFact(key,entry,report.windows.find(w=>w?.id===period)):null;
    // A previous failure snapshot may be older than already-retained display
    // history. Only an available numeric window replaces that history.
    const fact=find(entry?.report)||old||find(entry?.lastSuccessful?.report);
    return fact?[fact]:[];
  });
}
export function summaryWindows(reports, preferences, now=Date.now(), data={}) {
  const choices=new Map(summaryHistory(reports,preferences.pins,data.summaryHistory,data.tokenReads).map(f=>[f.key,f]));
  const pins=[...new Set(preferences.pins.filter(Boolean))].map(key=>{
    const choice=choices.get(key);
    if(choice)return {...choice,available:isTokenWindow(choice.window)
      ?tokenCurrent(choice.window,(reports??[]).find(entry=>entry.id===choice.entry.id),now)
      :percentage(choice.window,preferences.remaining)!==null};
    let id;try{[id]=JSON.parse(key);}catch{}
    return {key,id,entry:(reports??[]).find(entry=>entry.id===id),window:null,available:false};
  });
  // The sidebar reads like the Usage dialog: providers in card order, then each
  // provider's accounts in tab order, then the card's rows (its quota windows as
  // listed, then Copilot token periods). Pin order only breaks remaining ties.
  const order=preferences.order??[],accounts=preferences.accountOrder??{},all=reports??[];
  const pinIds=pins.map(choice=>choice.entry?.id??choice.id??'');
  const rank=choice=>{
    const entry=choice.entry,id=entry?.id??choice.id??'',provider=entry?orderKey(entry):String(id).split(':')[0];
    let period;try{period=JSON.parse(choice.key)?.[1];}catch{}
    const p=order.indexOf(provider),saved=accounts[provider]??[],a=saved.indexOf(id);
    const peers=all.filter(e=>orderKey(e)===provider),r=peers.findIndex(e=>e.id===id);
    // An unsaved, unreported account keeps its pins together, in first-pin order.
    // Unsaved providers come after the saved ones as their cards do (report order).
    const first=all.findIndex(e=>orderKey(e)===provider),place=p>=0?p:order.length+(first>=0?first:all.length+pinIds.indexOf(id));
    return [place,a>=0?a:saved.length+(r>=0?r:peers.length+pinIds.indexOf(id)),rowRank(all.find(e=>e.id===id),period)];
  };
  const ranked=pins.map((choice,i)=>({choice,i,rank:rank(choice)}));
  return ranked.sort((a,b)=>a.rank[0]-b.rank[0]||a.rank[1]-b.rank[1]||a.rank[2]-b.rank[2]||a.i-b.i).map(({choice:{id,...rest}})=>rest);
}
// A row's place in its card. With no known report (an absent account) quota windows
// take the fixed order Session, Weekly, then the rest; token periods come last.
const FIXED_ROWS=['session','weekly'];
function rowRank(entry,period) {
  const token=TOKEN_PERIODS.findIndex(p=>tokenWindowId(p.id)===period);
  if(token>=0)return 10000+token;
  const windows=(entry?.report?.status==='available'?entry.report.windows:entry?.lastSuccessful?.report?.windows)??null;
  const known=Array.isArray(windows)?windows:[],i=known.findIndex(w=>w?.id===period);
  if(i>=0)return i;
  // Rows the card does not list follow the ones it does, in the fixed order.
  const fixed=FIXED_ROWS.indexOf(period);
  return known.length+(fixed>=0?fixed:FIXED_ROWS.length);
}
export function summaryWindow(reports, preferences) {
  return summaryWindows(reports,preferences).find(choice=>choice.available)??null;
}
export function resetInfo(value, now=Date.now()) {
  const dateOnly=typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value),parts=dateOnly?value.split('-').map(Number):null;
  const date=parts?new Date(parts[0],parts[1]-1,parts[2]):new Date(value),difference=date.getTime()-now;
  if(!value||!Number.isFinite(date.getTime())||(parts&&(date.getFullYear()!==parts[0]||date.getMonth()!==parts[1]-1||date.getDate()!==parts[2])))return null;
  const mins=Math.max(0,Math.ceil(difference/60000)),days=Math.floor(mins/1440),hours=Math.floor(mins%1440/60);
  const duration=days?`${days}d ${hours}h`:hours?`${hours}h ${mins%60}m`:`${mins}m`;
  const weekday=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][date.getDay()];
  const month=['January','February','March','April','May','June','July','August','September','October','November','December'][date.getMonth()];
  const hour=date.getHours(),time=`${hour%12||12}:${String(date.getMinutes()).padStart(2,'0')}${hour<12?'AM':'PM'}`;
  if(dateOnly) {
    // A billing date is not a supplied midnight timestamp. Do not invent a time.
    const today=new Date(now),count=Math.max(0,Math.round((Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())-Date.UTC(today.getFullYear(),today.getMonth(),today.getDate()))/86400000));
    return {relative:count?`Resets in ${count}d`:'Resets today',at:`${weekday.slice(0,3)}, ${month.slice(0,3)} ${date.getDate()}`,full:`${weekday}, ${month} ${date.getDate()}, ${date.getFullYear()}`};
  }
  return {relative:`Resets in ${duration}`,at:`${weekday.slice(0,3)} at ${time}`,full:`${weekday}, ${month} ${date.getDate()}, ${date.getFullYear()} at ${time}`};
}
// When the last good numbers were fetched, in the same shape as resetInfo:
// "2h 24m ago" · "Today at 7:31AM" (Yesterday, a weekday within a week, else a date).
export function fetchedInfo(value, now=Date.now()) {
  const date=new Date(value),difference=now-date.getTime();
  if(!value||!Number.isFinite(date.getTime()))return null;
  const mins=Math.max(0,Math.floor(difference/60000)),days=Math.floor(mins/1440),hours=Math.floor(mins%1440/60);
  const duration=mins<1?'just now':`${days?`${days}d ${hours}h`:hours?`${hours}h ${mins%60}m`:`${mins}m`} ago`;
  const weekday=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][date.getDay()];
  const month=['January','February','March','April','May','June','July','August','September','October','November','December'][date.getMonth()];
  const hour=date.getHours(),time=`${hour%12||12}:${String(date.getMinutes()).padStart(2,'0')}${hour<12?'AM':'PM'}`;
  const today=new Date(now),back=Math.round((Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())-Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()))/86400000);
  const day=back<=0?'Today':back===1?'Yesterday':back<7?weekday.slice(0,3):`${month.slice(0,3)} ${date.getDate()}`;
  return {relative:duration,at:`${day} at ${time}`,full:`${weekday}, ${month} ${date.getDate()}, ${date.getFullYear()} at ${time}`};
}
export function resetLabel(value, now=Date.now()) {
  const reset=resetInfo(value,now);return reset?`${reset.relative} · ${reset.at}`:'';
}
