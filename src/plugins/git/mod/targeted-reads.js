// Targeted reads outside the paged list: the selected agent pull request and
// pending-check fallback. Completions re-check scope before publishing.
import { exec, notify } from './host.js';
import { selectionKey as agentKey } from './selection-controller.js';
import * as host from './host.js';
import { sidebarPanelEnabled } from './plugins.js';
import { parseCounts, pullFailure, gitReads, repositoryRead, repositoryFailure, quietRead, retryRead, clearReadWake, readTargetPulls, rememberPull, pendingChecksArgs, parsePendingChecks, refreshPullFacts, pullStateArgs, parsePullStates, pullPayload, pullRetryAfter, ChecksFallback, CHECKS_BATCH_SIZE, stateBatches, needsChecks } from './pulls.js';
import { VIEWS, LOCAL_CONTEXT_TTL, machinesOf, key } from './view-shared.js';

export function loadRelatedPull(self,cx, force=false, f) {
  if(self.refreshDemand)return;
  cx=self.controllerContext(cx,true);self.syncDisclosure();
  const selected=agentKey(self.selectedTarget(f));
  if(self.agentResolved!==selected&&(self.agentPending===selected||self.agentFailure?.selection===selected))return;
  const number = self.pinNumber(f);
  // Related reads use the same lease as list, event and fallback snapshots.
  // Do not cache a selection that has not actually acquired the queue.
  if (!self.repo || !number || !self.shown() || self.entryRootPending() || self.pullLoading) return;
  const scope = JSON.stringify([self.context,self.repo.name,number]);
  if (!force && (self.relatedKey === scope || (self.relatedRetry?.scope===scope && self.relatedRetry.until>Date.now()))) return;
  self.relatedKey = scope; self.relatedRequest = null;
  // Manual page-one refresh may need to re-read the older active PR. Keep its
  // pin mounted while that same-number replacement is pending or fails.
  if (self.relatedPull?.number !== number) self.relatedPull = null;
  const known = [...(self.pulls.open ?? []), ...(self.pulls.closed ?? [])].find(pr => pr.number === number);
  if (known && !force) {self.relatedPull=known;self.relatedFailure=null;self.relatedDeferred=null;return;}
  const context = self.context, repo = self.repo, root = self.root, on = self.on;
  const request = self.pullRequest = self.relatedRequest = {scope,selection:selected,deadline:Date.now()+60000},read=self.factOrder.begin(),epoch=self.readEpoch(),manual=self.manualRead;
  self.pullLoading=true;
  const current = () => self.readEpoch()===epoch && self.repositoryOnline() && sidebarPanelEnabled('changes') && self.pullRequest===request && self.relatedRequest === request && self.relatedKey === scope && self.context === context
    && key() === context && agentKey(self.selectedTarget())===request.selection && self.shown() && self.pinNumber() === number;
  request.task=cx.spawn(async cx => {
    let accepted=false;
    try {
      await Promise.resolve();if(!current())return;
      cx.notify();
      const result = (await readTargetPulls(exec,[number],repo.name,{cwd:root,on,timeout:30000,current,skipList:self.groupReadToken(repo.name)===null,manual,fresh:Boolean(manual?.fresh),onProgress:()=>{request.deadline=Date.now()+60000;}})).get(number);
      if (!current())return;
      if(result.error)throw Object.assign(new Error(result.error.stderr??result.error.message),result.error);
      self.relatedAbsent=null;self.relatedFailure=null;self.relatedDeferred=null;self.relatedReadDeferral=null;
      const pr = result.row;
      if (pr.number === number) {
        const published=self.publishPull(pr,read,repo.name);accepted=published.accepted;
        if(published.value) {
          const previous=self.relatedPull;
          self.relatedPull=published.value;
          if(self.groupReadToken(repo.name)!==null) {
            const moved=self.reconcilePulls([published.value],[previous]);
            if(moved || (previous && ['open','draft'].includes(previous.state)!==['open','draft'].includes(published.value.state)))self.webhookDirty=true;
          }
        }
        if(accepted)self.ciRevision=(self.ciRevision??0)+1;
      }
    } catch(error) {
      gitReads(exec).finishManual(manual,false);
      if(!current())return;
      if(quietRead(error)) {self.relatedReadDeferral={scope,error};self.relatedDeferred=scope;self.relatedRetry={scope,until:error.retryAt};retryRead(self,cx,error,view=>{if(self.shown()&&self.readEpoch()===epoch&&self.context===context)self.loadRelatedPull(view);});}
      else {
        self.relatedDeferred=null;self.relatedReadDeferral=null;
        const failure=pullFailure(error),text=String(error.stderr??error.message??'');
        const exactResource404=/\bHTTP 404\b/i.test(text)&&[...text.matchAll(/https:\/\/api\.github\.com\/repos\/([\w.-]+\/[\w.-]+)\/pulls\/([1-9]\d*)\/?(?=[?#\s)]|$)/gi)]
          .some(match=>match[1].toLowerCase()===repo.name.toLowerCase()&&Number(match[2])===number);
        const absent=failure.kind==='notfound'&&(new RegExp(`Could not resolve to a PullRequest with the number of ${number}\\b`,'i').test(text)||exactResource404);
        if(absent){self.relatedAbsent=scope;self.relatedFailure=null;self.relatedRetry={scope,until:Date.now()+300000};}
        else {
          const failure=await repositoryFailure(exec,error,repo.name,{cwd:root,on,current});
          const message=failure.kind==='notfound'&&!/could not resolve to a Repository/i.test(text)?'Could not read linked pull request; refresh to retry':failure.message;
          if(current())self.relatedFailure=message?{scope,message:/retry/i.test(message)?message:`${message}; refresh to retry`}:null;
        }
      }
    } finally {
      if(self.relatedRequest===request) {
        self.relatedRequest=null;
        if(!accepted && self.relatedKey===scope) {
          self.relatedKey=null;
          // A released cache key permits retry, not a render-driven hot loop.
          const retry=self.relatedRetry?.scope===scope && self.relatedRetry.until>Date.now() ? self.relatedRetry : (self.relatedRetry={scope,until:Date.now()+LOCAL_CONTEXT_TTL});
          clearReadWake(retry);
          retryRead(retry,cx,{quiet:true,retryAt:Math.max(Date.now()+LOCAL_CONTEXT_TTL,retry.until)},view=>{
            if(self.relatedRetry!==retry)return;
            self.relatedRetry=null;if(self.shown())view.notify();
          });
        }
      }
      if(self.pullRequest===request)self.pullLoading=false;
      await Promise.resolve();self.flushWebhook(cx);self.resumeRefresh(cx);cx.notify();
    }
  });
}

export function fallbackSnapshot(self,snapshot,projected) {
  const aggregate=self.aggregate,task=self.context?.startsWith('tasks:');
  const on=task?aggregate?.context?.machine:self.on;
  let online=!on;
  if(on)try {online=machinesOf(snapshot).some(m=>m.name===on && m.layout==='ready');}catch {}
  const enabled=self.shown(snapshot) && online && (task
    ? !aggregate?.context?.stale && aggregate?.frameContext(snapshot)?.scope===aggregate?.context?.scope
    : key(snapshot)===self.context && !self.entryVerify && !self.loading && Boolean(self.root && self.repo));
  const uncovered=name=>Boolean(self.notices?.active && self.notices.members?.get(name.toLowerCase())!==true);
  if(task) {
    const repositories=projected?.repositories??aggregate?.repositories(snapshot)??[];
    const paging=projected?.paging??self.taskSections(self.repositorySections(snapshot),aggregate.context.scope);
    // The native host cannot reliably notify viewport motion. Safety covers
    // the entire revealed unfolded batch, never guessed pixel intersections.
    const shownRows=paging.revealedRows;
    return {enabled,scope:JSON.stringify([self.context,on,self.view,aggregate.presentationGeneration,self.taskSelectionEpoch,paging.window.selectionGeneration]),repositories:repositories.map(name=>({name,uncovered:uncovered(name),rows:shownRows.filter(pr=>pr.repo===name)}))};
  }
  const selection=self.pullSelection(snapshot);
  const admission=self.repo?self.groupReadToken(self.repo.name):null;
  return {enabled,scope:JSON.stringify([self.context,on,self.view,self.repo?.name,admission,self.disclosureReads?.get(self.repo?.name?.toLowerCase())?.epoch]),repositories:self.repo?[{name:self.repo.name,uncovered:uncovered(self.repo.name),rows:admission===null?(selection.active?[selection.active]:[]):[...(self.pulls[self.view]??[]),...(selection.active?[selection.active]:[])]}]:[]};
}

export function syncChecksFallback(self,cx,snapshot,projected) {
  cx=self.controllerContext(cx,true);
  self.checksFallback ??= new ChecksFallback({snapshot:()=>self.fallbackSnapshot(),read:(repo,view,current,retire,own)=>self.readPendingChecks(repo,view,current,retire,own)});
  // Only synchronous scheduling uses frame facts. The timer/read callbacks
  // retain their original fresh snapshot function, never this frame object.
  self.checksFallback.sync(cx,snapshot?self.checksFallback.eligible(self.fallbackSnapshot(snapshot,projected)):undefined);
}

export async function readPendingChecks(self,repo,cx,current,retire,own) {
  const aggregate=self.context?.startsWith('tasks:')?self.aggregate:null;
  const token=self.groupReadToken(repo.name),pin=!aggregate && token===null?self.pinNumber():null;
  let request;
  const admitted=current,epoch=self.readEpoch(),revision=aggregate?.readRevision;current=()=>!request?.retired && self.readEpoch()===epoch && aggregate?.readRevision===revision && admitted()
    && (pin!=null?self.pinNumber()===pin:token!==null && self.groupReadToken(repo.name,true)===token);
  if(!current())return;
  if(self.refreshDemand || self.pullLoading || self.relatedRequest || aggregate?.busy)return {busy:true};
  const root=self.root,on=aggregate?aggregate.context.machine:self.on;
  request=self.fallbackRequest={startedAt:Date.now(),deadline:Date.now()+60000};const order=aggregate?aggregate.factOrder:self.factOrder,read=order.begin();
  request.retire=(view,failed)=>{
    if(self.fallbackRequest===request)self.fallbackRequest=null;
    if(failed&&aggregate)for(const entry of aggregate.entries.values())if(entry.link.repo===repo.name)entry.checksFailure={kind:'read',message:'Pull request read interrupted; refresh to retry'};
    retire?.(view);
  };
  const onProgress=()=>{request.deadline=Date.now()+60000;if(current())aggregate?.readProgress?.(request,cx);};
  if(aggregate) {
    aggregate.rememberCounts();request.repository=repo.name;
    aggregate.fallbackBusy=request;aggregate.syncLoading?.(cx);
  }
  else {self.pullLoading=true;self.pullRequest=request;}
  own?.(()=>{
    request.retired=true;
    if(self.fallbackRequest===request)self.fallbackRequest=null;
    if(aggregate?.fallbackBusy===request)aggregate.fallbackBusy=false;
    if(self.pullRequest===request){self.pullRequest=null;self.pullLoading=false;self.commitRepository();}
  });
  cx.notify();
  const diagnostics=gitReads(exec).diagnosticBatch();
  let retryAfter=0,rateLimited=false;
  try {
    if(!current())return;
    if(pin!=null) {
      const value=(await readTargetPulls(exec,[pin],repo.name,{cwd:root,on,timeout:30000,current,skipList:true,fresh:repo.fresh,onProgress,observeDiagnostic:diagnostics.observe})).get(pin);
      if(!current())return;
      if(value.error)throw Object.assign(new Error(),value.error);
      self.relatedPull=self.publishPull(value.row,read,repo.name).value;
      self.ciRevision=(self.ciRevision??0)+1;self.checksReadDeferral=null;
      return {failed:false};
    }
    const updates=new Map(),previous=new Map(repo.rows.map(pr=>[pr.number,pr]));let counts=null;
    const gh=async args=>{
      if(!current())throw Error('Obsolete safety read');
      const result=await repositoryRead(exec,args,repo.name,{...(root?{cwd:root}:{}),on,timeout:30000,current,fresh:repo.fresh,onProgress,observeDiagnostic:diagnostics.observe});
      if(!current())throw Error('Obsolete safety read');
      retryAfter=Math.max(retryAfter,pullRetryAfter(result));
      if(result.code!==0 || result.timed_out || result.timedOut || result.signal) {
        throw Object.assign(new Error(),await repositoryFailure(exec,result,repo.name,{...(root?{cwd:root}:{}),on}));
      }
      return pullPayload(result.stdout);
    };
    let first=true;
    for(const rows of stateBatches([...previous.values()])) {
      if(!current())return;
      const batch=rows.map(pr=>pr.number),detailed=rows.filter(needsChecks).map(pr=>pr.number);
      const stdout=await gh(pullStateArgs(batch,repo.name,!aggregate && first,detailed));
      for(const [number,value] of parsePullStates(stdout,batch,detailed))updates.set(number,value);
      if(!aggregate && first) {
        counts=parseCounts(stdout);
        if(!Number.isInteger(counts?.open) || !Number.isInteger(counts?.closed))throw Error('Incomplete pull request counts');
      }
      first=false;
    }
    const changed=[];
    for(const [number,value]of updates) {
      const old=order.published.get(`${repo.name.toLowerCase()}#${number}`)?.value??previous.get(number);
      if(Object.hasOwn(value,'checks'))continue; // Pending counts arrived in the state batch.
      value.checks=value.checkSummary==null?null:old?.checks??null;
      if(value.checkSummary!=null && (old?.checksKnown!==true || (old?.headRefOid??null)!==(value.headRefOid??null) || (old?.checkSummary??old?.checks?.state??null)!==value.checkSummary))changed.push(number);
    }
    for(let at=0;at<changed.length;at+=CHECKS_BATCH_SIZE) {
      if(!current())return;
      const batch=changed.slice(at,at+CHECKS_BATCH_SIZE),details=parsePendingChecks(await gh(pendingChecksArgs(batch,repo.name)),batch);
      for(const [number,value]of details) {
        const probe=updates.get(number);
        if((probe.headRefOid??null)!==(value.headRefOid??null) || probe.state!==value.state || probe.isDraft!==value.isDraft)throw Error('Pull request changed during safety read');
        probe.checks=value.checks;probe.checksReadAt=value.checksReadAt;
      }
    }
    if(!current())return;
    // Commit only a complete selection. Failed chunks retain every old row.
    let accepted=true;
    const update=pr=>{
      if(!updates.has(pr?.number))return pr;
      const published=order.publish(read,`${repo.name.toLowerCase()}#${pr.number}`,previous=>refreshPullFacts(previous??pr,updates.get(pr.number)));
      accepted=accepted && published.accepted;
      if(published.accepted)rememberPull(exec,repo.name,published.value,{on});
      return published.value??pr;
    };
    if(aggregate) {
      for(const entry of aggregate.entries.values())if(entry.link.repo===repo.name && entry.pr) {
        entry.pr=update(entry.pr);
        const at=Date.parse(entry.pr.mergedAt??entry.pr.closedAt??'');
        entry.completedAt=at<=Date.now()?at:NaN;
      }
    } else {
      const refreshed=[...new Map([...VIEWS.flatMap(state=>self.pulls[state]??[]),...(self.relatedPull?[self.relatedPull]:[])].map(pr=>[pr.number,pr])).values()].map(update);
      self.reconcilePulls(refreshed);
      if(accepted)self.counts=counts;
    }
    self.ciRevision=(self.ciRevision??0)+1;
    if(aggregate)for(const entry of aggregate.entries.values())if(entry.link.repo===repo.name){entry.checksDeferred=null;entry.checksFailure=null;}
    if(self.checksReadDeferral?.repository===repo.name)self.checksReadDeferral=null;
    return {failed:false};
  } catch(error) {
    if(current()&&quietRead(error)) {
      if(aggregate){for(const entry of aggregate.entries.values())if(entry.link.repo===repo.name)entry.checksDeferred=error;}
      else self.checksReadDeferral={repository:repo.name,pin,error};
    }
    return {failed:true,rateLimited:rateLimited || error.kind==='rate',retryAt:error.retryAt,retryAfter:Math.max(retryAfter,(error.retryAt??0)-Date.now())};
  } finally {
    diagnostics.flush();
    if(self.fallbackRequest===request)self.fallbackRequest=null;
    if(aggregate) {if(aggregate.fallbackBusy===request)aggregate.fallbackBusy=false;aggregate.pump(cx);cx.notify();}
    else if(self.pullRequest===request) {self.pullLoading=false;self.commitRepository();self.flushWebhook(cx);self.resumeRefresh(cx);cx.notify();}
  }
}
