// Webhook subscriptions and dirty/catch-up refresh through the existing relay
// and shared read admission.
import { exec, notify } from './host.js';
import { location } from './location.js';
import { GitWebhooks } from './webhooks.js';
import { countArgs, parseCounts, pullFailure, PR_PAGE_SIZE, repositoryRead, repositoryFailure, quietRead, retryRead, readPullPage, readTargetPulls } from './pulls.js';
import { VIEWS, key } from './view-shared.js';

export function syncTaskWebhooks(self,cx,snapshot) {
  self.webhooks ??= new GitWebhooks();
  const aggregate=self.aggregate,scope=aggregate.context.scope;
  const order=snapshot?.repositoryOrder??aggregate.repositories(snapshot);
  if(snapshot)snapshot.repositoryOrder=order;
  const repositories=order.slice().sort();
  self.webhooks.sync(cx,{enabled:self.shown(snapshot) && !aggregate.context.stale && repositories.length>0,scope:JSON.stringify(['tasks',scope,repositories]),repositories,
    isCurrent:()=>self.shown() && !aggregate.context.stale && aggregate.currentContext()?.scope===scope && self.context===`tasks:${scope}`,
    onChange:(event,view)=> {
      if(!self.shown() || aggregate.currentContext()?.scope!==scope || self.context!==`tasks:${scope}`)return;
      aggregate.invalidate(event?.repository??null);aggregate.pump(view);view.notify();
    }});
}

export function syncWebhooks(self,cx) {
  self.webhooks ??= new GitWebhooks();
  const shown = self.shown(), context=self.context, repo=self.repo;
  if (shown && self.webhookShown === false && self.repo) self.webhookDirty = true;
  self.webhookShown = shown;
  self.webhooks.sync(cx, {enabled:shown && Boolean(self.repo),scope:JSON.stringify([self.context,self.repo?.name]),repository:self.repo?.name,
    isCurrent:()=>self.shown() && self.context===context && key()===context && self.repo===repo,
    onChange:(event,cx) => self.queueWebhook(event,cx)});
  self.flushWebhook(cx);
}

export function queueWebhook(self,event, cx) {
  if (!self.shown() || key() !== self.context) { self.webhooks?.stop(); return; }
  if (!self.repo || (event && event.repository.toLowerCase() !== self.repo.name.toLowerCase())) return;
  self.webhookDirty = true;
  self.flushWebhook(cx);
}

