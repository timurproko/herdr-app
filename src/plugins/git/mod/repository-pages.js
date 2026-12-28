// Page IO uses the repository owner's existing single-flight lease and fact
// ordering. This is not another queue and never owns selection or native UI.
import {exec} from './host.js';
import {location} from './location.js';
import {sidebarPanelEnabled} from './plugins.js';
import {REPO_ARGS,countArgs,parseCounts,gitReads,repositoryRead,repositoryFailure,quietRead,retryRead,readPullPage} from './pulls.js';
const VIEWS=['open','closed'];
const key=()=>{const {cwd,on}=location();return JSON.stringify([cwd,on]);};

export function loadRepositoryPage(owner,state,cx,force=false,notify=true,append=false,frame) {
  const api=owner.adapters;
  const frameContext=()=>{const {cwd,on}=location(frame);return JSON.stringify([cwd,on]);};
  if(api.refreshPending?.()||!api.shown()||!owner.online(frame)||owner.rootPending()||!VIEWS.includes(state)||!owner.root||owner.pullLoading||frameContext()!==owner.context||(!force&&!owner.pullsDue(state)))return;
  if(!force&&owner.pulls[state]!==null&&owner.pullRechecks?.[state]?.event){if(state===api.view()){owner.webhookDirty=true;api.flushWebhook(cx);}return;}
  if(!force&&!append&&owner.pullRechecks?.[state]?.append)append=true;
  if(owner.repo&&!owner.entryVerify&&api.groupReadToken(owner.repo.name,true)===null){if(force&&!append){if(owner.manualRead)owner.manualRead.pageDone=true;api.refreshPin(cx,true);}return;}
  const after=append?owner.pages[state].cursor:null;
  if(append&&(!owner.pages[state].hasMore||!after||state!==api.view()||!api.shown()))return;
  const root=owner.root,on=owner.on,context=owner.context;
  const request=owner.pullRequest={state,deadline:Date.now()+60000},read=owner.factOrder.begin(),epoch=owner.readEpoch(),manual=owner.manualRead;
  let repo=owner.repo,repository=repo?.name,admission,group=false;
  const current=()=>(!group||admission!==null&&admission===api.groupReadToken(repository,true))&&owner.readEpoch()===epoch&&owner.online()&&sidebarPanelEnabled('changes')&&owner.pullRequest===request&&owner.root===root&&owner.context===context&&key()===context&&owner.repo===repo&&owner.repo?.name===repository;
  owner.pullLoading=true;owner.loadingState=state;owner.appending=append;owner.pageError=null;owner.entryAttempted=true;owner.commit();
  if(notify)cx.notify();
  request.task=cx.spawn(async view=>{
    try {
      const onProgress=()=>{request.deadline=Date.now()+60000;};
      const gh=args=>repositoryRead(exec,args,repository,{cwd:root,on,timeout:30000,current:()=>current()&&api.shown(),manual,fresh:Boolean(manual?.fresh),onProgress});
      if(!repo||owner.entryVerify) {
        const result=await gh(REPO_ARGS);
        if(!current())return;
        if(result.code!==0||result.timed_out||result.timedOut||result.signal)throw Object.assign(new Error('GitHub discovery failed'),result);
        const value=JSON.parse(result.stdout||'{}');
        if(!value?.nameWithOwner)throw Object.assign(new Error('GitHub repository unavailable'),{kind:'repository'});
        if(!current())return;
        const mapped=api.cachedRepository(location());
        if(mapped&&mapped.toLowerCase()!==value.nameWithOwner.toLowerCase())api.forgetRepository(location());
        if(repo&&repo.name.toLowerCase()!==value.nameWithOwner.toLowerCase()) {
          owner.pulls={open:null,closed:null};owner.counts=null;owner.relatedPull=null;api.cancelMotion();
          owner.pages={open:{cursor:null,hasMore:false},closed:{cursor:null,hasMore:false}};owner.pullDepth={open:0,closed:0};
          owner.clearPublication();owner.entrySeed=false;
        }
        repo=owner.repo={name:value.nameWithOwner,displayName:value.nameWithOwner,owner:value.owner?.login??value.nameWithOwner.split('/')[0],url:value.url??`https://github.com/${value.nameWithOwner}`};
        if(!owner.repositoryPublication.value)owner.restore(location(),repo.name);
        repo=owner.repo;owner.root=root;owner.entryVerify=false;
        api.presentationSource().memory?.rememberFolder?.(location().cwd,on,repo.name);
        view.notify();
      }
      repository=repo.name;admission=api.groupReadToken(repository);group=true;
      if(!current())return;
      const page=await readPullPage(exec,state,repository,after,{cwd:root,on,timeout:30000,current:()=>current()&&api.shown(),manual,fresh:Boolean(manual?.fresh),onProgress});
      if(!current())return;
      const countReply=page.counts?null:await gh(countArgs(repository)).catch(error=>{if(quietRead(error))throw error;return null;});
      if(!current())return;
      const totals=page.counts??(countReply?.code===0?parseCounts(countReply.stdout):null);
      const rows=page.rows.map(pr=>owner.publishPull(pr,read).value).filter(Boolean);
      const incoming=new Map(rows.map(pr=>[pr.number,pr]));
      const existing=(append?owner.pulls[state]??[]:[]).map(pr=>incoming.get(pr.number)??pr),seen=new Set(existing.map(pr=>pr.number));
      owner.pulls[state]=[...existing,...rows.filter(pr=>!seen.has(pr.number))];
      owner.pullDepth[state]=append?(owner.pullDepth[state]||1)+1:1;
      owner.reconcilePulls(rows);owner.ciRevision++;
      owner.pages[state]={cursor:page.cursor,hasMore:page.hasMore&&page.cursor!==after,expanded:append};
      owner.counts=totals??{...owner.counts,[state]:page.total??owner.counts?.[state]??null};
      owner.entrySeed=Boolean(owner.entrySeed&&!totals);owner.seedTabs[state]=false;owner.entryRefreshing=false;owner.commit();
      owner.pullsAt[state]=Date.now();owner.clearPullRead(state);owner.orphanReadRetries.delete('page');if(manual)manual.pageDone=true;
      if(append)return;
      owner.relatedKey=null;owner.relatedRetry=null;
    } catch(error) {
      gitReads(exec).finishManual(manual,false);
      if(current()&&api.shown()) {
        if(quietRead(error))owner.pullDeferrals[state]=error;
        if(retryRead(owner,view,error,next=>{
          if(!api.shown()||owner.readEpoch()!==epoch||owner.context!==context)return;
          if(api.view()!==state&&owner.pulls[api.view()]!==null){owner.webhookDirty=true;api.flushWebhook(next);}
          else owner.loadPulls(api.view(),next,true,true,append&&api.view()===state);
        }))return;
        owner.pullDeferrals[state]=null;
        const failure=await repositoryFailure(exec,error,repository,{cwd:root,on,current:()=>current()&&api.shown()});
        if(!current())return;
        if(append)owner.pageError={state,message:failure.message};
        else {owner.setPullError(state,failure.message);owner.pullsAt[state]=Date.now();}
        owner.recheckPullRead(state,failure,view,{append});
      }
    } finally {
      await Promise.resolve();
      if(owner.pullRequest===request){owner.pullLoading=false;owner.loadingState=null;owner.appending=false;owner.entryRefreshing=false;}
      owner.commit();api.flushWebhook(view);api.resumeRefresh?.(view);view.notify();
    }
  });
}
