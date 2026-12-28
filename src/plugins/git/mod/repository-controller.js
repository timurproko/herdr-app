// Qualified repository inventory/root lifetime. Selected-terminal association
// and native geometry are dependencies, not fields of this owner.
import {exec} from './host.js';
import * as host from './host.js';
import {location} from './location.js';
import {sidebarPanelEnabled} from './plugins.js';
import {PullFactsOrder,retimePull,PR_PAGE_SIZE,gitReads,localRead,quietRead,retryRead,clearReadWake,actionableRead,READ_RECHECK_INTERVAL} from './pulls.js';
import {loadRepositoryPage} from './repository-pages.js';
import {snapshotValue as own} from './snapshot-values.js';

const VIEWS=['open','closed'];
const folderKey=({cwd,on})=>JSON.stringify([cwd,on]);
const ROOT_INTERRUPTED='Repository read interrupted; refresh to retry';
const absentRoot=result=>Boolean(result&&!result.signal&&!result.timed_out&&!result.timedOut&&result.code===128&&/(?:^|\n)fatal: not a git repository(?:[ (:]|$)/i.test(result.stderr??''));
const normalBranch=result=>Boolean(result&&!result.signal&&!result.timed_out&&!result.timedOut&&[0,1].includes(result.code));
const deferral=value=>value?{kind:value.kind,quiet:value.quiet,quietCause:value.quietCause,remote:value.remote,since:value.since,retryAt:value.retryAt}:null;
export class RepositoryPublication {
  constructor(value=null){this.value=value===null?null:own(value);}
  commit(value,pending=false){if(!pending)this.value=own(value);return this.value;}
  project(current,pending){return pending?this.value:current;}
}

export class RepositoryController {
  constructor(adapters) {
    this.adapters=adapters;
    this.context=null;this.on=null;this.loading=false;this.rootRequest=null;this.error=null;
    this.reset();
  }
  rootPending(){return this.entryVerify&&(this.loading||!this.entryRootReady);}
  setPullError(state,message){this.pullErrors[state]=message;this.pullError=this.pullErrors[this.adapters.view()]??null;}
  pullsDue(state){
    if(this.adapters.refreshPending?.())return false;
    if(this.repo&&!this.entryVerify&&this.adapters.groupReadToken(this.repo.name)===null)return false;
    const recheck=this.pullRechecks?.[state],due=recheck&&recheck.context===this.context&&recheck.epoch===this.readEpoch(false)&&recheck.retryAt<=Date.now();
    return Boolean(!(this.readWake?.due>Date.now())&&this.root&&!this.pullLoading&&!this.rootPending()&&(this.entryRefreshing&&!this.entryAttempted||this.pulls[state]===null&&this.pullErrors[state]==null||due));
  }
  clearPullRead(state) {
    this.pullDeferrals[state]=null;clearReadWake(this.pullRechecks[state]);this.pullRechecks[state]=null;
    if(this.pageError?.state===state)this.pageError=null;this.setPullError(state,null);
  }
  recheckPullRead(state,failure,cx,{append=false,event=false}={}) {
    if(!actionableRead(failure))return;
    clearReadWake(this.pullRechecks[state]);
    const recheck=this.pullRechecks[state]={retryAt:Date.now()+READ_RECHECK_INTERVAL,context:this.context,epoch:this.readEpoch(false),append,event};
    retryRead(recheck,cx,{quiet:true,retryAt:recheck.retryAt},view=>{
      if(this.pullRechecks[state]!==recheck||recheck.context!==this.context||recheck.epoch!==this.readEpoch(false)||!this.adapters.shown()||!this.online()||this.adapters.view()!==state)return;
      if(event){this.webhookDirty=true;this.adapters.flushWebhook(view);}
      else if(this.pullsDue(state))this.loadPulls(state,view,false,true,append);
    });
  }
  loadPulls(...args){return loadRepositoryPage(this,...args);}
  publishPull(pr,read,repo=this.repo?.name){return this.factOrder.publish(read,`${repo.toLowerCase()}#${pr.number}`,()=>own(pr));}
  clearPublication(){this.repositoryPublication=new RepositoryPublication();}
  reconcilePulls(values,previous=[]) {
    const updates=new Map(values.filter(Boolean).map(pr=>[pr.number,pr])),moved=new Map();
    const group=pr=>['open','draft'].includes(pr.state)?'open':'closed';
    for(const old of previous.filter(Boolean)){const pr=updates.get(old.number);if(pr&&group(pr)!==group(old))moved.set(pr.number,pr);}
    for(const state of VIEWS)for(const old of this.pulls[state]??[]){const pr=updates.get(old.number)??old;if(group(pr)!==state)moved.set(pr.number,pr);}
    for(const state of VIEWS) {
      const old=this.pulls[state];if(!old)continue;
      this.pullDepth[state]=Math.max(this.pullDepth[state]??0,Math.ceil(old.length/PR_PAGE_SIZE));
      const rows=old.map(pr=>updates.get(pr.number)??pr).filter(pr=>group(pr)===state),seen=new Set(rows.map(pr=>pr.number));
      for(const pr of moved.values())if(group(pr)===state&&!seen.has(pr.number)) {
        const index=rows.findIndex(row=>(Date.parse(row.createdAt)||row.number)<(Date.parse(pr.createdAt)||pr.number));
        rows.splice(index<0?rows.length:index,0,pr);seen.add(pr.number);
      }
      this.pulls[state]=rows;
    }
    if(this.relatedPull&&updates.has(this.relatedPull.number))this.relatedPull=updates.get(this.relatedPull.number);
    if(moved.size&&VIEWS.some(state=>this.pages[state].hasMore))this.webhookDirty=true;
    return moved.size>0;
  }
  readEpoch(includeManual=true){if(this.adapters.readEpoch)return this.adapters.readEpoch(includeManual);try{return host.shared('custom.git.presentation-generation')??0;}catch{return 0;}}
  online(frame){if(!this.on)return true;try{return (frame?.hosts??host.machines()).some(m=>m.name===this.on&&m.layout==='ready');}catch{return false;}}
  retirePages() {
    for(const request of new Set([this.pullRequest,this.relatedRequest,this.fallbackRequest])) {
      if(!request)continue;request.retired=true;request.task?.cancel?.();request.retire?.();
    }
    this.pullRequest=null;this.relatedRequest=null;this.fallbackRequest=null;
    this.pullLoading=false;this.loadingState=null;this.appending=false;
    clearReadWake(this);clearReadWake(this.relatedRetry);
    for(const recheck of Object.values(this.pullRechecks??{}))clearReadWake(recheck);
  }
  retireRoot() {
    const request=this.rootRequest;this.rootRequest=null;this.loading=false;
    this.rootRetryAuthorized=false;clearReadWake(this.rootReadWake);this.rootReadWake=null;
    request?.task?.cancel?.();
  }
  recheckRoot(cx,error,context=this.context,epoch=this.readEpoch()) {
    this.rootReadWake??={};
    return retryRead(this.rootReadWake,cx,error,view=>{
      if(this.context!==context||this.readEpoch()!==epoch||!this.adapters.shown()||folderKey(location())!==context)return;
      this.rootRetryAuthorized=true;this.refresh(view);
    });
  }
  pause() {
    if(this.relatedRequest)this.relatedKey=null;
    if(this.pullLoading&&!this.entrySeed)this.webhookDirty=Boolean(this.repo);
    this.retirePages();this.retireRoot();this.commit();gitReads(exec).retireObsolete();
  }
  expireReads(cx,now=Date.now()) {
    const root=this.rootRequest,page=this.pullRequest,rootExpired=this.loading&&root?.deadline<=now;
    const pageExpired=this.pullLoading&&page?.deadline<=now;
    if(!rootExpired&&!pageExpired)return;
    const context=this.context;
    if(rootExpired) {
      this.retireRoot();this.error=ROOT_INTERRUPTED;
      this.recheckRoot(cx,{quiet:true,retryAt:now+READ_RECHECK_INTERVAL});
    }
    if(pageExpired) {
      const state=page.state??this.adapters.view(),related=page===this.relatedRequest,checks=page===this.fallbackRequest;
      page.retired=true;page.task?.cancel?.();page.retire?.(cx,true);
      this.pullRequest=null;this.pullLoading=false;this.loadingState=null;this.appending=false;
      if(related) {this.relatedRequest=null;this.relatedKey=null;this.relatedFailure={scope:page.scope,message:'Could not read linked pull request; refresh to retry'};}
      if(!related&&!checks)this.setPullError(state,'Pull request read interrupted; refresh to retry');
      retryRead(this,cx,{quiet:true,retryAt:now+READ_RECHECK_INTERVAL},view=>{
        if(this.context!==context||!this.adapters.shown())return;
        if(related)this.adapters.refreshPin(view,true);
        else if(!checks&&this.pulls[state]!==null){this.webhookDirty=true;this.adapters.flushWebhook(view);}
        else if(!checks)this.loadPulls(this.adapters.view(),view,true);
      });
    }
    gitReads(exec).finishManual(this.manualRead,false);this.manualRead=null;
    gitReads(exec).retireObsolete();this.commit();this.adapters.resumeRefresh?.(cx);cx.notify();
  }
  reset({preserveRootRetry=false}={}) {
    // Only the accepted root continuation may reset pages while keeping its
    // own root/branch task. All context resets retire the old root and wake.
    if(!preserveRootRetry)this.retireRoot();
    this.retirePages();
    const retryingRoot=preserveRootRetry&&this.orphanReadRetries?.has('root');
    this.orphanReadRetries=new Set(retryingRoot?['root']:[]);this.rootRetryAuthorized=false;
    this.factOrder??=new PullFactsOrder();this.factOrder.reset();this.ciRevision=(this.ciRevision??0)+1;
    this.repositoryPublication=new RepositoryPublication();
    this.entrySeed=false;this.seedTabs={open:false,closed:false};this.entrySource=null;
    this.entryRefreshing=false;this.entryAttempted=false;this.entryRootReady=false;this.entryVerify=false;
    this.root=null;this.repo=null;this.counts=null;this.branch=null;
    this.pulls={open:null,closed:null};this.pullsAt={open:0,closed:0};this.pullDepth={open:0,closed:0};
    this.pages={open:{cursor:null,hasMore:false,expanded:false},closed:{cursor:null,hasMore:false,expanded:false}};
    this.pageError=null;this.loadingState=null;this.appending=false;
    this.relatedKey=null;this.relatedPull=null;this.relatedRequest=null;this.relatedRetry=null;
    this.relatedAbsent=null;this.relatedFailure=null;this.relatedDeferred=null;
    this.pullErrors={open:null,closed:null};this.pullError=null;this.pullLoading=false;this.pullRequest=null;
    this.readWake=null;this.manualRead=null;this.fallbackRequest=null;this.webhookDirty=false;this.disclosureDemand=false;
    this.pullDeferrals={};this.pullRechecks={};this.checksReadDeferral=null;this.relatedReadDeferral=null;this.readScopeSince=Date.now();this.rootDeferred=false;
    this.statePublication??=new RepositoryPublication();this.statePublication.commit(this.snapshot());
  }
  get published(){return this.statePublication.value;}
  snapshot() {
    return {repository:true,context:this.context,on:this.on??null,root:this.root,repo:this.repo?{...this.repo}:null,branch:this.branch,
      generation:this.repositoryGeneration,entryVerify:Boolean(this.entryVerify),entryRootReady:Boolean(this.entryRootReady),seed:Boolean(this.entrySeed),seedTabs:{...this.seedTabs},
      pulls:Object.fromEntries(VIEWS.map(state=>[state,this.pulls[state]?[...this.pulls[state]]:null])),counts:this.counts?{...this.counts}:null,
      source:this.entrySource??null,pages:Object.fromEntries(VIEWS.map(state=>[state,{...this.pages[state]}])),pullDepth:{...this.pullDepth},pullsAt:{...this.pullsAt},
      target:{pull:this.relatedPull,absent:this.relatedAbsent,failure:this.relatedFailure,deferred:this.relatedDeferred},
      deferrals:{pulls:Object.fromEntries(VIEWS.map(state=>[state,deferral(this.pullDeferrals[state])])),
        checks:this.checksReadDeferral?{repository:this.checksReadDeferral.repository,pin:this.checksReadDeferral.pin,error:deferral(this.checksReadDeferral.error)}:null,
        related:this.relatedReadDeferral?{scope:this.relatedReadDeferral.scope,error:deferral(this.relatedReadDeferral.error)}:null,since:this.readScopeSince,root:this.rootDeferred},
      errors:{root:this.error,pulls:{...this.pullErrors},page:this.pageError?{...this.pageError}:null},
      work:{root:Boolean(this.loading),page:Boolean(this.pullLoading),related:Boolean(this.relatedRequest),fallback:Boolean(this.fallbackRequest)}};
  }
  retime(now=Date.now()) {
    for(const state of VIEWS)if(this.pulls[state]) {
      const old=this.pulls[state],rows=old.map(pr=>{const next=retimePull(pr,now);return next===pr?pr:own(next);});
      if(rows.some((pr,index)=>pr!==old[index]))this.pulls[state]=rows;
    }
    if(this.relatedPull){const next=retimePull(this.relatedPull,now);if(next!==this.relatedPull)this.relatedPull=own(next);}
  }
  publishState() {return this.statePublication.commit(this.snapshot());}
  commit() {
    this.publishState();
    if(this.repo&&VIEWS.some(tab=>this.pulls[tab]!==null))this.repositoryPublication.commit(this.statePublication.value);
    return this.repositoryPublication.value;
  }
  remember() {
    const source=this.adapters.presentationSource();
    if(!source.memory||!this.repo||!this.root||this.context?.startsWith('tasks:')||this.repositoryGeneration!==source.generation)return;
    const value=this.repositoryPublication.value;if(!value)return;
    const id=JSON.stringify(['repository',this.on??null,this.repo.name.toLowerCase()]);
    source.memory.set(id,value);source.memory.rememberFolder(this.entryCwd??this.root,this.on,this.repo.name);
  }
  restore(target,name) {
    const saved=this.adapters.presentationSource().memory?.repository?.(target.on,name,source=>this.adapters.sourceCurrent(source));
    if(!saved)return;
    this.root??=saved.root??null;this.repo={...saved.repo};this.counts=saved.counts?{...saved.counts}:null;
    this.pulls=Object.fromEntries(VIEWS.map(state=>[state,saved.pulls[state]?.map(pr=>own(retimePull(pr)))??null]));
    if(saved.pages)this.pages=Object.fromEntries(VIEWS.map(state=>[state,{...saved.pages[state]}]));
    if(saved.pullDepth)this.pullDepth={...saved.pullDepth};
    this.pullsAt={...saved.pullsAt??{open:0,closed:0}};
    this.entrySeed=Boolean(saved.seed);this.seedTabs={...saved.seedTabs??{open:Boolean(saved.seed),closed:Boolean(saved.seed)}};
    this.entrySource=saved.source??null;this.entryRefreshing=true;this.entryVerify=true;
    this.repositoryPublication=new RepositoryPublication(this.snapshot());this.statePublication.commit(this.snapshot());
  }
  refresh(cx,notify=true,frame) {
    if(!sidebarPanelEnabled('changes')||this.adapters.beforeRefresh(cx))return;
    const target=location(frame),{cwd,on}=target,context=folderKey(target);
    if(context!==this.context) {
      const retained=this.adapters.retainsDestination(target,context,this.repo?.name);
      this.remember();
      this.pause();this.context=context;this.on=on;this.error=null;this.orphanReadRetries.clear();
      this.entryCwd=cwd;this.repositoryGeneration=this.adapters.presentationSource().generation;
      this.adapters.enterContext(target,context,retained);
      if(retained) {
        this.root=null;this.factOrder.reset();this.pullRequest=null;this.pullLoading=false;
        this.relatedRequest=null;this.relatedKey=null;this.webhookDirty=false;
      } else {
        this.adapters.resetRepository();
        const name=this.adapters.cachedRepository(target,frame)??this.adapters.presentationSource().memory?.name?.(cwd,on);
        this.restore(target,name);
      }
    }
    if(this.adapters.refreshPending?.())return;
    if(this.error===ROOT_INTERRUPTED&&!this.rootRetryAuthorized)return;
    if(!this.adapters.shown()||!cwd||this.loading||this.rootReadWake?.readWake?.due>Date.now()||!this.online(frame))return;
    this.rootRetryAuthorized=false;clearReadWake(this.rootReadWake);
    const request=this.rootRequest={deadline:Date.now()+60000},epoch=this.readEpoch(),manual=this.manualRead;
    const current=()=>this.adapters.shown()&&this.readEpoch()===epoch&&this.online()&&sidebarPanelEnabled('changes')&&this.rootRequest===request&&this.context===context&&folderKey(location())===context;
    this.loading=true;this.commit();if(notify)cx.notify();
    request.task=cx.spawn(async view=>{
      let completed=false;
      try {
        await Promise.resolve();
        if(!current())return;
        const top=await localRead(exec,'root',{cwd,on,current,manual,acceptResult:absentRoot},active=>exec('git',['rev-parse','--show-toplevel'],{cwd,on,timeout:15000,read:true,current:active,coalesce:!this.manualRead?.fresh,sleep:ms=>view.sleep(ms)}));
        if(!current())return;
        request.deadline=Date.now()+60000;
        const abnormal=top.timed_out||top.timedOut||top.signal||top.code<0||top.code>=0x80000000;
        const root=!abnormal&&top.code===0?top.stdout.trim():null;
        const absent=absentRoot(top);
        if(!root&&!absent)throw Error('Could not read repository; refresh to retry');
        const retained=root&&this.adapters.retainsRoot(context,this.repo?.name);
        if(!root||(root!==this.root&&!retained&&!this.entryRefreshing)) {
          if(!root){this.adapters.presentationSource().memory?.folders?.delete(folderKey(target));this.adapters.forgetRepository(target);}
          this.adapters.resetRepository({preserveRootRetry:true});
        }
        this.root=root;this.entryRootReady=Boolean(root);this.error=root?null:'Not a git repository';this.commit();
        if(root) {
          const head=await localRead(exec,'branch',{cwd,on,current,manual,acceptResult:normalBranch},active=>exec('git',['symbolic-ref','--quiet','--short','HEAD'],{cwd,on,timeout:15000,read:true,current:active,coalesce:!this.manualRead?.fresh,sleep:ms=>view.sleep(ms)})).catch(error=>{if(quietRead(error)||error?.obsolete)throw error;return null;});
          if(!current())return;
          if(normalBranch(head))this.branch=head.code===0?head.stdout.trim()||null:null;
          else this.error='Could not read branch; refresh to retry';
        }
        completed=!root||!this.error;
      } catch(error) {
        gitReads(exec).finishManual(manual,false);
        if(!error?.obsolete&&current()) {
          if(quietRead(error))this.rootDeferred=true;
          if(!this.recheckRoot(view,error,context,epoch))this.error='Could not read repository; refresh to retry';
        }
      } finally {
        if(this.rootRequest===request) {
          this.loading=false;
          if(completed){this.rootDeferred=false;this.orphanReadRetries.delete('root');if(this.root)this.adapters.syncSelection(view,true);}
        }
        this.adapters.resumeRefresh?.(view);this.commit();view.notify();
      }
    });
  }
}