// Coalesce bursts behind one request. Re-read every loaded page, not just the
// selected PR, preserving expanded lists/cursors and handling newly opened PRs.
// Reconnection/opening performs the same catch-up; no periodic GitHub requests.
export function flushWebhook(self,cx) {
  self.resumeDisclosure(cx);
  if (self.refreshDemand || !self.repositoryOnline() || self.entryVerify || self.loading || self.readWake?.due>Date.now() || !self.webhookDirty || !self.repo || !self.root || self.pullLoading || !self.shown() || key() !== self.context) return;
  self.webhookDirty = false;
  if(self.groupReadToken(self.repo.name)===null) {self.loadRelatedPull(cx,true);return;}
  // A cold event must populate the first page, not release errors on counts alone.
  if(self.pulls[self.view]===null){self.loadPulls(self.view,cx,true,false);return;}
  // Related/older reads cannot overlap this snapshot's queue lease.
  const root=self.root,on=self.on,repo=self.repo,context=self.context,requestedState=self.view;
  const request=self.pullRequest={state:requestedState},read=self.factOrder.begin(),epoch=self.readEpoch(),admission=self.groupReadToken(repo.name);self.pullLoading=true;
  const current=()=>admission!==null && self.groupReadToken(repo.name,true)===admission && self.readEpoch()===epoch && self.repositoryOnline() && self.pullRequest===request && self.context===context && key()===context && self.repo===repo && self.shown();
  request.deadline=Date.now()+60000;
  request.task=self.controllerContext(cx,true).spawn(async cx=>{
    const onProgress=()=>{request.deadline=Date.now()+60000;};
    await Promise.resolve(); // request feedback must not notify synchronously from render
    try {
      if(!current())return;
      cx.notify();
      const gh=async args=>{
        if(!current())throw Error('Obsolete request');
        const r=await repositoryRead(exec,args,repo.name,{cwd:root,on,timeout:30000,current,manual:self.manualRead,fresh:Boolean(self.manualRead?.fresh),onProgress});
        if(!current())throw Error('Obsolete request');
        if(r.code!==0 || r.timed_out || r.timedOut || r.signal)throw Object.assign(new Error(),await repositoryFailure(exec,r,repo.name,{cwd:root,on}));
        return r.stdout;
      };
      const updates={},previousRows=VIEWS.flatMap(state=>self.pulls[state]??[]);
      for(const state of [requestedState]) {
        if(self.pulls[state]===null)continue;
        const depth=Math.max(1,self.pullDepth[state]??0,Math.ceil(self.pulls[state].length/PR_PAGE_SIZE));
        let after=null,page,rows=[];
        for(let i=0;i<depth;i++) {
          page=await readPullPage(exec,state,repo.name,after,{cwd:root,on,timeout:30000,current,manual:self.manualRead,fresh:Boolean(self.manualRead?.fresh),onProgress});
          if(!current())return;
          rows.push(...page.rows);
          if(!page.hasMore || page.cursor===after)break;
          after=page.cursor;
        }
        const seen=new Set();rows=rows.filter(pr=>!seen.has(pr.number) && seen.add(pr.number));
        updates[state]={rows,page};
      }
      const missing=previousRows.filter(pr=>['open','draft'].includes(pr.state) && updates.open && !updates.open.rows.some(row=>row.number===pr.number));
      const transitions=missing.length?await readTargetPulls(exec,missing.map(pr=>pr.number),repo.name,{cwd:root,on,timeout:30000,current,manual:self.manualRead,fresh:Boolean(self.manualRead?.fresh),onProgress}):new Map();
      for(const value of transitions.values())if(value.error)throw Object.assign(new Error(),value.error);
      const number=self.agentPull ?? location().pullNumber;
      let related=number?transitions.get(number)?.row:null;
      related??=number ? Object.values(updates).flatMap(u=>u.rows).find(pr=>pr.number===number) : null;
      if(number && !related) {
        const value=(await readTargetPulls(exec,[number],repo.name,{cwd:root,on,timeout:30000,current,manual:self.manualRead,fresh:Boolean(self.manualRead?.fresh),onProgress})).get(number);
        if(value.error)throw Object.assign(new Error(),value.error);
        related=value.row;
      }
      const counts=Object.values(updates).map(update=>update.page.counts).find(Boolean) ?? parseCounts(await gh(countArgs(repo.name)));
      if(!current())return;
      for(const [state,{rows,page}] of Object.entries(updates)) {
        self.pulls[state]=rows.map(pr=>self.publishPull(pr,read,repo.name).value).filter(Boolean);self.pullsAt[state]=Date.now();
        self.pages[state]={...self.pages[state],cursor:page.cursor,hasMore:page.hasMore};self.clearPullRead(state);
      }
      if((self.agentPull ?? location().pullNumber)===number) {
        const published=related?self.publishPull(related,read,repo.name):null;
        self.relatedPull=published?.value??null;
        self.relatedKey=published?.accepted?JSON.stringify([context,repo.name,number]):null;
        if(published?.accepted){self.relatedReadDeferral=null;self.relatedDeferred=null;self.relatedFailure=null;}
      }
      self.reconcilePulls([...Object.keys(updates).flatMap(state=>self.pulls[state]??[]),...[...transitions.values()].map(value=>value.row),...(self.relatedPull?[self.relatedPull]:[])],previousRows);
      self.counts=counts ?? self.counts;self.setPullError(requestedState,null);self.ciRevision=(self.ciRevision??0)+1;
      self.entrySeed=false;self.entryRefreshing=false;self.commitRepository();
    } catch(e) { if(current()) {
      self.pullDeferrals[requestedState]=quietRead(e)?e:null;
      if(retryRead(self,cx,e,view=>self.flushWebhook(view)))self.webhookDirty=true;
      else {const failure=pullFailure(e);self.setPullError(requestedState,failure.message);self.relatedKey=null;self.relatedRetry=null;self.recheckPullRead(requestedState,failure,cx,{event:true});}
    } }
    finally {
      if(self.pullRequest===request)self.pullLoading=false;
      self.flushWebhook(cx);self.resumeRefresh(cx);cx.notify();
    }
  });
}
