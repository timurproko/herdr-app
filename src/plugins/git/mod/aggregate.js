// Explicit task context, never a fake Git working directory. The panel's bounded
// state/check safety reads share this queue, including settled/enrolled open rows.
import { exec, run, spaces } from './host.js';
import { pluginPullContext, pluginEvent, sidebarPanelEnabled } from './plugins.js';
import * as pluginRuntime from './plugins.js';
import { location } from './location.js';
import { Publication, PresentationMemory } from './presentations.js';
import { pullFailure, repositoryFailure, readTargetPulls, finalPull, retimePull, quietRead, retryRead, clearReadWake, actionableRead, READ_RECHECK_INTERVAL, readOutage, PullFactsOrder, gitReads } from './pulls.js';
export function taskPullLink(url) {
  const match=/^https:\/\/github\.com\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)\/pull\/([1-9]\d*)\/?$/.exec(url??'');
  const number=Number(match?.[2]);
  return match && !match[1].split('/').some(part=>part==='.' || part==='..') && Number.isSafeInteger(number) ? {repo:match[1].toLowerCase(),number,key:`${match[1].toLowerCase()}#${number}`,repositoryName:match[1],url:`https://github.com/${match[1]}/pull/${number}`} : null;
}
// Presentation only: exact verified live task membership, never child names or
// folder probes. Preserve baseline order for multi-repository/unmatched children.
export function repositorySpaceOrder(repositories,context,entries,all) {
  const children=new Set((context?.children??(context?.child?[{child:context.child}]:[])).map(c=>c.child)),members=new Map();
  for(const entry of entries)for(const target of entry.link.targets)
    if(!target.historical && target.terminal && children.has(target.space)) {
      const repos=members.get(target.space)??new Set();repos.add(entry.link.repo);members.set(target.space,repos);
    }
  const ranks=new Map();
  for(const space of all)if((space.machine??null)===(context?.machine??null) && children.has(space.id)) {
    const repos=members.get(space.id);if(repos?.size!==1)continue;
    const repo=[...repos][0];if(!ranks.has(repo))ranks.set(repo,ranks.size);
  }
  return [...repositories].sort((a,b)=>(ranks.get(a)??Number.MAX_SAFE_INTEGER)-(ranks.get(b)??Number.MAX_SAFE_INTEGER));
}
const HISTORY_MS = 24 * 60 * 60 * 1000;
const MISSING_LIVE_MS = 5 * 60 * 1000;
// Module-session facts, not coordinator entries or portable preferences. Keep log
// deduplication even when a live miss expires or a later read finds the PR.
const missingPulls = new Map(), loggedMissingPulls = new Set();
function missingTaskPull(result, number) {
  if(pullFailure(result).kind!=='notfound')return false;
  const text=String(result.stderr??'');
  // Repository resolution and arbitrary "not found" text are not PR absence.
  return new RegExp(`Could not resolve to a PullRequest with the number of ${number}\\b`, 'i').test(text)
    || (/\bHTTP 404\b/i.test(text) && !/could not resolve to a Repository/i.test(text));
}
function liveLink(link) {return link.targets.some(t=>!t.historical && typeof t.terminal==='string' && t.terminal);}
function rememberMissing(entry) {
  missingPulls.set(entry.link.key,Date.now());
  entry.pr=null;entry.error=null;entry.deferred=null;entry.failureRetryAt=null;entry.missing=true;entry.completedAt=NaN;entry.dirty=false;
  if(!loggedMissingPulls.has(entry.link.key)) {
    loggedMissingPulls.add(entry.link.key);
    try {console.log(`[custom-changes] task PR not found: ${entry.link.repo} #${entry.link.number}`);}catch {}
  }
}

// Stable identity of a stale (waiting) coordinator context, else null.
const waitingIdentity=context=>context?.stale?JSON.stringify([context.machine??null,context.parent??null]):null;
const paintContexts=new WeakMap();
export class AggregatePulls {
  // Cold scopes admit bounded first reads before saved folds. Failures keep
  // bootstrap admission for their normal retry; successful facts end it once.
  constructor({shown,onUpdate,view=()=>undefined,presentationEpoch=()=>0,presentationAlive=()=>true,readToken=()=>0}) {this.view=view;this.bootstrap=true;this.bootstrapRepositories=new Set();this.readToken=(repo,sync)=>{const boot=this.bootstrap&&(this.published===null||this.bootstrapRepositories.has(repo));if(boot&&!sync)return 0;const token=readToken(repo,sync);return boot?0:token;};this.frozen=new Map();this.shown=shown;this.onUpdate=onUpdate;this.presentationEpoch=presentationEpoch;this.presentationAlive=presentationAlive;this.presentations=new PresentationMemory();this.publication=new Publication();this.entries=new Map();this.pending=new Map();this.diagnostics=new Map();this.serial=0;this.factOrder=new PullFactsOrder();}
  currentContext({presentation = false,space,snapshot} = {}) {
    const token=snapshot?.pullToken;
    if(token && !pluginRuntime.activePullTopology?.(token))return null;
    const source=location(token?snapshot:undefined),enabled=sidebarPanelEnabled('changes');
    if(space===undefined)space=source.space;
    const context=enabled ? (token?pluginRuntime.pluginPaintPullContext(space,{presentation,token}):pluginPullContext(space,{presentation})) : null;
    return this.contextForSource(source,space,context,enabled,presentation);
  }
  contextForSource(source,space,context,enabled,presentation) {
    const held=source.git;
    if(held) {
      if(source.space!==space || held.mode==='folder')return null;
      const identity=held.mode==='tasks' ? held.identity : null;
      const matches=identity && context?.kind==='tasks' && Object.keys(identity).every(key=>(context[key]??null)===identity[key]);
      if(!matches) {
        if(!presentation || !enabled)return null;
        // Preserve only the held overview's unavailable/last-good presentation.
        // A replacement at the same parent never grants its scope or inventory.
        const retained=identity && this.context?.scope===identity.scope ? this.context : identity;
        return {...retained,kind:'tasks',parent:source.space,scope:identity?.scope??JSON.stringify(['held-unavailable',source.space,source.terminal]),stale:true,loading:false,links:[]};
      }
    }
    return !presentation && context?.stale ? null : context;
  }
  // A logical deadline, independent of native task completion and finally.
  // It owns no execution capacity and grants no provider/read authority.
  get blockedLoading() {return !(this.bootstrap&&this.published===null) && ![...this.entries.values()].some(entry=>entry.pr) && [...this.entries.values()].some(entry=>this.unresolved(entry)&&!this.readable(entry)&&!entry.error?.message&&entry.deferred?.kind!=='rate');}
  readProgress(token,cx) {
    if(token.retired)return;
    token.progressAt=Date.now();this.syncLoading(cx);
  }
  get loadingFailed() {return [...this.entries.values()].some(entry=>(entry.error?.inventory&&this.unresolved(entry)) || entry.checksFailure&&(!entry.pr||this.view?.()===undefined||(this.view()==='open'?['open','draft']:['closed','merged']).includes(entry.pr.state)));}
  retireSafety(cx,tokens,failed=true) {
    const request=this.fallbackBusy;
    if(request&&tokens.has(request)){request.retired=true;this.fallbackBusy=false;request.retire?.(cx,failed);gitReads(exec).retireObsolete();}
  }
  dropPending(key) {
    const token=this.pending.get(key);this.pending.delete(key);
    if(token&&![...this.pending.values()].includes(token)){token.retired=true;token.task?.cancel?.();}
  }
  clearPending() {
    const tokens=new Set(this.pending.values());this.pending.clear();
    for(const token of tokens){token.retired=true;token.task?.cancel?.();}
  }
  clearLoadingWake(){this.loadingWake?.task?.cancel?.();this.loadingWake=null;}
  pause({retainFacts=false}={}) {
    this.retireSafety(undefined,new Set([this.fallbackBusy]),false);this.clearLoadingWake();this.loadingEpisode=null;
    clearReadWake(this);this.clearPending();this.hint?.task?.cancel?.();this.hint=null;
    // Account probes belong to retired reads, not to the confirmed PR facts.
    this.diagnostics.clear();
    if(retainFacts)this.resumeDemand();else this.invalidate();
    gitReads(exec).retireObsolete();
  }
  resumeDemand(repository=null){for(const entry of this.entries.values())if((!repository||entry.link.repo===repository.toLowerCase())&&!finalPull(entry.pr))entry.dirty=true;}
  hasNoticeRepository(scope,repo) {
    const context=this.currentContext();
    return Boolean(context&&context.scope===scope&&!context.stale&&this.taskLinks(context).repositories.has(repo));
  }
  hintProvider(cx,space=location(undefined,{spaceOnly:true}).space) {
    if(this.hint&&!this.hint.task?.is_done?.()){this.hint.space=space;return;}
    const hint=this.hint={space};hint.task=cx.spawn(async view=>{
      await Promise.resolve();if(this.hint!==hint)return;this.hint=null;
      if(this.shown()&&location(undefined,{spaceOnly:true}).space===hint.space)pluginEvent('workspace.context.refresh',{cx:view,space:hint.space,retainInventory:true});
    });
  }
  syncLoading(cx,snapshot) {
    if(!this.context || !this.shown(snapshot)){this.retireSafety(cx,new Set([this.fallbackBusy]),false);this.clearLoadingWake();this.loadingEpisode=null;return;}
    // A waiting (stale) coordinator keeps one bounded episode per machine and
    // parent: its provisional scope id can churn with owner/pane candidates or
    // provider generations, and restarting on each churn left Loading forever.
    const waiting=waitingIdentity(this.context);
    const key=JSON.stringify([waiting??this.context.scope,waiting?null:this.presentationGeneration,this.view?.()]);
    let episode=this.loadingEpisode;
    if(episode?.key!==key){episode=this.loadingEpisode={key,at:Date.now(),progress:this.progressRevision??0};this.loadingNotice=null;this.clearLoadingWake();}
    if(episode.progress!==(this.progressRevision??0)){episode.progress=this.progressRevision??0;episode.at=Date.now();}
    const unresolved=this.blockedLoading;
    const cold=Boolean(unresolved || !this.hasPresentation&&(this.context.stale||this.waiting));
    if(!this.context.stale&&!this.waiting&&!this.publicationPending&&!unresolved&&!this.loadingFailed)this.loadingNotice=null;
    const flights=[...new Set(this.pending.values()),...(this.fallbackBusy?[this.fallbackBusy]:[])];
    for(const token of flights)token.startedAt??=Date.now();
    // Accepted stages extend this flight, not the failed retry episode. A
    // healthy list/target/detail sequence may legitimately exceed one minute.
    const progressAt=Math.max(episode.at,...flights.map(token=>token.progressAt??episode.at));
    const due=Math.min(...flights.map(token=>(token.progressAt??token.startedAt)+60000),cold&&!episode.expired?progressAt+60000:Infinity);
    if(!Number.isFinite(due)){this.clearLoadingWake();return;}
    if(this.loadingWake?.key===key&&this.loadingWake.due<=due&&this.loadingWake.due>Date.now())return;
    this.clearLoadingWake();const wake=this.loadingWake={key,due};
    wake.task=cx.timer?.after(Math.max(1,due-Date.now()),view=>{
      if(this.loadingWake!==wake || this.loadingEpisode!==episode || !this.shown())return;
      this.loadingWake=null;
      // A replacement context that has not rendered cannot inherit this expiry.
      const current=this.currentContext({presentation:true});
      const waitingNow=waitingIdentity(current);
      if(waitingNow ? waitingNow!==waitingIdentity(this.context)
        : current?.scope!==this.context?.scope || (current.presentationGeneration??0)!==(this.context.presentationGeneration??0))return;
      const unresolved=this.blockedLoading;
      const flights=[...new Set(this.pending.values()),...(this.fallbackBusy?[this.fallbackBusy]:[])];
      const progressAt=Math.max(episode.at,...flights.map(token=>token.progressAt??episode.at));
      const coldExpired=(unresolved || !this.hasPresentation&&(this.context.stale||this.waiting))&&!episode.expired&&progressAt+60000<=Date.now();
      const stalled=flights.filter(token=>(token.progressAt??token.startedAt)+60000<=Date.now());
      if(coldExpired||stalled.length){
        episode.expired=true;this.loadingNotice='Pull request read interrupted; refresh to retry';
        this.interruptLoading(view,coldExpired,new Set(stalled));
        gitReads(exec).finishManual(this.manualRead,false);this.manualRead=null;
        gitReads(exec).retireObsolete();this.rememberCounts();
      }
      this.syncLoading(view);view.notify();
    });
  }
  interruptLoading(cx,cold,tokens) {
    for(const [key,entry]of this.entries)if(cold&&this.unresolved(entry)||tokens.has(this.pending.get(key))){
      this.dropPending(key);
      entry.dirty=false;entry.error={kind:'read',inventory:this.unresolved(entry),message:'Pull request read interrupted; refresh to retry'};
      entry.failureRetryAt=Math.max(Date.now(),entry.deferred?.retryAt??Date.now()+READ_RECHECK_INTERVAL);
      retryRead(this,cx,{quiet:true,retryAt:entry.failureRetryAt},next=>this.pump(next));
    }
    this.retireSafety(cx,tokens);
  }
  sync(cx,snapshot) {
    const shown=this.shown(snapshot),enabled=snapshot?.panelEnabled??sidebarPanelEnabled('changes');
    const context=snapshot?.pullToken?(this.frameContext(snapshot)??this.frameContext(snapshot,true)):this.currentContext({presentation:true}), previous=this.context;
    const generation=JSON.stringify([this.presentationEpoch(snapshot),context?.presentationGeneration??this.providerGeneration??0]);
    if(this.presentationGeneration!==undefined && generation!==this.presentationGeneration){this.presentations.clear();}
    for(const [scope,saved]of this.presentations)if(!saved.repository && !this.presentationAlive(saved,snapshot))this.presentations.delete(scope);
    const compatible=this.presentationGeneration===generation;
    this.presentationGeneration=generation;if(context)this.providerGeneration=context.presentationGeneration??0;
    if(context?.scope!==previous?.scope || !compatible) {
      this.retireSafety(cx,new Set([this.fallbackBusy]),false);
      if(previous && compatible && enabled && (context || location(snapshot).space!==previous.parent))this.rememberPresentation();
      else if(previous && !context)this.presentations.delete(previous.scope);
      this.contextSince=Date.now();clearReadWake(this);this.manualRead=null;this.serial++;this.factOrder.reset();this.entries.clear();this.frozen.clear();this.clearPending();this.diagnostics.clear();this.lastCounts=null;this.returning=false;this.published=null;this.bootstrap=true;this.bootstrapRepositories.clear();this.fallbackBusy=false;gitReads(exec).retireObsolete();
      if(context && !context.stale && context.parent)for(const [scope,saved]of this.presentations)if(scope!==context.scope && saved.parent===context.parent && saved.machine===context.machine)this.presentations.delete(scope);
      const saved=context && this.presentations.get(context.scope);
      if(saved){this.bootstrap=saved.bootstrap??!saved.published;this.returning=true;this.entries=new Map(saved.entries.map(([key,e])=>[key,{...e,link:{...e.link},dirty:true}]));this.bootstrapRepositories=new Set([...this.entries.values()].filter(e=>this.unresolved(e)).map(e=>e.link.repo));this.lastCounts=saved.lastCounts;this.frozen=new Map(saved.frozen??[]);this.published=saved.published?new Map(saved.published):null;this.presentations.delete(context.scope);}
    }
    if(!enabled)this.presentations.clear();
    this.context=context?{...context}:null;
    if(!context) return false;
    if(context.stale) {
      if(!previous?.stale) {this.serial++;this.factOrder.reset();this.pause({retainFacts:true});}
      // Retain only already-loaded same-home rows. Empty stale links are not
      // an authoritative deletion, nor permission to read or navigate.
      return true;
    }
    // Freeze the published section before authoritative membership changes.
    // Retained presentation never grants actions to removed live entries.
    const disclosureChanged=this.reconcileDisclosure();
    const {links}=this.taskLinks(context),published=this.published;
    let changed=!published||!this.frozen.size&&published.size!==links.size;
    for(const key of this.entries.keys())if(!links.has(key)){this.entries.delete(key);this.dropPending(key);changed=true;}
    const tab=this.view(),selectedStates=tab==='open'?['open','draft']:tab==='closed'?['closed','merged']:null;
    for(const [key,link]of links) {
      let entry=this.entries.get(key);
      if(this.frozen.has(link.repo))changed ||= entry?.link!==link;
      if(entry)entry.link=link;else{entry={link,dirty:true,pr:null,error:null};this.entries.set(key,entry);}
      const missingAt=missingPulls.get(key);
      if(entry.pr&&(!selectedStates||selectedStates.includes(entry.pr.state)))entry.pr=retimePull(entry.pr);
      if(missingAt!==undefined) {
        entry.pr=null;entry.error=null;entry.missing=true;
        // Use the existing shown-panel lifecycle, never a new retry timer.
        if(liveLink(link) && Date.now()-missingAt>=MISSING_LIVE_MS && !this.pending.has(key))entry.dirty=true;
      }
      if(!changed&&!this.frozen.has(link.repo)) {
        const prior=published.get(key);
        changed=!prior||prior.link.targets!==link.targets||prior.pr!==entry.pr||!Object.is(prior.completedAt,entry.completedAt)||prior.missing!==entry.missing||
          prior.error!==entry.error||prior.checksFailure!==entry.checksFailure||prior.deferred!==entry.deferred||prior.checksDeferred!==entry.checksDeferred;
      }
    }
    const newDisclosure=this.reconcileDisclosure(this.linkIndex.repositories);
    if(changed||disclosureChanged||newDisclosure)this.rememberCounts(true);
    if(!shown) {this.serial++;this.factOrder.reset();this.pause();}
    else this.pump(cx,snapshot,context,true);
    return true;
  }
  taskLinks(context) {
    const prepared=context.historicalByPull&&context.links.length===context.liveLinks.length+context.historyLinks.length+context.reportedLinks.length;
    const revision=prepared?context.linkRevision:undefined,scope=context.scope;
    if(revision!==undefined&&this.linkIndex?.revision===revision&&this.linkIndex.scope===scope)return this.linkIndex;
    const links=new Map(),repositories=new Set();
    const add=source=>{
      const link=taskPullLink(source.url);if(!link)return;
      repositories.add(link.repo);
      const existing=links.get(link.key),target={terminal:source.terminal,task:source.task,historical:source.historical===true,...(typeof source.space==='string'?{space:source.space}:{})};
      if(existing&&!prepared)existing.targets.push(target);
      else links.set(link.key,{...existing??link,targets:[...existing?.targets??[],target]});
    };
    if(prepared) {
      for(const source of context.liveLinks)add(source);
      for(const [key,history]of context.historicalByPull) {
        const live=links.get(key);
        links.set(key,live?{...live,targets:[...live.targets,...history.targets]}:history);
      }
      for(const repo of context.historicalRepositories)repositories.add(repo);
      for(const source of context.reportedLinks)add(source);
    } else for(const source of context.links)add(source);
    this.linkIndex={revision,scope,links,repositories};return this.linkIndex;
  }
  rememberPresentation() {
    if(!this.context || !this.entries.size && this.published===null)return;
    this.rememberCounts();
    const entries=[...this.entries].map(([key,e])=>[key,{...e,link:{...e.link},dirty:true}]);
    this.presentations.delete(this.context.scope);
    this.presentations.set(this.context.scope,{scope:this.context.scope,bootstrap:this.bootstrap,providerGeneration:this.context.presentationGeneration??0,entries,frozen:[...this.frozen],published:this.published?[...this.published]:null,lastCounts:this.lastCounts?new Map(this.lastCounts):null,parent:this.context.parent,machine:this.context.machine});
  }
  stop() {this.linkIndex=null;this.pause({retainFacts:true});this.loadingNotice=null;this.presentations.clear();this.published=null;this.returning=false;this.lastCounts=null;this.fallbackBusy=false;this.serial++;this.factOrder.reset();this.context=null;this.entries.clear();this.frozen.clear();this.diagnostics.clear();}
  readable(entry) {return this.readToken(entry.link.repo)!==null;}
  get deferredUnknown() {return [...this.entries.values()].some(e=>this.unresolved(e) && !this.readable(e));}
  reconcileDisclosure(repositories) {
    if(this.bootstrap&&this.published===null&&!this.frozen.size)return false;
    repositories??=new Set([...this.entries.values()].map(e=>e.link.repo));
    const closing=new Set(),opening=new Set();
    for(const repo of new Set([...this.frozen.keys(),...repositories])) {
      if(this.readToken(repo)===null) {
        if(!this.frozen.has(repo)){closing.add(repo);this.frozen.set(repo,new Map());}
      } else if(this.frozen.delete(repo))opening.add(repo);
    }
    if(closing.size)for(const [key,e]of this.published??this.entries)if(closing.has(e.link.repo) && this.eligible(e))
      this.frozen.get(e.link.repo).set(key,{...e,link:{...e.link}});
    // A dispatched folded read may outlive its demand. Retire its logical
    // lease now: it must not keep expanded publication or safety globally busy.
    // The facade still owns native capacity until the dispatched work settles.
    for(const key of this.pending.keys()) {
      const entry=this.entries.get(key);
      if(!entry || !this.readable(entry))this.dropPending(key);
    }
    if(this.fallbackBusy?.repository && this.readToken(this.fallbackBusy.repository)===null)this.retireSafety(undefined,new Set([this.fallbackBusy]),false);
    if(opening.size)for(const entry of this.entries.values())if(opening.has(entry.link.repo))entry.dirty=true;
    // Same bounds as retained repository identities and PR presentation memory.
    for(const [repo,rows]of this.frozen)if(!rows.size && !repositories.has(repo))this.frozen.delete(repo);
    while(this.frozen.size>256 || [...this.frozen.values()].reduce((sum,rows)=>sum+rows.size,0)>4096)this.frozen.delete(this.frozen.keys().next().value);
    return closing.size>0||opening.size>0;
  }
  get dirty() {return [...this.entries.values()].some(e=>e.dirty && this.readable(e));}
  get busy() {return this.pending.size>0 || Boolean(this.fallbackBusy);}
  unresolved(entry) {return !entry.pr && !entry.missing;}
  get countsLoading() {return [...this.entries.values()].some(e=>this.unresolved(e)) || Boolean(this.context?.stale && !this.entries.size);}
  loading(repository) {return [...this.entries.values()].some(e=>e.link.repo===repository && this.readable(e) && this.unresolved(e) && !e.error?.message);}
  // A return reconciliation is live work unless every retained entry is deliberately deferred.
  get returningLive() {return Boolean(this.returning) && (!this.entries.size || [...this.entries.values()].some(e=>this.readable(e)));}
  get returningPending() {return Boolean(this.returning) && (this.pending.size>0 || this.publicationDirty || this.waitingEntries());}
  waitingEntries() {
    for(const entry of this.entries.values())if(this.unresolved(entry)&&!entry.error?.message&&entry.deferred?.kind!=='rate'&&this.readable(entry))return true;
    return false;
  }
  get waiting() {return this.returningPending || this.waitingEntries();}
  get published() {return this.publication.value;}
  set published(value) {this.publication.value=value;}
  get publicationDirty() {return [...this.entries.values()].some(e=>e.dirty&&this.readable(e)&&!(e.deferred?.kind==='rate'&&e.deferred.retryAt>Date.now()));}
  get publicationPending() {return Boolean(this.context?.stale || this.returningPending || this.busy || this.publicationDirty);}
  get hasPresentation() {return this.published!==null || !this.publicationPending && !this.waiting;}
  get updating() {return Boolean(this.context?.stale || this.busy || (!this.readWake || this.readWake.due<=Date.now()) && (this.returningLive || this.dirty));}
  // Pure projection: a cold partial read cannot become warm on re-entry.
  presentationEntries() {return this.publicationPending||this.waiting?this.published??new Map():this.sectionEntries();}
  presentationRows(state) {
    const now=Date.now(),states=state==='open'?['open','draft']:['closed','merged'],rows=[];
    const entries=this.mode!=='all'&&!this.frozen.size&&!this.publicationPending&&!this.waiting?this.entries:this.presentationEntries();
    for(const [key,entry]of entries) {
      if(!states.includes(entry.pr?.state))continue;
      const frozen=this.frozen.get(entry.link.repo)?.has(key) && this.readToken(entry.link.repo)===null;
      const current=frozen?entry:this.entries.get(key);
      if(current&&!current.missing&&(frozen||this.eligible(entry,now,current.link)))rows.push(entry.pr);
    }
    return rows;
  }
  eligible(entry, now = Date.now(), link=entry.link) {
    if(!entry.pr)return false;
    if(['open','draft'].includes(entry.pr.state) || liveLink(link))return true;
    const age=now-entry.completedAt;
    return Number.isFinite(age) && age>=0 && age<HISTORY_MS;
  }
  rows(state) {const now=Date.now();return [...this.sectionEntries().values()].flatMap(e=>(this.frozen.get(e.link.repo)?.has(e.link.key) || this.eligible(e,now)) && (state==='open'?['open','draft']:['closed','merged']).includes(e.pr.state)?[e.pr]:[]);}
  sectionEntries() {
    if(!this.frozen.size)return new Map(this.entries);
    const entries=new Map();
    for(const [key,entry]of this.entries)if(!this.frozen.has(entry.link.repo))entries.set(key,entry);
    for(const section of this.frozen.values())for(const [key,entry]of section)entries.set(key,entry);
    return entries;
  }
  noticeCandidates(state) {
    const now=Date.now(),failed=new Map(),states=state==='open'?['open','draft']:['closed','merged'];
    let outage;
    for(const entry of this.entries.values()) {
      const {link,pr,deferred,checksDeferred}=entry,error=entry.error??entry.checksFailure;
      if(!error?.message && !deferred && !checksDeferred)continue;
      const row=pr?this.eligible(entry,now)&&states.includes(pr.state):state==='closed'||liveLink(link);
      // Interrupted inventory is applicable before the PR's tab is known.
      if(error?.message&&(row||!pr&&error.inventory)) {
        const values=failed.get(link.repo)??[];values.push(entry.error?entry:{...entry,error});failed.set(link.repo,values);
      }
      if(!outage&&(row||!pr&&deferred?.kind==='rate')&&this.readable(entry)) {
        for(const detail of [deferred,checksDeferred])if(detail) {
          const text=detail.kind==='rate'?'Could not read pull requests: GitHub rate limit exceeded':readOutage({...detail,since:Math.max(detail.since,this.contextSince??0)});
          if(text){outage={repository:link.repo,text};break;}
        }
      }
    }
    if(outage)failed.set(outage.repository,failed.get(outage.repository)??[]);
    return {failed,outage};
  }
  noticeRepositories(state,candidates) {return candidates.failed.keys();}
  readNotice(repository, state, candidates=this.noticeCandidates(state)) {
    const failed=candidates.failed.get(repository);
    if(!failed?.length)return candidates.outage?.repository===repository?candidates.outage.text:null;
    const missing=failed.filter(e=>e.error.kind==='notfound'),other=failed.filter(e=>e.error.kind!=='notfound');
    const missingMessage=missing.length?`${repository} ${[...new Set(missing.map(e=>`#${e.link.number}`))].join(', ')} not found`:null;
    const messages=[...new Set([missingMessage,...other.map(e=>e.error.message)].filter(Boolean))];
    const categories={cli:'GitHub CLI unavailable',transient:'local command failed or timed out',auth:'GitHub sign-in required',repository:'repository unavailable',access:'GitHub account access',rate:'GitHub rate limit',response:'GitHub response error',unreachable:'GitHub connection failed',read:'PR read failed'};
    let message=messages.length===1 ? messages[0] : `Could not read some pull requests (${[...new Set([missingMessage,...other.map(e=>e.error.repository ? e.error.message : categories[e.error.kind])].filter(Boolean))].join('; ')}); refresh to retry`;
    const refused=failed.filter(e=>['access','auth'].includes(e.error.kind)).map(e=>`#${e.link.number}`);
    if(refused.length)message+=` · PR ${[...new Set(refused)].join(', ')}`;
    return failed.every(e=>!e.pr && e.link.targets.every(t=>t.historical)) ? `Task PR history: ${message}` : message;
  }
  repositories(snapshot) {
    const now=Date.now();
    const found=new Set();let hasPlacement=false;
    for(const entry of this.entries.values()) {
      if(!entry.missing&&(!entry.pr||this.eligible(entry,now)))found.add(entry.link.repo);
      hasPlacement ||= entry.link.targets.some(t=>t.space);
    }
    for(const [repo,entries] of this.frozen)for(const entry of entries.values())if(!entry.missing){found.add(repo);break;}
    const repositories=[...found].sort();
    return hasPlacement?repositorySpaceOrder(repositories,this.context,this.entries.values(),snapshot?.groups??spaces()):repositories;
  }
  rememberCounts(reconciled=false) {
    if(!this.publicationPending && !this.waiting) {
      const published=this.sectionEntries();
      for(const [key,entry]of published)published.set(key,{...entry,link:{...entry.link}});
      this.publication.commit(published);
      const bootstrapping=this.bootstrap;
      if(bootstrapping)this.bootstrapRepositories=new Set([...this.entries.values()].filter(e=>this.unresolved(e)).map(e=>e.link.repo));
      if(!this.countsLoading){this.lastCounts=new Map(this.published);this.bootstrap=false;}
      if(bootstrapping||!reconciled)this.reconcileDisclosure();
    }
  }
  counts() {
    if(!this.countsLoading)return {open:this.presentationRows('open').length,closed:this.presentationRows('closed').length};
    if(!this.lastCounts)return {open:null,closed:null};
    const now=Date.now(),counts={open:0,closed:0};
    for(const [key,prior]of this.lastCounts) {
      const frozen=this.frozen.get(prior.link.repo)?.get(key),current=frozen??this.entries.get(key);
      if(current && !current.missing && (frozen || this.eligible({...prior,link:current.link},now)))counts[['open','draft'].includes(prior.pr.state)?'open':'closed']++;
    }
    return counts;
  }
  invalidate(repository=null) {this.rememberCounts();this.diagnostics.clear();this.resumeDemand(repository);}
  refresh(cx) {
    pluginEvent('workspace.context.refresh',{cx,space:location().space,force:true,retainInventory:true});
    gitReads(exec).finishManual(this.manualRead,false);
    const revision=this.readRevision=(this.readRevision??0)+1,scope=this.context?.scope;
    const manual=gitReads(exec).beginManual({on:this.context?.machine},()=>this.manualRead===manual && this.readRevision===revision
      && this.context?.scope===scope && !this.context?.stale && this.shown());
    this.manualRead=manual;clearReadWake(this);this.invalidate();this.pump(cx);
  }
  pump(cx,snapshot,latest,reconciled=false) {
    // A native deadline can abandon JS finally. Retire completed task leases
    // and schedule the existing guarded recheck. Leaving dirty=false without
    // a deadline stranded warm rows (and their old Retrying deferral) forever.
    let retired=false;
    for(const [key,token]of this.pending)if(token.task?.is_done?.()) {
      token.retired=true;retired=true;this.pending.delete(key);const entry=this.entries.get(key);
      if(entry){entry.dirty=false;entry.deferred=null;entry.error={kind:'read',inventory:this.unresolved(entry),message:'Pull request read interrupted; refresh to retry'};entry.failureRetryAt=Date.now()+READ_RECHECK_INTERVAL;}
    }
    // Only domain/subscriber leases retire. Native execution reservations stay
    // owned by the facade until dispatched work settles or its lease expires.
    if(retired){gitReads(exec).finishManual(this.manualRead,false);this.manualRead=null;gitReads(exec).retireObsolete();}
    if(!reconciled)this.reconcileDisclosure();
    if(this.manualRead && !gitReads(exec).manualCurrent(this.manualRead)){gitReads(exec).finishManual(this.manualRead,false);this.manualRead=null;}
    if(this.fallbackBusy)return;
    // sync may pass the fresh provider result from this same call stack;
    // display values cannot admit reads. Dispatch and publication recheck live.
    if(!this.context || this.context.stale || !this.shown(snapshot)) {gitReads(exec).finishManual(this.manualRead,false);this.manualRead=null;return;}
    latest??=this.currentContext();
    if(!latest || latest.scope!==this.context.scope || latest.stale || latest.displayOnly) {gitReads(exec).finishManual(this.manualRead,false);this.manualRead=null;return;}
    let deferred,changed=retired||!reconciled;
    for(const entry of this.entries.values()) {
      if(entry.failureRetryAt!=null && entry.pr && !this.eligible(entry)){entry.failureRetryAt=null;continue;}
      if(entry.failureRetryAt==null && !(entry.dirty && entry.deferred?.retryAt>Date.now()))continue;
      if(!this.readable(entry))continue;
      if(entry.failureRetryAt!=null && entry.failureRetryAt<=Date.now()){entry.failureRetryAt=null;entry.dirty=true;}
      const retryAt=entry.dirty?entry.deferred?.retryAt:entry.failureRetryAt;
      if(retryAt>Date.now() && (!deferred || retryAt<deferred.retryAt))deferred={quiet:true,retryAt};
    }
    if(deferred)retryRead(this,cx,deferred,next=>this.pump(next));
    const context=this.context,scope=context.scope,serial=this.serial,revision=this.readRevision,epoch=this.presentationEpoch(),providerGeneration=context.presentationGeneration??0,manual=this.manualRead,groups=new Map();
    const manualActive=Boolean(manual&&gitReads(exec).manualCurrent(manual));
    for(const [key,entry]of this.entries) {
      if(!entry.dirty||!this.readable(entry)||this.pending.has(key))continue;
      if(entry.deferred?.retryAt>Date.now() && !manualActive)continue;
      const missingAt=missingPulls.get(key);
      if(missingAt!==undefined && (!liveLink(entry.link) || Date.now()-missingAt<MISSING_LIVE_MS)) {
        changed ||= !entry.missing||Boolean(entry.pr||entry.error);
        entry.pr=null;entry.error=null;entry.missing=true;entry.dirty=false;continue;
      }
      const group=groups.get(entry.link.repo)??[];group.push(entry);groups.set(entry.link.repo,group);
    }
    for(const [repository,entries]of groups) {
      if([...this.pending.keys()].some(key=>this.entries.get(key)?.link.repo===repository))continue;
      if(new Set(this.pending.values()).size>=3)return;
      const batch=entries.slice(0,20),token={startedAt:Date.now()},read=this.factOrder.begin(),admission=this.readToken(repository,true);
      if(admission===null)continue;
      const startsWork=!this.busy;
      for(const entry of batch) {entry.dirty=false;this.pending.set(entry.link.key,token);}
      const live=()=>!token.retired && this.serial===serial && this.readRevision===revision && this.shown() && this.presentationEpoch()===epoch && admission!==null && this.readToken(repository,true)===admission;
      const liveContext=()=>{
        if(!live())return null;
        const latest=this.currentContext();
        return latest?.scope===scope && (latest.presentationGeneration??0)===providerGeneration?latest:null;
      };
      const current=()=>Boolean(liveContext());
      const admitted=(entry,latest)=>latest && this.pending.get(entry.link.key)===token && this.entries.get(entry.link.key)===entry
        && latest.links.some(l=>taskPullLink(l.url)?.key===entry.link.key);
      const member=entry=>admitted(entry,liveContext());
      token.task=cx.spawn(async view=>{
        let updated=false,feedbackChanged=false,previousNotice;
        const failed=async(entry,error)=>{
          if(!member(entry))return;
          feedbackChanged=true;
          gitReads(exec).finishManual(manual,false);
          if(quietRead(error)) {entry.deferred=error;entry.dirty=true;retryRead(this,view,error,next=>this.pump(next));return;}
          if(missingTaskPull(error,entry.link.number)) {
            const published=this.factOrder.publish(read,entry.link.key,()=>null);
            if(published.accepted){rememberMissing(entry);this.progressRevision=(this.progressRevision??0)+1;}else entry.dirty=true;
          } else {
            const failure=await repositoryFailure(exec,error,repository,{on:context.machine,current:()=>member(entry)},this.diagnostics);
            if(member(entry)) {
              missingPulls.delete(entry.link.key);entry.missing=false;entry.deferred=null;entry.error=failure;
              entry.failureRetryAt=actionableRead(failure)?Date.now()+READ_RECHECK_INTERVAL:null;
              if(entry.failureRetryAt!=null)retryRead(this,view,{quiet:true,retryAt:entry.failureRetryAt},next=>this.pump(next));
            }
          }
        };
        try {
          await Promise.resolve();if(!current())return;
          if(startsWork)view.notify(); // One busy transition, not one per repository.
          const results=await readTargetPulls(exec,batch.map(e=>e.link.number),repository,{on:context.machine,timeout:30000,current,manual,fresh:Boolean(manual?.fresh),onProgress:()=>{if(current())this.readProgress(token,view);}});
          // One fresh verification admits this synchronous commit, not one
          // complete native/Crew rebind per alias. No success below yields;
          // any error path that awaits must acquire fresh membership again.
          let membership=liveContext();
          for(const entry of batch) {
            if(!admitted(entry,membership))continue;
            const result=results.get(entry.link.number);if(result.error) {await failed(entry,result.error);membership=liveContext();continue;}
            const value=result.row,key=entry.link.key;
            const published=this.factOrder.publish(read,key,()=>({...value,key,repo:repository}));
            if(!published.accepted) {entry.dirty=true;continue;}
            if(previousNotice===undefined && (entry.error||entry.deferred||entry.checksFailure||entry.checksDeferred))
              previousNotice=this.readNotice(repository,this.view?.()??'open');
            missingPulls.delete(key);entry.missing=false;entry.pr=published.value;
            const completedAt=Date.parse(value.mergedAt??value.closedAt??'');
            entry.completedAt=completedAt<=Date.now()?completedAt:NaN;entry.error=null;entry.deferred=null;entry.checksFailure=null;entry.checksDeferred=null;entry.failureRetryAt=null;updated=true;this.progressRevision=(this.progressRevision??0)+1;
          }
        }catch(error){for(const entry of batch)await failed(entry,error);}
        finally {
          const owned=batch.filter(entry=>this.pending.get(entry.link.key)===token),wasBusy=this.busy;
          const stillCurrent=owned.length>0&&live();
          for(const entry of owned) {
            if(!stillCurrent && this.entries.get(entry.link.key)===entry)entry.dirty=true;
            this.pending.delete(entry.link.key);
          }
          if(this.serial===serial && this.shown())this.pump(view);
          if(!this.pending.size && !this.dirty) {this.diagnostics.clear();gitReads(exec).finishManual(this.manualRead);this.manualRead=null;this.returning=false;}
          this.rememberCounts();this.syncLoading(view);
          // Warm rows are published as a snapshot; settling a prefix with no
          // visible feedback change does not require repainting that old list.
          const noticeChanged=previousNotice && previousNotice!==this.readNotice(repository,this.view?.()??'open');
          if(wasBusy!==this.busy || feedbackChanged || noticeChanged || updated&&!this.publicationPending)view.notify();
        }
        if(updated && this.onUpdate && current())this.onUpdate(view);
      });
    }
    if(!this.pending.size && !this.dirty){gitReads(exec).finishManual(this.manualRead);this.manualRead=null;changed ||= this.returning;this.returning=false;}
    if(changed)this.rememberCounts(reconciled);
    this.syncLoading(cx,snapshot);
  }
  // A render may reuse display facts, never action or read authority.
  frameContext(snapshot,presentation=false) {
    if(!snapshot)return this.currentContext({presentation});
    if(snapshot.pullToken) {
      if(!pluginRuntime.activePullTopology?.(snapshot.pullToken))return null;
      let contexts=paintContexts.get(snapshot.pullToken);
      if(!contexts){contexts=new Map();paintContexts.set(snapshot.pullToken,contexts);}
      if(presentation && contexts.get(false))return contexts.get(false);
      if(!contexts.has(presentation))contexts.set(presentation,this.currentContext({presentation,snapshot}));
      return contexts.get(presentation);
    }
    const source=location(snapshot),space=source.space;
    const enabled=snapshot.panelEnabled??sidebarPanelEnabled('changes');
    const context=snapshot.pullPresentations
      ? this.contextForSource(source,space,enabled?snapshot.pullPresentations[space]:null,enabled,presentation)
      : this.currentContext({presentation});
    return context&&(context.displayOnly?context:{...context,displayOnly:true});
  }
  // A role-linked agent (build owner or reviewer) admitted by verified task
  // membership. Presentation and focus both use it; focus passes no snapshot.
  roleTarget(pr, role, agentLinks, snapshot) {
    const context=this.frameContext(snapshot);
    const entry=this.entries.get(pr.key);
    if(!context || context.scope!==this.context?.scope || !entry || !liveLink(entry.link))return null;
    // Verified context includes no-PR tasks as well as admitted PR links. A
    // reviewer need not publish a task PR: its explicit crew.pr identifies the
    // row, but only this home's currently verified task membership permits focus.
    const members=(context.liveTasks??context.tasks??context.links).filter(t=>!t.historical && typeof t.terminal==='string' && t.terminal);
    const addresses=new Set(members.map(t=>t.terminal));
    const agent=agentLinks?.related?.(pr,pr.repo,location(snapshot).terminal,role,address=>addresses.has(address),snapshot);
    if(!agent)return null;
    const member=members.find(t=>t.terminal===agent.address);
    return {terminal:agent.address,task:member.id??member.task,role,agent};
  }
  target(pr,snapshot) {
    const context=this.frameContext(snapshot);if(!context || context.scope!==this.context?.scope)return null;
    const matches=(context.liveLinks??context.links).filter(l=>!l.historical && typeof l.terminal==='string' && l.terminal && taskPullLink(l.url)?.key===pr.key);
    return matches.find(l=>l.terminal===location(snapshot).terminal)??matches[0]??null;
  }
  focus(pr,target,scope,agentLinks,beforeFocus=()=>{}) {
    const context=this.currentContext();
    if(!this.shown() || !context || !target?.terminal || target.historical || context.scope!==scope)return;
    if(target.role) {
      const latest=this.entries.get(pr.key)?.pr;
      if(latest && !['open','draft'].includes(latest.state))return;
      const current=this.roleTarget(pr,target.role,agentLinks);
      if(current?.terminal===target.terminal && current.task===target.task && current.agent.key===target.agent.key && current.agent.availability==='live') {beforeFocus(current);run('agent.focus',{terminal:target.terminal});}
      return;
    }
    if(context.links.some(l=>!l.historical && l.terminal===target.terminal && l.task===target.task && taskPullLink(l.url)?.key===pr.key)) {beforeFocus(target);run('agent.focus',{terminal:target.terminal});}
  }
}
